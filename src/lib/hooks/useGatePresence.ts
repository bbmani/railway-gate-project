'use client';

import { useEffect, useState } from 'react';
import { getSupabasePublic } from '@/lib/db/supabase';

/**
 * Joins a lightweight Supabase Realtime Presence channel for the active gate
 * so commuters can see how many Hosur locals are checking live right now ($0 Free tier).
 */
export function useGatePresence(gateId: string): number | null {
  const [onlineCount, setOnlineCount] = useState<number | null>(null);

  useEffect(() => {
    const supabase = getSupabasePublic();
    if (!supabase) return;

    const clientKey =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `anon-${Math.random().toString(36).slice(2, 10)}`;

    const channel = supabase.channel(`gate-presence:${gateId}`, {
      config: { presence: { key: clientKey } },
    });

    const syncCount = () => {
      const state = channel.presenceState();
      const count = Object.keys(state).length;
      setOnlineCount(count > 0 ? count : 1);
    };

    channel
      .on('presence', { event: 'sync' }, syncCount)
      .on('presence', { event: 'join' }, syncCount)
      .on('presence', { event: 'leave' }, syncCount)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          try {
            await channel.track({ online_at: new Date().toISOString() });
          } catch {
            // Ignore transient realtime track errors
          }
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [gateId]);

  return onlineCount;
}
