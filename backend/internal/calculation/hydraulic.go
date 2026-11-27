// Package calculation contains pure water-math and open-channel hydraulic functions.
package calculation

import (
	"math"

	"smartflood/backend/internal/models"
)

const (
	// BroadCrestedWeirCoeff approximates Cd * sqrt(g) ≈ 0.544 * sqrt(9.81) = 1.704 m^0.5 / s.
	BroadCrestedWeirCoeff = 1.705
	DefaultDistS1ToS2Cm   = 40.0
	DefaultDistS2ToS3Cm   = 50.0
	DefaultSpillwayPct    = 70.0
	DefaultChannelSlope   = 0.008
	DefaultManningN       = 0.025
)

// NormalizeTankConfig returns a copy of cfg with safe defaults applied to any unset spatial fields.
func NormalizeTankConfig(cfg *models.TankConfig) models.TankConfig {
	if cfg == nil {
		return models.TankConfig{
			LengthCm:            100,
			WidthCm:             50,
			DepthCm:             100,
			SensorHeightCm:      100,
			SensorHeightS2Cm:    100,
			SensorHeightS3Cm:    100,
			DistanceS1ToS2Cm:    DefaultDistS1ToS2Cm,
			DistanceS2ToS3Cm:    DefaultDistS2ToS3Cm,
			SpillwayCrestPct:    DefaultSpillwayPct,
			FloodplainWidthCm:   50,
			ChannelSlope:        DefaultChannelSlope,
			ManningN:            DefaultManningN,
			WarnThresholdPct:    60,
			DangerThresholdPct:  80,
			StaleTimeoutSeconds: 30,
		}
	}
	out := *cfg
	if out.SensorHeightS2Cm <= 0 {
		out.SensorHeightS2Cm = out.SensorHeightCm
	}
	if out.SensorHeightS3Cm <= 0 {
		out.SensorHeightS3Cm = out.SensorHeightCm
	}
	if out.DistanceS1ToS2Cm <= 0 {
		out.DistanceS1ToS2Cm = DefaultDistS1ToS2Cm
	}
	if out.DistanceS2ToS3Cm <= 0 {
		out.DistanceS2ToS3Cm = DefaultDistS2ToS3Cm
	}
	if out.SpillwayCrestPct <= 0 || out.SpillwayCrestPct > 100 {
		out.SpillwayCrestPct = DefaultSpillwayPct
	}
	if out.FloodplainWidthCm <= 0 {
		if out.WidthCm > 0 {
			out.FloodplainWidthCm = out.WidthCm
		} else {
			out.FloodplainWidthCm = 50
		}
	}
	if out.ChannelSlope <= 0 {
		out.ChannelSlope = DefaultChannelSlope
	}
	if out.ManningN <= 0 {
		out.ManningN = DefaultManningN
	}
	return out
}

// BroadCrestedWeirUnitDischarge returns specific discharge q (m^2/s) over a weir
// given excess head above the spillway crest in cm: q = 1.705 * H^(3/2).
func BroadCrestedWeirUnitDischarge(excessHeadCm float64) float64 {
	if excessHeadCm <= 0 || math.IsNaN(excessHeadCm) || math.IsInf(excessHeadCm, 0) {
		return 0
	}
	hMeters := excessHeadCm / 100.0
	return BroadCrestedWeirCoeff * math.Pow(hMeters, 1.5)
}

// ManningSheetVelocity solves uniform kinematic sheet flow over a flat floodplain:
// q = v * y = (sqrt(S0) / n) * y^(5/3), yielding equilibrium depth y and overland speed v.
func ManningSheetVelocity(unitQM2PerSec, manningN, slope float64) (velocityMPerSec, sheetDepthM float64) {
	if unitQM2PerSec <= 0 || manningN <= 0 || slope <= 0 {
		return 0, 0
	}
	sqrtS := math.Sqrt(slope)
	y := math.Pow((unitQM2PerSec*manningN)/sqrtS, 0.6)
	if y <= 0 || math.IsNaN(y) {
		return 0, 0
	}
	v := (1.0 / manningN) * math.Pow(y, 2.0/3.0) * sqrtS
	return v, y
}

// ComputeFlatSpilloverSpread combines broad-crested weir overflow, Manning flat-plain
// wavefront celerity, kinematic travel horizon, and volume mass conservation to bound runout distance.
func ComputeFlatSpilloverSpread(
	excessHeadCm float64,
	inflowLitersPerSec float64,
	activeSeconds float64,
	cfg models.TankConfig,
) (velocityMPerSec, sheetDepthCm, dischargeLitersPerSec, runoutMeters float64) {
	norm := NormalizeTankConfig(&cfg)
	if excessHeadCm <= 0 {
		return 0, 0, 0, 0
	}

	unitQ := BroadCrestedWeirUnitDischarge(excessHeadCm)
	widthM := norm.FloodplainWidthCm / 100.0
	if widthM <= 0 {
		widthM = 0.5
	}
	dischargeM3PerSec := unitQ * widthM
	dischargeLitersPerSec = dischargeM3PerSec * 1000.0

	v, yM := ManningSheetVelocity(unitQ, norm.ManningN, norm.ChannelSlope)
	velocityMPerSec = v
	sheetDepthCm = yM * 100.0

	if activeSeconds <= 0 {
		return velocityMPerSec, sheetDepthCm, dischargeLitersPerSec, 0
	}

	// Kinematic front propagation distance along the flat plain
	kinematicMeters := v * activeSeconds

	// Mass-balance cap: spilled volume cannot exceed reservoir surplus + inflow during active window
	areaCm2 := norm.LengthCm * norm.WidthCm
	if areaCm2 <= 0 {
		areaCm2 = 5000
	}
	surplusLiters := (areaCm2 * excessHeadCm) / 1000.0
	if inflowLitersPerSec > 0 {
		surplusLiters += inflowLitersPerSec * activeSeconds
	}
	surplusM3 := surplusLiters / 1000.0
	minDepthM := math.Max(yM, 0.005)
	massMeters := surplusM3 / (widthM * minDepthM)

	runoutMeters = math.Min(kinematicMeters, massMeters)
	if runoutMeters < 0 || math.IsNaN(runoutMeters) {
		runoutMeters = 0
	}
	return velocityMPerSec, sheetDepthCm, dischargeLitersPerSec, runoutMeters
}
