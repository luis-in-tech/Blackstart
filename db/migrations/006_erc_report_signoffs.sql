-- Idempotent local Docker/Postgres parity migration matching public.erc_report_signoffs
-- in Supabase (fwzoljrtisgmdkistygo). Append-only per (organization_id, report_period, signatory_slot).

CREATE TABLE IF NOT EXISTS public.erc_report_signoffs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  report_period text NOT NULL CHECK (report_period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  signatory_slot text NOT NULL CHECK (signatory_slot IN ('PREPARED', 'REVIEWED', 'APPROVED', 'NOTED')),
  signer_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  signer_name text NOT NULL CHECK (length(signer_name) BETWEEN 1 AND 160),
  signer_role text NOT NULL,
  report_digest char(64) NOT NULL CHECK (report_digest ~ '^[0-9a-f]{64}$'),
  ip_address text NOT NULL,
  signed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, report_period, signatory_slot)
);

CREATE INDEX IF NOT EXISTS idx_signoffs_org_period
  ON public.erc_report_signoffs (organization_id, report_period);

ALTER TABLE public.erc_report_signoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erc_report_signoffs FORCE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'erc_report_signoffs'
      AND policyname = 'erc_report_signoffs_select'
  ) THEN
    CREATE POLICY erc_report_signoffs_select
      ON public.erc_report_signoffs
      FOR SELECT
      USING (organization_id = public.jwt_organization_id());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'erc_report_signoffs'
      AND policyname = 'erc_report_signoffs_insert'
  ) THEN
    CREATE POLICY erc_report_signoffs_insert
      ON public.erc_report_signoffs
      FOR INSERT
      WITH CHECK (organization_id = public.jwt_organization_id());
  END IF;
END $$;
