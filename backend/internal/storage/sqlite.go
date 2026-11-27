// Package storage provides SQLite persistence using modernc.org/sqlite (pure Go, no CGO).
package storage

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"smartflood/backend/internal/calculation"
	"smartflood/backend/internal/models"

	_ "modernc.org/sqlite"
)

// DB wraps a sql.DB for the Smart Flood backend.
type DB struct {
	db *sql.DB
}

// NewDB opens (or creates) the SQLite database at path.
func NewDB(path string) (*DB, error) {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, fmt.Errorf("storage: create db dir %q: %w", dir, err)
	}

	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, fmt.Errorf("storage: open db %q: %w", path, err)
	}

	db.SetMaxOpenConns(1)
	db.SetMaxIdleConns(1)
	db.SetConnMaxLifetime(0)

	if _, err := db.Exec("PRAGMA journal_mode=WAL;"); err != nil {
		return nil, fmt.Errorf("storage: set WAL mode: %w", err)
	}

	return &DB{db: db}, nil
}

// Init creates tables and runs idempotent schema migrations for multi-sensor spatial columns.
func (d *DB) Init() error {
	const createReadings = `
CREATE TABLE IF NOT EXISTS readings (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id          TEXT    NOT NULL,
    active_sensor      INTEGER NOT NULL DEFAULT 1,
    distance_cm        REAL    NOT NULL,
    distance_s1_cm     REAL    NOT NULL DEFAULT 0,
    distance_s2_cm     REAL    NOT NULL DEFAULT 0,
    distance_s3_cm     REAL    NOT NULL DEFAULT 0,
    water_level_cm     REAL    NOT NULL,
    water_level_s1_cm  REAL    NOT NULL DEFAULT 0,
    water_level_s2_cm  REAL    NOT NULL DEFAULT 0,
    water_level_s3_cm  REAL    NOT NULL DEFAULT 0,
    fill_percentage    REAL    NOT NULL,
    volume_liters      REAL    NOT NULL,
    capacity_liters    REAL    NOT NULL,
    device_status      TEXT    NOT NULL DEFAULT '',
    calculated_status  TEXT    NOT NULL DEFAULT 'SAFE',
    sensor_valid       INTEGER NOT NULL DEFAULT 1,
    sensor_valid_s1    INTEGER NOT NULL DEFAULT 1,
    sensor_valid_s2    INTEGER NOT NULL DEFAULT 0,
    sensor_valid_s3    INTEGER NOT NULL DEFAULT 0,
    spillover_active   INTEGER NOT NULL DEFAULT 0,
    uptime_seconds     INTEGER NOT NULL DEFAULT 0,
    timestamp          TEXT    NOT NULL,
    received_at        TEXT    NOT NULL
);`

	const createConfig = `
CREATE TABLE IF NOT EXISTS config (
    id                       INTEGER PRIMARY KEY DEFAULT 1,
    length_cm                REAL    NOT NULL DEFAULT 100.0,
    width_cm                 REAL    NOT NULL DEFAULT 50.0,
    depth_cm                 REAL    NOT NULL DEFAULT 100.0,
    sensor_height_cm         REAL    NOT NULL DEFAULT 100.0,
    sensor_height_s2_cm      REAL    NOT NULL DEFAULT 100.0,
    sensor_height_s3_cm      REAL    NOT NULL DEFAULT 100.0,
    distance_s1_s2_cm        REAL    NOT NULL DEFAULT 40.0,
    distance_s2_s3_cm        REAL    NOT NULL DEFAULT 50.0,
    spillway_crest_pct       REAL    NOT NULL DEFAULT 70.0,
    floodplain_width_cm      REAL    NOT NULL DEFAULT 50.0,
    channel_slope            REAL    NOT NULL DEFAULT 0.008,
    manning_n                REAL    NOT NULL DEFAULT 0.025,
    warn_threshold_pct       REAL    NOT NULL DEFAULT 60.0,
    danger_threshold_pct     REAL    NOT NULL DEFAULT 80.0,
    stale_timeout_seconds    INTEGER NOT NULL DEFAULT 30,
    updated_at               TEXT    NOT NULL
);`

	if _, err := d.db.Exec(createReadings); err != nil {
		return fmt.Errorf("storage: create readings table: %w", err)
	}
	if _, err := d.db.Exec(createConfig); err != nil {
		return fmt.Errorf("storage: create config table: %w", err)
	}

	// Idempotent migrations if upgrading an existing single-sensor DB
	readingMigrations := []string{
		"ALTER TABLE readings ADD COLUMN active_sensor INTEGER NOT NULL DEFAULT 1",
		"ALTER TABLE readings ADD COLUMN distance_s1_cm REAL NOT NULL DEFAULT 0",
		"ALTER TABLE readings ADD COLUMN distance_s2_cm REAL NOT NULL DEFAULT 0",
		"ALTER TABLE readings ADD COLUMN distance_s3_cm REAL NOT NULL DEFAULT 0",
		"ALTER TABLE readings ADD COLUMN water_level_s1_cm REAL NOT NULL DEFAULT 0",
		"ALTER TABLE readings ADD COLUMN water_level_s2_cm REAL NOT NULL DEFAULT 0",
		"ALTER TABLE readings ADD COLUMN water_level_s3_cm REAL NOT NULL DEFAULT 0",
		"ALTER TABLE readings ADD COLUMN sensor_valid_s1 INTEGER NOT NULL DEFAULT 1",
		"ALTER TABLE readings ADD COLUMN sensor_valid_s2 INTEGER NOT NULL DEFAULT 0",
		"ALTER TABLE readings ADD COLUMN sensor_valid_s3 INTEGER NOT NULL DEFAULT 0",
		"ALTER TABLE readings ADD COLUMN spillover_active INTEGER NOT NULL DEFAULT 0",
	}
	for _, stmt := range readingMigrations {
		if _, err := d.db.Exec(stmt); err != nil && !strings.Contains(err.Error(), "duplicate column") {
			return fmt.Errorf("storage: migrate readings: %w", err)
		}
	}

	configMigrations := []string{
		"ALTER TABLE config ADD COLUMN sensor_height_s2_cm REAL NOT NULL DEFAULT 100.0",
		"ALTER TABLE config ADD COLUMN sensor_height_s3_cm REAL NOT NULL DEFAULT 100.0",
		"ALTER TABLE config ADD COLUMN distance_s1_s2_cm REAL NOT NULL DEFAULT 40.0",
		"ALTER TABLE config ADD COLUMN distance_s2_s3_cm REAL NOT NULL DEFAULT 50.0",
		"ALTER TABLE config ADD COLUMN spillway_crest_pct REAL NOT NULL DEFAULT 70.0",
		"ALTER TABLE config ADD COLUMN floodplain_width_cm REAL NOT NULL DEFAULT 50.0",
		"ALTER TABLE config ADD COLUMN channel_slope REAL NOT NULL DEFAULT 0.008",
		"ALTER TABLE config ADD COLUMN manning_n REAL NOT NULL DEFAULT 0.025",
	}
	for _, stmt := range configMigrations {
		if _, err := d.db.Exec(stmt); err != nil && !strings.Contains(err.Error(), "duplicate column") {
			return fmt.Errorf("storage: migrate config: %w", err)
		}
	}

	return nil
}

