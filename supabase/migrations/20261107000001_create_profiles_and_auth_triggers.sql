-- ====================================================================
-- Coding with Shankking94 - Module 3: Authentication & Role Access
-- Migration: Create Profiles Table, Role Trigger, and Non-Recursive RLS
-- ====================================================================

-- 1. Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'student')),
  theme_preferences JSONB DEFAULT '{
    "accentColor": "orange",
    "headingStyle": "modern",
    "buttonStyle": "rounded",
    "cardStyle": "elevated",
    "codeBlockStyle": "dark-editor",
    "isDarkMode": false
  }'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for role and email lookups
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- 2. Updated_at auto-updater
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_profiles_timestamp ON public.profiles;
CREATE TRIGGER update_profiles_timestamp
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3. User Registration Trigger on auth.users
-- Automatically provisions student profile on signup
-- SECURITY: Hardcodes 'student' role. NEVER trusts client user_metadata for role!
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    avatar_url,
    role,
    theme_preferences
  )
  VALUES (
    NEW.id,
    LOWER(TRIM(NEW.email)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', ''),
    'student', -- Strict rule: All public signups default to student
    COALESCE(
      NEW.raw_user_meta_data->'theme_preferences',
      '{"accentColor": "orange", "headingStyle": "modern", "buttonStyle": "rounded", "cardStyle": "elevated", "codeBlockStyle": "dark-editor", "isDarkMode": false}'::jsonb
    )
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = CASE
      WHEN public.profiles.full_name IS NULL OR public.profiles.full_name = ''
      THEN EXCLUDED.full_name
      ELSE public.profiles.full_name
    END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 5. Helper Function: is_admin()
-- Evaluates whether caller holds 'admin' role in public.profiles or app_metadata
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  caller_role TEXT;
BEGIN
  -- Reads caller's own role using the simple primary key lookup
  SELECT role INTO caller_role
  FROM public.profiles
  WHERE id = auth.uid();
  
  RETURN LOWER(TRIM(COALESCE(caller_role, ''))) = 'admin';
END;
$$;

-- 6. Clean Non-Recursive RLS Policies
-- Policy 1: Any user can read their own profile (NO function calls, NO recursion risk)
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can read own profile or admin reads all" ON public.profiles;
CREATE POLICY "Users can read own profile"
  ON public.profiles
  FOR SELECT
  USING (
    auth.uid() = id
  );

-- Policy 2: Admins can inspect other user profiles
DROP POLICY IF EXISTS "Admins can read all profiles" ON public.profiles;
CREATE POLICY "Admins can read all profiles"
  ON public.profiles
  FOR SELECT
  USING (
    auth.uid() != id AND public.is_admin()
  );

-- Policy 3: Users can update their own permitted profile fields
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  USING (
    auth.uid() = id
  )
  WITH CHECK (
    auth.uid() = id
  );

-- Policy 4: Admins can update any profile
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles"
  ON public.profiles
  FOR UPDATE
  USING (
    auth.uid() != id AND public.is_admin()
  )
  WITH CHECK (
    auth.uid() != id AND public.is_admin()
  );

-- Policy 5: Allow inserts from triggers and signup provisioning
DROP POLICY IF EXISTS "Enable insert for authenticated users and triggers" ON public.profiles;
CREATE POLICY "Enable insert for authenticated users and triggers"
  ON public.profiles
  FOR INSERT
  WITH CHECK (
    auth.uid() = id OR auth.role() = 'service_role' OR auth.uid() IS NULL
  );

-- 7. Anti-Role-Escalation Trigger
-- Prevents non-admin callers from modifying the 'role' column
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Permission Denied: Only an administrator can modify account roles.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS check_profile_role_update ON public.profiles;
CREATE TRIGGER check_profile_role_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- ====================================================================
-- Initial Administrator Setup Instruction:
-- Run this in the Supabase SQL Editor after the admin creates an account:
--
-- UPDATE public.profiles
-- SET role = 'admin'
-- WHERE email = 'owner@example.com';
-- ====================================================================
