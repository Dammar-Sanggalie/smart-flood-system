// ──────────────────────────────────────────────────
// hooks/useTankData.ts — Main telemetry hook combining SSE + REST + Hardware info
// ──────────────────────────────────────────────────
'use client';

import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useSSE } from './useSSE';
import {
  fetchConfig,
  fetchForecast,
  fetchHistory,
  fetchNetworkInfo,
  fetchStatus,
  getApiBase,
  switchOperatingMode,
  updateConfig as apiUpdateConfig,
} from '@/lib/api';
import { generateId } from '@/lib/utils';
import type {
  ActivityLogEntry,
  AppMode,
  ForecastResponse,
  MQTTConnectionStatus,
  NetworkInfoResponse,
  SensorReading,
  SSEEvent,
  StatusResponse,
  TankConfig,
} from '@/types';

const MAX_HISTORY = 50;
const MAX_LOG_ENTRIES = 100;

export interface TankDataState {
  reading: SensorReading | null;
  forecast: ForecastResponse | null;
  config: TankConfig | null;
  status: StatusResponse | null;
  networkInfo: NetworkInfoResponse | null;
  history: SensorReading[];
  activityLog: ActivityLogEntry[];
  sseStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
  isLoading: boolean;
  error: string | null;
  mode: AppMode;
  mqttStatus: MQTTConnectionStatus;
}

type Action =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_CONFIG'; payload: TankConfig }
  | { type: 'SET_STATUS'; payload: StatusResponse }
  | { type: 'SET_NETWORK_INFO'; payload: NetworkInfoResponse }
  | { type: 'SET_HISTORY'; payload: SensorReading[] }
  | { type: 'SET_FORECAST'; payload: ForecastResponse | null }
  | { type: 'SET_SSE_STATUS'; payload: TankDataState['sseStatus'] }
  | { type: 'NEW_READING'; payload: SensorReading }
  | { type: 'MARK_STALE' }
  | { type: 'SET_MQTT_STATUS'; payload: MQTTConnectionStatus }
  | { type: 'ADD_LOG'; payload: ActivityLogEntry }
  | { type: 'CLEAR_LOG' };

function reducer(state: TankDataState, action: Action): TankDataState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'SET_CONFIG':
      return { ...state, config: action.payload };
    case 'SET_STATUS':
      return {
        ...state,
        status: action.payload,
        mode: action.payload.mode,
        mqttStatus: action.payload.mqttStatus,
        reading: action.payload.lastReading ?? state.reading,
        error: null,
      };
    case 'SET_NETWORK_INFO':
      return {
        ...state,
        networkInfo: action.payload,
        mode: action.payload.mode,
      };
    case 'SET_HISTORY':
      return { ...state, history: action.payload };
    case 'SET_FORECAST':
      return { ...state, forecast: action.payload };
    case 'SET_SSE_STATUS':
      return { ...state, sseStatus: action.payload };
    case 'NEW_READING': {
      const newHistory = [action.payload, ...state.history].slice(0, MAX_HISTORY);
      return {
        ...state,
        reading: action.payload,
        history: newHistory,
        error: null,
      };
    }
    case 'MARK_STALE':
      if (!state.reading) return state;
      return { ...state, reading: { ...state.reading, isStale: true } };
    case 'SET_MQTT_STATUS':
      return { ...state, mqttStatus: action.payload };
    case 'ADD_LOG': {
      const newLog = [action.payload, ...state.activityLog].slice(0, MAX_LOG_ENTRIES);
      return { ...state, activityLog: newLog };
    }
    case 'CLEAR_LOG':
      return { ...state, activityLog: [] };
    default:
      return state;
  }
}

const initialState: TankDataState = {
  reading: null,
  forecast: null,
  config: null,
  status: null,
  networkInfo: null,
  history: [],
  activityLog: [],
  sseStatus: 'connecting',
  isLoading: true,
  error: null,
  mode: 'live',
  mqttStatus: 'disconnected',
};

