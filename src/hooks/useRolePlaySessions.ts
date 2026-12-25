import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { RolePlaySession } from '../lib/types';

export function useRolePlaySessions() {
  const [sessions, setSessions] = useState<RolePlaySession[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('role_play_sessions')
      .select('*')
      .order('created_at', { ascending: false });
    setSessions((data ?? []) as RolePlaySession[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveSession = useCallback(
    async (session: Omit<RolePlaySession, 'id' | 'created_at'>): Promise<RolePlaySession> => {
      const { data, error } = await supabase
        .from('role_play_sessions')
        .insert(session)
        .select()
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to save session');
      const saved = data as RolePlaySession;
      setSessions((prev) => [saved, ...prev]);
      return saved;
    },
    []
  );

  const deleteSession = useCallback(async (id: string) => {
    await supabase.from('role_play_sessions').delete().eq('id', id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  return { sessions, loading, refresh, saveSession, deleteSession };
}