// SaveReading inserts a new SensorReading row and populates r.ID.
func (d *DB) SaveReading(r *models.SensorReading) error {
	const q = `
INSERT INTO readings
    (device_id, active_sensor, distance_cm, distance_s1_cm, distance_s2_cm, distance_s3_cm,
     water_level_cm, water_level_s1_cm, water_level_s2_cm, water_level_s3_cm,
     fill_percentage, volume_liters, capacity_liters, device_status, calculated_status,
     sensor_valid, sensor_valid_s1, sensor_valid_s2, sensor_valid_s3, spillover_active,
     uptime_seconds, timestamp, received_at)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`

	res, err := d.db.Exec(q,
		r.DeviceID, r.ActiveSensor,
		r.DistanceCm, r.DistanceS1Cm, r.DistanceS2Cm, r.DistanceS3Cm,
		r.WaterLevelCm, r.WaterLevelS1Cm, r.WaterLevelS2Cm, r.WaterLevelS3Cm,
		r.FillPercentage, r.VolumeLiters, r.CapacityLiters,
		r.DeviceStatus, r.CalculatedStatus,
		boolToInt(r.SensorValid), boolToInt(r.SensorValidS1), boolToInt(r.SensorValidS2), boolToInt(r.SensorValidS3),
		boolToInt(r.SpilloverActive),
		r.UptimeSeconds,
		r.Timestamp.UTC().Format(time.RFC3339Nano),
		r.ReceivedAt.UTC().Format(time.RFC3339Nano),
	)
	if err != nil {
		return fmt.Errorf("storage: insert reading: %w", err)
	}
	id, _ := res.LastInsertId()
	r.ID = id
	return nil
}

