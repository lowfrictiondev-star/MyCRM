import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { DailyActivity, DailyActivityInput } from '../lib/types';

export function useActivities() {
  const [activities, setActivities] = useState<DailyActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('daily_activities')
      .select('*')
      .order('activity_date', { ascending: false });
    if (error) {
      setError(error.message);
    } else {
      setActivities((data || []) as DailyActivity[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const upsertActivity = useCallback(
    async (input: DailyActivityInput & { id?: string }): Promise<DailyActivity | null> => {
      if (input.id) {
        const { id, ...patch } = input;
        const { data, error } = await supabase
          .from('daily_activities')
          .update(patch)
          .eq('id', id)
          .select()
          .single();
        if (error) throw new Error(error.message);
        const updated = data as DailyActivity;
        setActivities((prev) =>
          prev.map((a) => (a.id === id ? updated : a)).sort((a, b) =>
            b.activity_date.localeCompare(a.activity_date)
          )
        );
        return updated;
      } else {
        const { data, error } = await supabase
          .from('daily_activities')
          .insert(input)
          .select()
          .single();
        if (error) throw new Error(error.message);
        const created = data as DailyActivity;
        setActivities((prev) =>
          [created, ...prev].sort((a, b) => b.activity_date.localeCompare(a.activity_date))
        );
        return created;
      }
    },
    []
  );

  const deleteActivity = useCallback(async (id: string): Promise<void> => {
    const { error } = await supabase.from('daily_activities').delete().eq('id', id);
    if (error) throw new Error(error.message);
    setActivities((prev) => prev.filter((a) => a.id !== id));
  }, []);

  return { activities, loading, error, refresh, upsertActivity, deleteActivity };
}
