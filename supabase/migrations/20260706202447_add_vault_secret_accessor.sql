/*
# Add secure Vault accessor for Edge Functions

Creates a SECURITY DEFINER function that allows the edge function's
service role client to read encrypted secrets from Supabase Vault.

The vault.decrypted_secrets view requires the pgsodium_keyholder role
which the service_role does not have. This wrapper function runs as the
definer (superuser) so it can safely bridge that gap.

## New Functions
- public.get_app_secret(secret_name text) → text
  Returns the decrypted value of a named secret from vault.decrypted_secrets.
  Returns NULL if the secret does not exist.
  SECURITY DEFINER — runs as the function owner, not the caller.
*/

CREATE OR REPLACE FUNCTION public.get_app_secret(secret_name text)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, vault
AS $$
  SELECT decrypted_secret
  FROM vault.decrypted_secrets
  WHERE name = secret_name
  LIMIT 1;
$$;
