/*
# Create leads and daily_activities tables for Sales CRM

1. New Tables

## `leads`
Stores every individual sales lead with editable sales-pipeline data.
- `id` (uuid, primary key)
- `first_name` (text, not null) - lead's first name
- `last_name` (text, not null) - lead's last name
- `lead_source` (text, not null) - one of: 'company', 'self', 'referral'
- `appointment_date` (date, nullable) - scheduled appointment date
- `show` (boolean, default false) - did the prospect show
- `presentation` (boolean, default false) - was a presentation given
- `disposition` (text, default 'follow-up') - one of: 'closed', 'lost', 'follow-up'
- `deal_type` (text, nullable) - one of: 'loan', 'VPP' (nullable until known)
- `expected_commission` (numeric(12,2), default 0) - expected commission in dollars
- `install_date` (date, nullable) - scheduled or actual install date
- `installed` (boolean, default false) - was the deal installed
- `referral_given` (boolean, default false) - was a referral given by this lead
- `notes` (text, nullable) - freeform notes
- `created_at` (timestamptz, default now())
- `updated_at` (timestamptz, default now())

## `daily_activities`
Stores daily lead-generation activity counts (one row per day).
- `id` (uuid, primary key)
- `activity_date` (date, not null, unique) - the calendar day
- `doors_knocked` (integer, default 0)
- `cold_dms` (integer, default 0) - cold DMs sent
- `emails` (integer, default 0)
- `referrals_asked` (integer, default 0)
- `reviews_asked` (integer, default 0)
- `notes` (text, nullable)
- `created_at` (timestamptz, default now())
- `updated_at` (timestamptz, default now())

2. Indexes
- `leads` on `appointment_date`, `install_date`, `lead_source`, `disposition`, `deal_type`
- `daily_activities` on `activity_date` (unique constraint)

3. Security
- Enable RLS on both tables.
- Single-tenant app with no sign-in: allow anon + authenticated full CRUD because data is intentionally shared.

4. Notes
- Enum-like values enforced via CHECK constraints rather than PG enums for easier future edits.
- expected_commission is numeric(12,2) to support dollar amounts with cents.
*/

-- Leads table
CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  lead_source text NOT NULL DEFAULT 'self' CHECK (lead_source IN ('company', 'self', 'referral')),
  appointment_date date,
  show boolean NOT NULL DEFAULT false,
  presentation boolean NOT NULL DEFAULT false,
  disposition text NOT NULL DEFAULT 'follow-up' CHECK (disposition IN ('closed', 'lost', 'follow-up')),
  deal_type text CHECK (deal_type IS NULL OR deal_type IN ('loan', 'VPP')),
  expected_commission numeric(12,2) NOT NULL DEFAULT 0,
  install_date date,
  installed boolean NOT NULL DEFAULT false,
  referral_given boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_leads_appointment_date ON leads (appointment_date);
CREATE INDEX IF NOT EXISTS idx_leads_install_date ON leads (install_date);
CREATE INDEX IF NOT EXISTS idx_leads_lead_source ON leads (lead_source);
CREATE INDEX IF NOT EXISTS idx_leads_disposition ON leads (disposition);
CREATE INDEX IF NOT EXISTS idx_leads_deal_type ON leads (deal_type);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads (created_at);

DROP POLICY IF EXISTS "anon_select_leads" ON leads;
CREATE POLICY "anon_select_leads" ON leads FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_leads" ON leads;
CREATE POLICY "anon_insert_leads" ON leads FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_leads" ON leads;
CREATE POLICY "anon_update_leads" ON leads FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_leads" ON leads;
CREATE POLICY "anon_delete_leads" ON leads FOR DELETE
  TO anon, authenticated USING (true);

-- updated_at trigger for leads
CREATE OR REPLACE FUNCTION update_leads_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_leads_updated_at ON leads;
CREATE TRIGGER trg_leads_updated_at
  BEFORE UPDATE ON leads
  FOR EACH ROW
  EXECUTE FUNCTION update_leads_updated_at();

-- Daily activities table
CREATE TABLE IF NOT EXISTS daily_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_date date NOT NULL UNIQUE,
  doors_knocked integer NOT NULL DEFAULT 0 CHECK (doors_knocked >= 0),
  cold_dms integer NOT NULL DEFAULT 0 CHECK (cold_dms >= 0),
  emails integer NOT NULL DEFAULT 0 CHECK (emails >= 0),
  referrals_asked integer NOT NULL DEFAULT 0 CHECK (referrals_asked >= 0),
  reviews_asked integer NOT NULL DEFAULT 0 CHECK (reviews_asked >= 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE daily_activities ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_daily_activities_activity_date ON daily_activities (activity_date);

DROP POLICY IF EXISTS "anon_select_daily_activities" ON daily_activities;
CREATE POLICY "anon_select_daily_activities" ON daily_activities FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_daily_activities" ON daily_activities;
CREATE POLICY "anon_insert_daily_activities" ON daily_activities FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_daily_activities" ON daily_activities;
CREATE POLICY "anon_update_daily_activities" ON daily_activities FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_daily_activities" ON daily_activities;
CREATE POLICY "anon_delete_daily_activities" ON daily_activities FOR DELETE
  TO anon, authenticated USING (true);

-- updated_at trigger for daily_activities
CREATE OR REPLACE FUNCTION update_daily_activities_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_daily_activities_updated_at ON daily_activities;
CREATE TRIGGER trg_daily_activities_updated_at
  BEFORE UPDATE ON daily_activities
  FOR EACH ROW
  EXECUTE FUNCTION update_daily_activities_updated_at();
