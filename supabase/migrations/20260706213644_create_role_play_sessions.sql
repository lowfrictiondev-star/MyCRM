/*
# Create role_play_sessions table

## Summary
Adds the data layer for the AI-powered voice role-play coaching feature.
Sales reps practice handling objections with an AI acting as a realistic prospect.
Sessions are saved with a full message transcript and GPT-4o coaching feedback.

## New Tables

### role_play_sessions
Stores the context, conversation transcript, and coaching results for each role-play session.

Columns:
- id (uuid, PK) – unique identifier
- scenario_type (text) – "suggested" for preset cards, "custom" for user-defined context
- scenario_label (text) – short title shown in the session and history list
- scenario_context (jsonb) – full context object; for suggested: { objection_id, objection_label,
  objection_description }; for custom: { industry, prospect_type, sales_stage, description }
- prospect_name (text) – name given to the AI prospect (default "Alex")
- messages (jsonb) – ordered array of conversation turns:
  [{ "role": "prospect"|"rep", "content": string, "timestamp": string }]
- feedback (jsonb) – AI coaching analysis with the same shape as call analysis:
  { overall_score, rapport_score, discovery_score, objections_score, closing_score,
    summary, key_moments[], top_objections[], strengths[], improvements[] }
- duration_seconds (integer, nullable) – length of the session
- created_at (timestamptz) – record creation timestamp

## Security

RLS enabled. Single-tenant app with no sign-in, so all policies use
TO anon, authenticated with USING (true) — same pattern as call_recordings.
*/

CREATE TABLE IF NOT EXISTS role_play_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario_type text NOT NULL CHECK (scenario_type IN ('suggested', 'custom')),
  scenario_label text NOT NULL,
  scenario_context jsonb NOT NULL DEFAULT '{}',
  prospect_name text NOT NULL DEFAULT 'Alex',
  messages jsonb NOT NULL DEFAULT '[]',
  feedback jsonb,
  duration_seconds integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_role_play_sessions_created_at ON role_play_sessions(created_at DESC);

ALTER TABLE role_play_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_role_play_sessions" ON role_play_sessions;
CREATE POLICY "anon_select_role_play_sessions" ON role_play_sessions
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_role_play_sessions" ON role_play_sessions;
CREATE POLICY "anon_insert_role_play_sessions" ON role_play_sessions
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_role_play_sessions" ON role_play_sessions;
CREATE POLICY "anon_update_role_play_sessions" ON role_play_sessions
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_role_play_sessions" ON role_play_sessions;
CREATE POLICY "anon_delete_role_play_sessions" ON role_play_sessions
FOR DELETE TO anon, authenticated USING (true);
