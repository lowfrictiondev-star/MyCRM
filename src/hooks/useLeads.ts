import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Lead, LeadInput } from '../lib/types';

export function useLeads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      setError(error.message);
    } else {
      setLeads((data || []) as Lead[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createLead = useCallback(async (input: LeadInput): Promise<Lead | null> => {
    const { data, error } = await supabase
      .from('leads')
      .insert(input)
      .select()
      .single();
    if (error) throw new Error(error.message);
    const created = data as Lead;
    setLeads((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateLead = useCallback(async (id: string, patch: Partial<LeadInput>): Promise<void> => {
    const { data, error } = await supabase
      .from('leads')
      .update(patch)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    const updated = data as Lead;
    setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
  }, []);

  const deleteLead = useCallback(async (id: string): Promise<void> => {
    const { error } = await supabase.from('leads').delete().eq('id', id);
    if (error) throw new Error(error.message);
    setLeads((prev) => prev.filter((l) => l.id !== id));
  }, []);

  return { leads, loading, error, refresh, createLead, updateLead, deleteLead };
}
