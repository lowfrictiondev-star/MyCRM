/*
# Create call_recordings table and storage bucket for AI call analysis

## Summary
Adds support for the AI-powered call analysis and coaching feature.
Sales reps upload call recordings which are transcribed via Whisper and
analyzed by GPT-4o to produce coaching scores and feedback.

## New Tables

### call_recordings
Stores metadata and AI analysis results for each uploaded call recording.

Columns:
- id (uuid, PK) – unique identifier
- lead_id (uuid, nullable, FK to leads) – optional link to a lead record
- audio_path (text) – path within the 'recordings' storage bucket
- transcript (text, nullable) – full transcript from Whisper
- status (text) – uploading | processing | ready | error
- duration_seconds (integer, nullable) – call duration from transcription
- recorded_at (date) – when the call actually happened (user-supplied)
- analysis (jsonb, nullable) – AI analysis with scores and coaching notes
- error_message (text, nullable) – error details when status = error
- created_at (timestamptz) – record creation timestamp

## Storage

Creates a 'recordings' bucket capped at 25 MB per file (Whisper API limit)
accepting common audio formats.

## Security

RLS enabled on call_recordings. Single-tenant app (no sign-in), so
all policies use TO anon, authenticated with USING (true).

Storage bucket policies grant upload, read, update, and delete
to anon + authenticated roles.

## Notes
1. analysis JSON shape:
   { overall_score, rapport_score, discovery_score, objections_score,
     closing_score, summary, key_moments[], top_objections[],
     follow_up_draft, strengths[], improvements[] }
2. lead_id uses ON DELETE SET NULL to preserve recordings if a lead is deleted.
3. All statements are idempotent via IF NOT EXISTS / ON CONFLICT / DROP POLICY IF EXISTS.
*/

-- Main table
CREATE TABLE IF NOT EXISTS call_recordings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
  audio_path text NOT NULL,
  transcript text,
  status text NOT NULL DEFAULT 'uploading'
    CHECK (status IN ('uploading', 'processing', 'ready', 'error')),
  duration_seconds integer,
  recorded_at date NOT NULL,
  analysis jsonb,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_call_recordings_lead_id ON call_recordings(lead_id);
CREATE INDEX IF NOT EXISTS idx_call_recordings_recorded_at ON call_recordings(recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_call_recordings_status ON call_recordings(status);
CREATE INDEX IF NOT EXISTS idx_call_recordings_created_at ON call_recordings(created_at DESC);

-- RLS
ALTER TABLE call_recordings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_call_recordings" ON call_recordings;
CREATE POLICY "anon_select_call_recordings" ON call_recordings
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_call_recordings" ON call_recordings;
CREATE POLICY "anon_insert_call_recordings" ON call_recordings
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_call_recordings" ON call_recordings;
CREATE POLICY "anon_update_call_recordings" ON call_recordings
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_call_recordings" ON call_recordings;
CREATE POLICY "anon_delete_call_recordings" ON call_recordings
FOR DELETE TO anon, authenticated USING (true);

-- Storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'recordings',
  'recordings',
  false,
  26214400,
  ARRAY['audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/x-m4a', 'audio/ogg', 'audio/webm', 'video/mp4', 'audio/m4a']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
DROP POLICY IF EXISTS "allow_upload_recordings" ON storage.objects;
CREATE POLICY "allow_upload_recordings" ON storage.objects
FOR INSERT TO anon, authenticated
WITH CHECK (bucket_id = 'recordings');

DROP POLICY IF EXISTS "allow_select_recordings" ON storage.objects;
CREATE POLICY "allow_select_recordings" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'recordings');

DROP POLICY IF EXISTS "allow_update_recordings" ON storage.objects;
CREATE POLICY "allow_update_recordings" ON storage.objects
FOR UPDATE TO anon, authenticated
USING (bucket_id = 'recordings') WITH CHECK (bucket_id = 'recordings');

DROP POLICY IF EXISTS "allow_delete_recordings" ON storage.objects;
CREATE POLICY "allow_delete_recordings" ON storage.objects
FOR DELETE TO anon, authenticated
USING (bucket_id = 'recordings');
