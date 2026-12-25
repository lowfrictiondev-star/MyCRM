/*
# Add 'paid' lead source

1. Modified Tables
- `leads`
  - `lead_source` CHECK constraint widened to include 'paid' alongside 'company', 'self', 'referral'.
    'paid' represents leads acquired from a paid list or lead generation service.

2. Security
- No RLS or policy changes. Existing anon + authenticated CRUD policies remain in place.

3. Notes
- No data backfill needed: existing rows keep their current valid source values.
- The constraint is dropped and recreated (CHECK constraints cannot be altered in place).
- Idempotent: safe to re-run.
*/

ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_lead_source_check;

ALTER TABLE leads ADD CONSTRAINT leads_lead_source_check
  CHECK (lead_source IN ('company', 'self', 'referral', 'paid'));
