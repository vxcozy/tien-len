import { useEffect, useState, useRef, useCallback } from 'react';
import type { Socket } from 'socket.io-client';
import type { PlayerRecord } from '@tienlen/shared';
import type { Leader } from './season-panel';

type Snapshot = { record?: PlayerRecord; leaders?: Leader[]; error?: string };

export function usePublicRecord(socket: Socket | null) {
  const [view, setView] = useState<Snapshot>({});
  const [claiming, setClaiming] = useState(false);
  const version = useRef(0);

  const fetchRecord = useCallback(async (claim: boolean) => {
    if (!socket?.connected) return;
    const request = ++version.current;
    setClaiming(claim);
    try {
      const result: Snapshot = await socket.timeout(8000).emitWithAck('player_record', { claim });
      if (request === version.current) setView(result);
    } catch {
      if (request === version.current) setView({ error: 'Couldn’t refresh your balance.' });
    } finally {
      if (request === version.current) setClaiming(false);
    }
  }, [socket]);

  const invalidate = useCallback(() => { version.current++; }, []);
  const refresh = useCallback(() => { void fetchRecord(false); }, [fetchRecord]);
  useEffect(() => {
    if (!socket) return;
    const start = window.setTimeout(refresh, 0);
    let midnight: number;
    function schedule() {
      const next = new Date();
      next.setUTCHours(24, 0, 0, 0);
      midnight = window.setTimeout(() => { refresh(); schedule(); }, Math.max(1000, +next - Date.now() + 250));
    }
    schedule();
    socket.on('wallet_changed', refresh);
    return () => {
      invalidate();
      window.clearTimeout(start);
      window.clearTimeout(midnight);
      socket.off('wallet_changed', refresh);
    };
  }, [socket, refresh, invalidate]);

  return { record: view.record, leaders: view.leaders ?? [], issue: view.error,
    claiming, claim: () => void fetchRecord(true), refresh };
}
