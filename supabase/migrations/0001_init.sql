-- ============================================================================
-- CareerOS — Initial Schema Migration
-- Run this in: Supabase Dashboard → SQL Editor → New query
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE plan_type AS ENUM ('free', 'pro', 'lifetime');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE analysis_type AS ENUM (
    'resume_analysis',
    'job_match',
    'resume_tailoring',
    'cover_letter',
    'interview_prep',
    'linkedin'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE application_status AS ENUM (
    'saved', 'applied', 'oa', 'interview', 'offer', 'rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 2. PROFILES  (1:1 with auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id                     uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email                  text NOT NULL,
  full_name              text,
  plan                   plan_type NOT NULL DEFAULT 'free',
  stripe_customer_id     text UNIQUE,
  stripe_subscription_id text UNIQUE,
  lifetime_purchase_at   timestamptz,
  current_period_end     timestamptz,
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. RESUMES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS resumes (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  file_name    text NOT NULL,
  raw_text     text,
  file_size    int,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_resumes_user ON resumes(user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. ANALYSES  (every AI run)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS analyses (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  resume_id       uuid REFERENCES resumes(id) ON DELETE SET NULL,
  type            analysis_type NOT NULL,
  input_hash      text,
  result          jsonb NOT NULL,
  job_description text,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_analyses_user_type
  ON analyses(user_id, type, created_at DESC);

-- ----------------------------------------------------------------------------
-- 5. APPLICATIONS  (kanban tracker)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS applications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company    text NOT NULL,
  role       text NOT NULL,
  status     application_status NOT NULL DEFAULT 'saved',
  url        text,
  notes      text,
  applied_at date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_applications_user ON applications(user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 6. USAGE_EVENTS  (free-tier metering)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usage_events (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tool       analysis_type NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_usage_user_tool_date
  ON usage_events(user_id, tool, created_at DESC);

-- ----------------------------------------------------------------------------
-- 7. ANALYTICS_EVENTS  (first-party product analytics mirror)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS analytics_events (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    uuid,
  event      text NOT NULL,
  properties jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_analytics_event ON analytics_events(event, created_at DESC);

-- ============================================================================
-- 8. ROW LEVEL SECURITY
-- ============================================================================
ALTER TABLE profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE analyses        ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications    ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_events    ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

-- profiles: a user can read/update only their own row
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Generic per-user policy helper applied to each table
-- resumes
DROP POLICY IF EXISTS "resumes_select_own" ON resumes;
CREATE POLICY "resumes_select_own" ON resumes FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "resumes_insert_own" ON resumes;
CREATE POLICY "resumes_insert_own" ON resumes FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "resumes_update_own" ON resumes;
CREATE POLICY "resumes_update_own" ON resumes FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "resumes_delete_own" ON resumes;
CREATE POLICY "resumes_delete_own" ON resumes FOR DELETE USING (auth.uid() = user_id);

-- analyses
DROP POLICY IF EXISTS "analyses_select_own" ON analyses;
CREATE POLICY "analyses_select_own" ON analyses FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "analyses_insert_own" ON analyses;
CREATE POLICY "analyses_insert_own" ON analyses FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "analyses_update_own" ON analyses;
CREATE POLICY "analyses_update_own" ON analyses FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "analyses_delete_own" ON analyses;
CREATE POLICY "analyses_delete_own" ON analyses FOR DELETE USING (auth.uid() = user_id);

-- applications
DROP POLICY IF EXISTS "applications_all_own" ON applications;
CREATE POLICY "applications_all_own" ON applications
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- usage_events: insert + select own
DROP POLICY IF EXISTS "usage_select_own" ON usage_events;
CREATE POLICY "usage_select_own" ON usage_events FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "usage_insert_own" ON usage_events;
CREATE POLICY "usage_insert_own" ON usage_events FOR INSERT WITH CHECK (auth.uid() = user_id);

-- analytics_events: anyone authenticated can insert their own; select own
DROP POLICY IF EXISTS "analytics_insert_own" ON analytics_events;
CREATE POLICY "analytics_insert_own" ON analytics_events
  FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
DROP POLICY IF EXISTS "analytics_select_own" ON analytics_events;
CREATE POLICY "analytics_select_own" ON analytics_events FOR SELECT USING (auth.uid() = user_id);

-- ============================================================================
-- 9. TRIGGER: auto-create profile on signup
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 10. updated_at maintenance
-- ============================================================================
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_touch ON profiles;
CREATE TRIGGER profiles_touch BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS applications_touch ON applications;
CREATE TRIGGER applications_touch BEFORE UPDATE ON applications
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============================================================================
-- 11. RPC: check usage limit for a tool
-- Free tier = 2 uses per tool per calendar month.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.check_usage_limit(p_tool analysis_type)
RETURNS TABLE (allowed boolean, used int, monthly_limit int, plan plan_type)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan plan_type;
  v_used int;
  v_limit int := 2;
BEGIN
  SELECT plan INTO v_plan FROM profiles WHERE id = auth.uid();
  IF v_plan IS NULL THEN
    v_plan := 'free';
  END IF;

  -- Pro / lifetime = unlimited
  IF v_plan IN ('pro', 'lifetime') THEN
    v_limit := 1000000;
  END IF;

  SELECT count(*)::int INTO v_used
  FROM usage_events
  WHERE user_id = auth.uid()
    AND tool = p_tool
    AND created_at >= date_trunc('month', now());

  SELECT
    (v_used < v_limit) AS allowed,
    v_used AS used,
    v_limit AS monthly_limit,
    v_plan AS plan;
END;
$$;

-- ============================================================================
-- 12. RPC: dashboard stats
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS TABLE (
  resumes_count int,
  analyses_count int,
  applications_count int,
  applications_by_status jsonb,
  weekly_analyses int
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  SELECT
    (SELECT count(*)::int FROM resumes WHERE user_id = auth.uid()) AS resumes_count,
    (SELECT count(*)::int FROM analyses WHERE user_id = auth.uid()) AS analyses_count,
    (SELECT count(*)::int FROM applications WHERE user_id = auth.uid()) AS applications_count,
    COALESCE((
      SELECT jsonb_object_agg(status, cnt)
      FROM (
        SELECT status, count(*)::int AS cnt
        FROM applications WHERE user_id = auth.uid()
        GROUP BY status
      ) s
    ), '{}'::jsonb) AS applications_by_status,
    (SELECT count(*)::int FROM analyses
       WHERE user_id = auth.uid()
         AND created_at >= now() - interval '7 days') AS weekly_analyses;
END;
$$;

-- ============================================================================
-- 13. STORAGE BUCKET
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('resumes', 'resumes', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: users manage only their own files under their user id prefix
DROP POLICY IF EXISTS "resumes_storage_insert_own" ON storage.objects;
CREATE POLICY "resumes_storage_insert_own" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'resumes'
    AND (auth.uid()::text = (storage.foldername(name))[1])
  );

DROP POLICY IF EXISTS "resumes_storage_select_own" ON storage.objects;
CREATE POLICY "resumes_storage_select_own" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'resumes'
    AND (auth.uid()::text = (storage.foldername(name))[1])
  );

DROP POLICY IF EXISTS "resumes_storage_delete_own" ON storage.objects;
CREATE POLICY "resumes_storage_delete_own" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'resumes'
    AND (auth.uid()::text = (storage.foldername(name))[1])
  );