export function useTankData(): TankDataState & {
  refreshConfig: () => void;
  refreshNetworkInfo: () => void;
  setOperatingMode: (mode: AppMode) => Promise<void>;
  enableOfflineDemo: () => void;
  updateConfig: (config: TankConfig) => Promise<void>;
  clearActivityLog: () => void;
} {
  const [state, dispatch] = useReducer(reducer, initialState);
  const mountedRef = useRef(true);
  const [sseUrl, setSseUrl] = useState('');

  useEffect(() => {
    setSseUrl(`${getApiBase()}/api/events`);
  }, []);

  const addLog = useCallback(
    (
      message: string,
      type: ActivityLogEntry['type'],
      severity: ActivityLogEntry['severity'],
    ) => {
      dispatch({
        type: 'ADD_LOG',
        payload: {
          id: generateId(),
          timestamp: new Date().toISOString(),
          type,
          message,
          severity,
        },
      });
    },
    [],
  );

  const loadInitialData = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });

    try {
      const [configData, statusData, netData, historyData, forecastData] = await Promise.all([
        fetchConfig(),
        fetchStatus(),
        fetchNetworkInfo(),
        fetchHistory(MAX_HISTORY),
        fetchForecast(),
      ]);

      if (!mountedRef.current) return;

      if (!configData && !statusData) {
        throw new Error('Tidak dapat terhubung ke server backend Go pada port 8080.');
      }

      if (configData) dispatch({ type: 'SET_CONFIG', payload: configData });
      if (statusData) dispatch({ type: 'SET_STATUS', payload: statusData });
      if (netData) dispatch({ type: 'SET_NETWORK_INFO', payload: netData });
      if (historyData.length) dispatch({ type: 'SET_HISTORY', payload: historyData });
      if (forecastData) dispatch({ type: 'SET_FORECAST', payload: forecastData });

      addLog('Dashboard berhasil dimuat', 'system', 'info');
    } catch (err) {
      if (!mountedRef.current) return;
      const msg = err instanceof Error ? err.message : 'Gagal memuat data awal';
      dispatch({ type: 'SET_ERROR', payload: msg });
      addLog(`Koneksi gagal: ${msg}`, 'system', 'error');
    } finally {
      if (mountedRef.current) {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    }
  }, [addLog]);

  useEffect(() => {
    mountedRef.current = true;
    loadInitialData();
    return () => {
      mountedRef.current = false;
    };
  }, [loadInitialData]);

  const handleSSEEvent = useCallback(
    (event: SSEEvent) => {
      if (!mountedRef.current) return;

      switch (event.type) {
        case 'reading': {
          const reading = event.data as SensorReading;
          dispatch({ type: 'NEW_READING', payload: reading });
          const text = reading.sensorValid
            ? `S1=${(reading.waterLevelS1Cm || reading.waterLevelCm).toFixed(1)}cm · S2=${(reading.waterLevelS2Cm ?? 0).toFixed(1)}cm · S3=${(reading.waterLevelS3Cm ?? 0).toFixed(1)}cm`
            : 'Sensor S1 belum terbaca (cek kabel HC-SR04)';
          addLog(
            `${text} — ${reading.calculatedStatus}`,
            'reading',
            reading.calculatedStatus === 'DANGER'
              ? 'error'
              : reading.calculatedStatus === 'WARNING' || !reading.sensorValid
              ? 'warning'
              : 'success',
          );
          break;
        }
        case 'status': {
          const statusData = event.data as StatusResponse & { event?: string };
          if (statusData?.backendStatus) {
            dispatch({ type: 'SET_STATUS', payload: statusData });
            fetchNetworkInfo().then((net) => {
              if (net && mountedRef.current) dispatch({ type: 'SET_NETWORK_INFO', payload: net });
            });
          } else if (statusData?.event === 'config_updated') {
            fetchConfig().then((cfg) => {
              if (cfg && mountedRef.current) dispatch({ type: 'SET_CONFIG', payload: cfg });
            });
          }
          break;
        }
        case 'stale': {
          dispatch({ type: 'MARK_STALE' });
          addLog('Belum ada data baru dari perangkat dalam batas timeout', 'stale', 'warning');
          break;
        }
        case 'connection': {
          const connData = event.data as { mqttStatus: MQTTConnectionStatus };
          if (connData?.mqttStatus) {
            dispatch({ type: 'SET_MQTT_STATUS', payload: connData.mqttStatus });
            addLog(
              `Status MQTT: ${connData.mqttStatus}`,
              'connection',
              connData.mqttStatus === 'connected' ? 'success' : 'warning',
            );
          }
          break;
        }
        case 'forecast': {
          const fcData = event.data as ForecastResponse;
          if (fcData && Array.isArray(fcData.points)) {
            dispatch({ type: 'SET_FORECAST', payload: fcData });
          }
          break;
        }
        case 'error': {
          const errData = event.data as { message?: string };
          addLog(`Server error: ${errData?.message ?? 'Kesalahan sistem'}`, 'error', 'error');
          break;
        }
      }
    },
    [addLog],
  );

  const { connectionStatus } = useSSE({
    url: sseUrl,
    onEvent: handleSSEEvent,
    enabled: sseUrl !== '',
  });

  useEffect(() => {
    dispatch({ type: 'SET_SSE_STATUS', payload: connectionStatus });
    if (connectionStatus === 'connected') {
      addLog('Aliran data real-time terhubung', 'system', 'success');
      if (state.error || !state.config) {
        loadInitialData();
      }
    } else if (connectionStatus === 'disconnected') {
      addLog('Aliran real-time terputus, menghubungkan ulang…', 'system', 'warning');
    }
  }, [connectionStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshConfig = useCallback(() => {
    fetchConfig().then((cfg) => {
      if (cfg && mountedRef.current) {
        dispatch({ type: 'SET_CONFIG', payload: cfg });
      }
    });
  }, []);

  const refreshNetworkInfo = useCallback(() => {
    fetchNetworkInfo().then((net) => {
      if (net && mountedRef.current) {
        dispatch({ type: 'SET_NETWORK_INFO', payload: net });
      }
    });
  }, []);

  const setOperatingMode = useCallback(
    async (mode: AppMode) => {
      const st = await switchOperatingMode(mode);
      if (st && mountedRef.current) {
        dispatch({ type: 'SET_STATUS', payload: st });
        const [net, hist, fc] = await Promise.all([
          fetchNetworkInfo(),
          fetchHistory(MAX_HISTORY),
          fetchForecast(),
        ]);
        if (!mountedRef.current) return;
        if (net) dispatch({ type: 'SET_NETWORK_INFO', payload: net });
        dispatch({ type: 'SET_HISTORY', payload: hist });
        if (fc) dispatch({ type: 'SET_FORECAST', payload: fc });
        addLog(
          mode === 'demo' ? 'Mode Simulasi Demo diaktifkan' : 'Dialihkan ke Mode Perangkat Nyata (LIVE)',
          'system',
          'info',
        );
      }
    },
    [addLog],
  );

  const updateConfig = useCallback(
    async (config: TankConfig) => {
      const updated = await apiUpdateConfig(config);
      if (mountedRef.current) {
        dispatch({ type: 'SET_CONFIG', payload: updated });
        addLog('Konfigurasi tangki & parameter hidraulika diperbarui', 'system', 'success');
      }
    },
    [addLog],
  );

  const enableOfflineDemo = useCallback(() => {
    const demoConfig: TankConfig = {
      lengthCm: 35,
      widthCm: 25,
      depthCm: 30,
      sensorHeightCm: 30,
      sensorHeightS2Cm: 30,
      sensorHeightS3Cm: 30,
      distanceS1ToS2Cm: 20,
      distanceS2ToS3Cm: 30,
      spillwayCrestPercent: 50.0,
      floodplainWidthCm: 25,
      channelSlope: 0.008,
      manningN: 0.025,
      warnThresholdPercent: 33.3,
      dangerThresholdPercent: 50.0,
      staleTimeoutSeconds: 30,
    };
    const demoReading: SensorReading = {
      id: 1,
      deviceId: 'smartflood-esp32-offline-demo',
      activeSensor: 1,
      distanceCm: 22.0,
      distanceS1Cm: 22.0,
      distanceS2Cm: 28.0,
      distanceS3Cm: 29.5,
      waterLevelCm: 8.0,
      waterLevelS1Cm: 8.0,
      waterLevelS2Cm: 2.0,
      waterLevelS3Cm: 0.5,
      fillPercentage: 26.7,
      volumeLiters: 7.0,
      capacityLiters: 26.25,
      deviceStatus: 'SAFE',
      calculatedStatus: 'SAFE',
      sensorValid: true,
      sensorValidS1: true,
      sensorValidS2: true,
      sensorValidS3: true,
      spilloverActive: false,
      isStale: false,
      uptimeSeconds: 120,
      timestamp: new Date().toISOString(),
      receivedAt: new Date().toISOString(),
    };
    const demoStatus: StatusResponse = {
      backendStatus: 'demo',
      mqttStatus: 'demo',
      lastReading: demoReading,
      lastMessageAt: new Date().toISOString(),
      mode: 'demo',
    };
    dispatch({ type: 'SET_CONFIG', payload: demoConfig });
    dispatch({ type: 'SET_STATUS', payload: demoStatus });
    dispatch({ type: 'NEW_READING', payload: demoReading });
    dispatch({ type: 'SET_ERROR', payload: null });
    addLog('Mode Simulasi Offline (Standalone) diaktifkan', 'system', 'info');
  }, [addLog]);

  const clearActivityLog = useCallback(() => {
    dispatch({ type: 'CLEAR_LOG' });
  }, []);

  return {
    ...state,
    refreshConfig,
    refreshNetworkInfo,
    setOperatingMode,
    enableOfflineDemo,
    updateConfig,
    clearActivityLog,
  };
}
