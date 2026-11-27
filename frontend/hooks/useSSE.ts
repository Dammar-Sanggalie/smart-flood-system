// ──────────────────────────────────────────────────
// hooks/useSSE.ts — Server-Sent Events hook with clean reconnect
// ──────────────────────────────────────────────────
'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { SSEEvent } from '@/types';

export type SSEConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface UseSSEOptions {
  url: string;
  onEvent: (event: SSEEvent) => void;
  enabled?: boolean;
}

const MIN_BACKOFF_MS = 1_000;
const MAX_BACKOFF_MS = 20_000;

export function useSSE({
  url,
  onEvent,
  enabled = true,
}: UseSSEOptions): {
  connectionStatus: SSEConnectionStatus;
  reconnectCount: number;
} {
  const [connectionStatus, setConnectionStatus] =
    useState<SSEConnectionStatus>('connecting');
  const [reconnectCount, setReconnectCount] = useState(0);

  const onEventRef = useRef(onEvent);
  useEffect(() => { onEventRef.current = onEvent; }, [onEvent]);

  const backoffRef = useRef(MIN_BACKOFF_MS);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const esRef = useRef<EventSource | null>(null);
  const mountedRef = useRef(true);

  const scheduleReconnect = useCallback((connectFn: () => void) => {
    if (!mountedRef.current) return;
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
    }
    const delay = backoffRef.current;
    setConnectionStatus('disconnected');
    setReconnectCount((c) => c + 1);
    reconnectTimerRef.current = setTimeout(() => {
      if (!mountedRef.current) return;
      backoffRef.current = Math.min(backoffRef.current * 2, MAX_BACKOFF_MS);
      connectFn();
    }, delay);
  }, []);

  const connect = useCallback(() => {
    if (!mountedRef.current || !enabled || !url) return;

    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }

    setConnectionStatus('connecting');

    let es: EventSource;
    try {
      es = new EventSource(url);
    } catch {
      setConnectionStatus('error');
      scheduleReconnect(() => connect());
      return;
    }

    esRef.current = es;

    es.onopen = () => {
      if (!mountedRef.current) return;
      backoffRef.current = MIN_BACKOFF_MS;
      setConnectionStatus('connected');
      setReconnectCount(0);
    };

    es.onmessage = (raw) => {
      if (!mountedRef.current) return;
      try {
        const parsed = JSON.parse(raw.data) as SSEEvent;
        onEventRef.current(parsed);
      } catch (err) {
        console.warn('[useSSE] Failed to parse SSE message:', raw.data, err);
      }
    };

    const eventTypes = ['reading', 'status', 'connection', 'stale', 'forecast', 'error'];
    eventTypes.forEach((type) => {
      es.addEventListener(type, (raw: MessageEvent) => {
        if (!mountedRef.current) return;
        try {
          const data = JSON.parse(raw.data);
          onEventRef.current({
            type: type as SSEEvent['type'],
            data,
            timestamp: new Date().toISOString(),
          });
        } catch {
          // Ignore unparseable named events
        }
      });
    });

    es.onerror = () => {
      if (!mountedRef.current) return;
      es.close();
      esRef.current = null;
      setConnectionStatus('error');
      scheduleReconnect(() => connect());
    };
  }, [url, enabled, scheduleReconnect]);

  useEffect(() => {
    mountedRef.current = true;
    if (enabled && url) {
      connect();
    }
    return () => {
      mountedRef.current = false;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
    };
  }, [enabled, url, connect]);

  return { connectionStatus, reconnectCount };
}
