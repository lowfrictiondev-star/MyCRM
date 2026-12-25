import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { CallRecording } from '../lib/types';

export function useCallRecordings() {
  const [recordings, setRecordings] = useState<CallRecording[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('call_recordings')
      .select('*')
      .order('recorded_at', { ascending: false })
      .order('created_at', { ascending: false });
    if (fetchError) {
      setError(fetchError.message);
    } else {
      setRecordings((data || []) as CallRecording[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Poll when recordings are in-flight
  useEffect(() => {
    const hasPending = recordings.some(
      (r) => r.status === 'uploading' || r.status === 'processing'
    );
    if (!hasPending) return;
    const interval = setInterval(refresh, 5000);
    return () => clearInterval(interval);
  }, [recordings, refresh]);

  const uploadCall = useCallback(
    async (
      file: File,
      leadId: string | null,
      recordedAt: string
    ): Promise<CallRecording> => {
      const path = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

      const { error: uploadError } = await supabase.storage
        .from('recordings')
        .upload(path, file, { contentType: file.type });
      if (uploadError) throw new Error(uploadError.message);

      const { data: recording, error: insertError } = await supabase
        .from('call_recordings')
        .insert({
          lead_id: leadId || null,
          audio_path: path,
          status: 'uploading',
          recorded_at: recordedAt,
        })
        .select()
        .single();
      if (insertError || !recording) {
        await supabase.storage.from('recordings').remove([path]);
        throw new Error(insertError?.message ?? 'Failed to create record');
      }

      const newRec = recording as CallRecording;
      setRecordings((prev) => [newRec, ...prev]);

      // Fire-and-forget edge function call
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
      fetch(`${supabaseUrl}/functions/v1/process-recording`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ recordingId: newRec.id }),
      }).catch(() => {});

      return newRec;
    },
    []
  );

  const retryProcessing = useCallback(async (recording: CallRecording) => {
    await supabase
      .from('call_recordings')
      .update({ status: 'uploading', error_message: null })
      .eq('id', recording.id);

    setRecordings((prev) =>
      prev.map((r) =>
        r.id === recording.id ? { ...r, status: 'uploading' as const, error_message: null } : r
      )
    );

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
    fetch(`${supabaseUrl}/functions/v1/process-recording`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ recordingId: recording.id }),
    }).catch(() => {});
  }, []);

  const deleteRecording = useCallback(
    async (id: string, audioPath: string): Promise<void> => {
      await supabase.storage.from('recordings').remove([audioPath]);
      const { error: deleteError } = await supabase
        .from('call_recordings')
        .delete()
        .eq('id', id);
      if (deleteError) throw new Error(deleteError.message);
      setRecordings((prev) => prev.filter((r) => r.id !== id));
    },
    []
  );

  return { recordings, loading, error, refresh, uploadCall, retryProcessing, deleteRecording };
}
