'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { standingsData, syncStatusData } from '@/lib/data';
import type { LiveSnapshot } from '@/types/football';

interface LiveContextValue {
  liveData: LiveSnapshot;
  isLiveActive: boolean;
  lastPolledSource: 'static' | 'turso-live';
}

const DEFAULT_SNAPSHOT: LiveSnapshot = {
  updatedAtTsi: syncStatusData.lastSyncedAt,
  updatedAtIso: syncStatusData.lastSyncedIso,
  lastTickEpoch: 0,
  currentRound: syncStatusData.currentRound,
  standings: standingsData.standings,
  liveAndUpcoming: syncStatusData.upcomingKickoffs ?? [],
};

const ACTIVE_STATES = new Set([
  'first half',
  '1st half',
  'half time',
  'halftime',
  'second half',
  '2nd half',
  'in progress',
  'live',
  'extra time',
  'penalties',
  'break time',
]);

const LiveDataContext = createContext<LiveContextValue>({
  liveData: DEFAULT_SNAPSHOT,
  isLiveActive: false,
  lastPolledSource: 'static',
});

export function LiveDataProvider({ children }: { children: React.ReactNode }) {
  const [liveData, setLiveData] = useState<LiveSnapshot>(DEFAULT_SNAPSHOT);
  const [source, setSource] = useState<'static' | 'turso-live'>('static');

  useEffect(() => {
    let cancelled = false;

    const poll = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const res = await fetch('/api/live', { cache: 'no-store' });
        if (!res.ok) return;
        const json = (await res.json()) as { ok?: boolean; data?: LiveSnapshot };
        if (!cancelled && json?.ok && json.data) {
          setLiveData(json.data);
          setSource('turso-live');
        }
      } catch {
        // Fallback silently to static JSON when offline or static-export mode
      }
    };

    poll();
    const timer = window.setInterval(poll, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const isLiveActive = useMemo(
    () =>
      (liveData.liveAndUpcoming || []).some((m) =>
        ACTIVE_STATES.has((m.state || '').trim().toLowerCase())
      ),
    [liveData.liveAndUpcoming]
  );

  const value = useMemo(
    () => ({ liveData, isLiveActive, lastPolledSource: source }),
    [liveData, isLiveActive, source]
  );

  return <LiveDataContext.Provider value={value}>{children}</LiveDataContext.Provider>;
}

export function useLiveData() {
  return useContext(LiveDataContext);
}