const selectReadingColumns = `
SELECT id, device_id, active_sensor, distance_cm, distance_s1_cm, distance_s2_cm, distance_s3_cm,
       water_level_cm, water_level_s1_cm, water_level_s2_cm, water_level_s3_cm,
       fill_percentage, volume_liters, capacity_liters, device_status, calculated_status,
       sensor_valid, sensor_valid_s1, sensor_valid_s2, sensor_valid_s3, spillover_active,
       uptime_seconds, timestamp, received_at
FROM readings`

// GetLatestReading returns the most recently inserted reading, or nil if none exist.
func (d *DB) GetLatestReading() (*models.SensorReading, error) {
	row := d.db.QueryRow(selectReadingColumns + " ORDER BY id DESC LIMIT 1")
	r, err := scanReadingFromRows(row)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	return r, err
}

// GetHistory returns up to limit readings starting at offset, newest first.
func (d *DB) GetHistory(limit, offset int) ([]models.SensorReading, error) {
	rows, err := d.db.Query(selectReadingColumns+" ORDER BY id DESC LIMIT ? OFFSET ?", limit, offset)
	if err != nil {
		return nil, fmt.Errorf("storage: query history: %w", err)
	}
	defer rows.Close()

	var results []models.SensorReading
	for rows.Next() {
		r, err := scanReadingFromRows(rows)
		if err != nil {
			return nil, fmt.Errorf("storage: scan history row: %w", err)
		}
		results = append(results, *r)
	}
	return results, rows.Err()
}

// SaveConfig upserts the single config row (always id=1).
func (d *DB) SaveConfig(cfg *models.TankConfig) error {
	norm := calculation.NormalizeTankConfig(cfg)
	const q = `
INSERT INTO config (
    id, length_cm, width_cm, depth_cm, sensor_height_cm,
    sensor_height_s2_cm, sensor_height_s3_cm,
    distance_s1_s2_cm, distance_s2_s3_cm, spillway_crest_pct,
    floodplain_width_cm, channel_slope, manning_n,
    warn_threshold_pct, danger_threshold_pct, stale_timeout_seconds, updated_at
)
VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(id) DO UPDATE SET
    length_cm             = excluded.length_cm,
    width_cm              = excluded.width_cm,
    depth_cm              = excluded.depth_cm,
    sensor_height_cm      = excluded.sensor_height_cm,
    sensor_height_s2_cm   = excluded.sensor_height_s2_cm,
    sensor_height_s3_cm   = excluded.sensor_height_s3_cm,
    distance_s1_s2_cm     = excluded.distance_s1_s2_cm,
    distance_s2_s3_cm     = excluded.distance_s2_s3_cm,
    spillway_crest_pct    = excluded.spillway_crest_pct,
    floodplain_width_cm   = excluded.floodplain_width_cm,
    channel_slope         = excluded.channel_slope,
    manning_n             = excluded.manning_n,
    warn_threshold_pct    = excluded.warn_threshold_pct,
    danger_threshold_pct  = excluded.danger_threshold_pct,
    stale_timeout_seconds = excluded.stale_timeout_seconds,
    updated_at            = excluded.updated_at`

	_, err := d.db.Exec(q,
		norm.LengthCm, norm.WidthCm, norm.DepthCm, norm.SensorHeightCm,
		norm.SensorHeightS2Cm, norm.SensorHeightS3Cm,
		norm.DistanceS1ToS2Cm, norm.DistanceS2ToS3Cm, norm.SpillwayCrestPct,
		norm.FloodplainWidthCm, norm.ChannelSlope, norm.ManningN,
		norm.WarnThresholdPct, norm.DangerThresholdPct, norm.StaleTimeoutSeconds,
		time.Now().UTC().Format(time.RFC3339),
	)
	if err != nil {
		return fmt.Errorf("storage: upsert config: %w", err)
	}
	return nil
}

