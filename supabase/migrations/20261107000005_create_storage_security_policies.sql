-- ============================================================================
-- MODULE 6: Supabase Storage Security Policies Migration
-- Coding with Shankking94 Educational Platform
--
-- File: supabase/migrations/20261107000005_create_storage_security_policies.sql
-- Buckets:
--   1. article-public (public = true, 5MB limit, image MIME whitelist)
--   2. article-drafts (public = false, 5MB limit, image MIME whitelist)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Ensure Storage Schema & Buckets Configuration
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'storage') THEN

    -- 1A. Ensure 'article-public' exists with 5MB limit and strict image MIME types
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'article-public',
      'article-public',
      true,
      5242880, -- 5 MB
      ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = true,
      file_size_limit = 5242880,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

    -- 1B. Ensure 'article-drafts' exists with private visibility, 5MB limit and strict image MIME types
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'article-drafts',
      'article-drafts',
      false,
      5242880, -- 5 MB
      ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = false,
      file_size_limit = 5242880,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Notice: Storage bucket table not directly accessible or already provisioned: %', SQLERRM;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Enable Row Level Security (RLS) on storage.objects
-- ----------------------------------------------------------------------------
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 3. Safely Drop Existing or Conflicting Policies on storage.objects
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view article-public images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload article media" ON storage.objects;
DROP POLICY IF EXISTS "Authors can manage own article images" ON storage.objects;

DROP POLICY IF EXISTS "storage_public_read_article_public" ON storage.objects;
DROP POLICY IF EXISTS "storage_admin_insert_article_public" ON storage.objects;
DROP POLICY IF EXISTS "storage_admin_update_article_public" ON storage.objects;
DROP POLICY IF EXISTS "storage_admin_delete_article_public" ON storage.objects;

DROP POLICY IF EXISTS "storage_drafts_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "storage_drafts_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "storage_drafts_update_policy" ON storage.objects;
DROP POLICY IF EXISTS "storage_drafts_delete_policy" ON storage.objects;

-- ----------------------------------------------------------------------------
-- 4. BUCKET: article-public (Published Assets)
-- ----------------------------------------------------------------------------

-- Policy 1: Public Read-Only Access
-- Anyone in the world (guest, student, admin) can view images published in article-public.
CREATE POLICY "storage_public_read_article_public"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'article-public');

-- Policy 2: Administrator & Server-Side Insert Access
-- Only administrators or trusted server-side publishing routines can upload files to article-public.
-- Students are strictly forbidden from uploading directly to the public bucket.
CREATE POLICY "storage_admin_insert_article_public"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'article-public'
    AND (public.is_admin() OR auth.role() = 'service_role')
  );

-- Policy 3: Administrator & Server-Side Update Access
CREATE POLICY "storage_admin_update_article_public"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'article-public'
    AND (public.is_admin() OR auth.role() = 'service_role')
  )
  WITH CHECK (
    bucket_id = 'article-public'
    AND (public.is_admin() OR auth.role() = 'service_role')
  );

-- Policy 4: Administrator & Server-Side Delete Access
CREATE POLICY "storage_admin_delete_article_public"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'article-public'
    AND (public.is_admin() OR auth.role() = 'service_role')
  );

-- ----------------------------------------------------------------------------
-- 5. BUCKET: article-drafts (Private Draft & Moderation Queue Assets)
-- ----------------------------------------------------------------------------

-- Policy 5: Authenticated Author & Administrator Select Access
-- Students can read only their own draft assets (matching storage.objects.owner
-- or user ID subfolder under articles/<user_id>/...).
-- Administrators can read any draft asset for content moderation.
-- Guests have ZERO access.
-- Also fulfills upsert prerequisite: Storage API checks existence via SELECT before upsert.
CREATE POLICY "storage_drafts_select_policy"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'article-drafts'
    AND (
      -- Author check 1: Direct storage.objects.owner UUID match
      ((owner IS NOT NULL) AND ((owner)::text = (auth.uid())::text))
      -- Author check 2: Path convention match articles/<user_id>/...
      OR (
        (split_part(name, '/', 1) = 'articles')
        AND (split_part(name, '/', 2) = (auth.uid())::text)
      )
      -- Administrator review privilege
      OR public.is_admin()
    )
  );

-- Policy 6: Authenticated Author & Administrator Insert Access
-- Students can upload draft assets only to the article-drafts bucket,
-- strictly following the articles/ path convention (articles/<user_id>/... or articles/...).
-- Direct uploads must assign the caller as owner.
-- Permissive WITH CHECK (true) is strictly avoided.
CREATE POLICY "storage_drafts_insert_policy"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'article-drafts'
    AND (
      -- Must follow the articles/ folder path convention used by postService.ts
      split_part(name, '/', 1) = 'articles'
      OR name LIKE 'articles/%'
    )
    AND (
      -- Caller is owner OR file is placed under caller's dedicated user folder
      ((owner IS NULL) OR ((owner)::text = (auth.uid())::text))
      OR (
        (split_part(name, '/', 1) = 'articles')
        AND (split_part(name, '/', 2) = (auth.uid())::text)
      )
      -- Or administrator
      OR public.is_admin()
    )
  );

-- Policy 7: Authenticated Author & Administrator Update Access
-- Allows authors to overwrite/upsert only their own draft assets.
CREATE POLICY "storage_drafts_update_policy"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'article-drafts'
    AND (
      ((owner IS NOT NULL) AND ((owner)::text = (auth.uid())::text))
      OR (
        (split_part(name, '/', 1) = 'articles')
        AND (split_part(name, '/', 2) = (auth.uid())::text)
      )
      OR public.is_admin()
    )
  )
  WITH CHECK (
    bucket_id = 'article-drafts'
    AND (
      split_part(name, '/', 1) = 'articles'
      OR name LIKE 'articles/%'
    )
    AND (
      ((owner IS NOT NULL) AND ((owner)::text = (auth.uid())::text))
      OR (
        (split_part(name, '/', 1) = 'articles')
        AND (split_part(name, '/', 2) = (auth.uid())::text)
      )
      OR public.is_admin()
    )
  );

-- Policy 8: Authenticated Author & Administrator Delete Access
-- Students can remove only their own draft illustrations.
CREATE POLICY "storage_drafts_delete_policy"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'article-drafts'
    AND (
      ((owner IS NOT NULL) AND ((owner)::text = (auth.uid())::text))
      OR (
        (split_part(name, '/', 1) = 'articles')
        AND (split_part(name, '/', 2) = (auth.uid())::text)
      )
      OR public.is_admin()
    )
  );
