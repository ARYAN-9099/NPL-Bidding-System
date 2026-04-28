import { useEffect, useMemo, useRef, useState } from "react";

import { apiBaseUrl } from "../api/client";
import { useStore } from "../store/useStore";

function buildWsUrl(roleParam) {
  const url = new URL(apiBaseUrl);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.pathname = "/ws";
  url.searchParams.set("role", roleParam);
  return url.toString();
}

export function useWebSocket({ enabled, roleParam }) {
  const applyWsEvent = useStore((s) => s.applyWsEvent);

  const wsUrl = useMemo(() => {
    if (!roleParam) return null;
    return buildWsUrl(roleParam);
  }, [roleParam]);

  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const backoffMsRef = useRef(500);
  const stoppedRef = useRef(false);

  const [connected, setConnected] = useState(false);
  const [lastError, setLastError] = useState(null);

  useEffect(() => {
    stoppedRef.current = false;

    if (!enabled || !wsUrl) {
      setConnected(false);
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    const connect = () => {
      if (stoppedRef.current) return;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setConnected(true);
          setLastError(null);
          backoffMsRef.current = 500;
          try {
            ws.send(JSON.stringify({ event: "AUCTION_STATE" }));
          } catch {
            // ignore
          }
        };

        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data);
            if (!msg || typeof msg !== "object") return;
            if (typeof msg.event !== "string") return;
            applyWsEvent(msg.event, msg.payload);
          } catch {
            // ignore bad messages
          }
        };

        ws.onerror = () => {
          setLastError("WebSocket error");
        };

        ws.onclose = () => {
          setConnected(false);
          if (stoppedRef.current) return;

          const backoff = backoffMsRef.current;
          backoffMsRef.current = Math.min(4000, backoffMsRef.current * 2);
          reconnectTimerRef.current = setTimeout(connect, backoff);
        };
      } catch (err) {
        setConnected(false);
        setLastError(err?.message || "WebSocket failed");
      }
    };

    connect();

    return () => {
      stoppedRef.current = true;
      setConnected(false);

      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }

      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [enabled, wsUrl, applyWsEvent]);

  return { connected, lastError };
}
