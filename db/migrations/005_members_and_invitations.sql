-- Idempotent migration for local Docker / Postgres parity matching Supabase schema
-- Adds org-admin, verification, deactivation, invitations, and single-use auth tokens.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS organization_label text,
  ADD COLUMN IF NOT EXISTS is_org_admin boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS email_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS deactivated_at timestamptz,
  ADD COLUMN IF NOT EXISTS password_changed_at timestamptz;

UPDATE public.users
SET is_org_admin = true,
    email_verified_at = COALESCE(email_verified_at, now())
WHERE lower(email) = 'ceo@meralco-blackstart.ph';

CREATE TABLE IF NOT EXISTS public.organization_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (
    role IN (
      'CEO Portfolio View',
      'EC General Manager',
      'Field Auditor',
      'ERC Compliance Read-Only'
    )
  ),
  token_hash char(64) NOT NULL UNIQUE,
  invited_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  accepted_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  revoked_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.auth_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('password_reset', 'email_verification')),
  token_hash char(64) NOT NULL UNIQUE,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_invitations_org ON public.organization_invitations (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_tokens_org ON public.auth_tokens (organization_id, user_id, created_at DESC);

ALTER TABLE public.organization_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_invitations FORCE ROW LEVEL SECURITY;

ALTER TABLE public.auth_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_tokens FORCE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_invitations'
      AND policyname = 'organization_invitations_tenant_isolation'
  ) THEN
    CREATE POLICY organization_invitations_tenant_isolation
      ON public.organization_invitations
      FOR ALL
      USING (organization_id = public.jwt_organization_id())
      WITH CHECK (organization_id = public.jwt_organization_id());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_invitations'
      AND policyname = 'organization_invitations_token_lookup'
  ) THEN
    CREATE POLICY organization_invitations_token_lookup
      ON public.organization_invitations
      FOR SELECT
      USING (current_setting('blackstart.auth_lookup', true) = 'on');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'auth_tokens'
      AND policyname = 'auth_tokens_tenant_isolation'
  ) THEN
    CREATE POLICY auth_tokens_tenant_isolation
      ON public.auth_tokens
      FOR ALL
      USING (organization_id = public.jwt_organization_id())
      WITH CHECK (organization_id = public.jwt_organization_id());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'auth_tokens'
      AND policyname = 'auth_tokens_token_lookup'
  ) THEN
    CREATE POLICY auth_tokens_token_lookup
      ON public.auth_tokens
      FOR SELECT
      USING (current_setting('blackstart.auth_lookup', true) = 'on');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'users'
      AND policyname = 'users_login_lookup'
  ) THEN
    CREATE POLICY users_login_lookup
      ON public.users
      FOR SELECT
      USING (current_setting('blackstart.auth_lookup', true) = 'on');
  END IF;
END $$;