// LoadConfig retrieves the stored tank & spatial config, or nil if none saved.
func (d *DB) LoadConfig() (*models.TankConfig, error) {
	const q = `
SELECT length_cm, width_cm, depth_cm, sensor_height_cm,
       sensor_height_s2_cm, sensor_height_s3_cm,
       distance_s1_s2_cm, distance_s2_s3_cm, spillway_crest_pct,
       floodplain_width_cm, channel_slope, manning_n,
       warn_threshold_pct, danger_threshold_pct, stale_timeout_seconds
FROM config WHERE id = 1`

	row := d.db.QueryRow(q)
	var cfg models.TankConfig
	err := row.Scan(
		&cfg.LengthCm, &cfg.WidthCm, &cfg.DepthCm, &cfg.SensorHeightCm,
		&cfg.SensorHeightS2Cm, &cfg.SensorHeightS3Cm,
		&cfg.DistanceS1ToS2Cm, &cfg.DistanceS2ToS3Cm, &cfg.SpillwayCrestPct,
		&cfg.FloodplainWidthCm, &cfg.ChannelSlope, &cfg.ManningN,
		&cfg.WarnThresholdPct, &cfg.DangerThresholdPct, &cfg.StaleTimeoutSeconds,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("storage: load config: %w", err)
	}
	norm := calculation.NormalizeTankConfig(&cfg)
	return &norm, nil
}

// Close shuts down the database connection pool.
func (d *DB) Close() error {
	return d.db.Close()
}

type rowScanner interface {
	Scan(dest ...interface{}) error
}

func scanReadingFromRows(row rowScanner) (*models.SensorReading, error) {
	var r models.SensorReading
	var sv, sv1, sv2, sv3, sa int
	var tsStr, raStr string

	err := row.Scan(
		&r.ID, &r.DeviceID, &r.ActiveSensor,
		&r.DistanceCm, &r.DistanceS1Cm, &r.DistanceS2Cm, &r.DistanceS3Cm,
		&r.WaterLevelCm, &r.WaterLevelS1Cm, &r.WaterLevelS2Cm, &r.WaterLevelS3Cm,
		&r.FillPercentage, &r.VolumeLiters, &r.CapacityLiters,
		&r.DeviceStatus, &r.CalculatedStatus,
		&sv, &sv1, &sv2, &sv3, &sa,
		&r.UptimeSeconds, &tsStr, &raStr,
	)
	if err != nil {
		return nil, err
	}
	if r.ActiveSensor == 0 {
		r.ActiveSensor = 1
	}

	r.SensorValid = sv != 0
	r.SensorValidS1 = sv1 != 0
	r.SensorValidS2 = sv2 != 0
	r.SensorValidS3 = sv3 != 0
	r.SpilloverActive = sa != 0

	if r.WaterLevelS1Cm == 0 && r.WaterLevelCm > 0 {
		r.WaterLevelS1Cm = r.WaterLevelCm
	}
	if r.DistanceS1Cm == 0 && r.DistanceCm > 0 {
		r.DistanceS1Cm = r.DistanceCm
	}

	if t, err := time.Parse(time.RFC3339Nano, tsStr); err == nil {
		r.Timestamp = t
	} else if t, err := time.Parse(time.RFC3339, tsStr); err == nil {
		r.Timestamp = t
	}
	if t, err := time.Parse(time.RFC3339Nano, raStr); err == nil {
		r.ReceivedAt = t
	} else if t, err := time.Parse(time.RFC3339, raStr); err == nil {
		r.ReceivedAt = t
	}
	return &r, nil
}

func boolToInt(b bool) int {
	if b {
		return 1
	}
	return 0
}
