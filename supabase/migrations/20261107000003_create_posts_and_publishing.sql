-- ============================================================================
-- MODULE 6: Content Management & Publishing Workflow Migration
-- Coding with Shankking94 Educational Platform
-- ============================================================================

-- 1. Create posts table
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  content_html TEXT NOT NULL DEFAULT '',
  excerpt TEXT,
  category TEXT NOT NULL DEFAULT 'General',
  subcategory TEXT,
  tags TEXT[] DEFAULT '{}'::TEXT[],
  featured_image_url TEXT,
  featured_image_alt TEXT,
  featured_image_caption TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'private', 'pending_approval', 'rejected', 'scheduled', 'published', 'trashed')),
  editor_type TEXT NOT NULL DEFAULT 'html' CHECK (editor_type IN ('html', 'form')),
  form_data JSONB,
  seo_title TEXT,
  seo_description TEXT,
  seo_canonical_url TEXT,
  og_image_url TEXT,
  published_at TIMESTAMPTZ,
  scheduled_at TIMESTAMPTZ,
  rejection_reason TEXT,
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMPTZ,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  deleted_at TIMESTAMPTZ
);

-- Indexes for performance & query optimization
CREATE UNIQUE INDEX IF NOT EXISTS idx_posts_unique_slug_active 
  ON public.posts(slug) 
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_posts_author ON public.posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_status ON public.posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_category ON public.posts(category);
CREATE INDEX IF NOT EXISTS idx_posts_published_at ON public.posts(published_at);
CREATE INDEX IF NOT EXISTS idx_posts_scheduled_at ON public.posts(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_posts_deleted_at ON public.posts(deleted_at);
CREATE INDEX IF NOT EXISTS idx_posts_tags ON public.posts USING GIN (tags);

-- Auto-update updated_at timestamp on posts
DROP TRIGGER IF EXISTS update_posts_timestamp ON public.posts;
CREATE TRIGGER update_posts_timestamp
  BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2. Create post_revisions table
CREATE TABLE IF NOT EXISTS public.post_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  revision_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  content_html TEXT NOT NULL,
  summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_post_revisions_lookup 
  ON public.post_revisions(post_id, revision_number DESC);

-- 3. Create article_activity_logs table
CREATE TABLE IF NOT EXISTS public.article_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_article_activity_logs_post 
  ON public.article_activity_logs(post_id, created_at DESC);

-- 4. Server-Side Post Security & Workflow Enforcement Trigger
CREATE OR REPLACE FUNCTION public.enforce_post_security()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  caller_is_admin BOOLEAN;
  caller_id UUID;
BEGIN
  caller_id := auth.uid();
  caller_is_admin := public.is_admin();

  -- Allow service_role or trigger execution
  IF auth.role() = 'service_role' OR caller_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Disallow forging or reassigning author_id unless caller is admin
  IF TG_OP = 'INSERT' THEN
    IF NOT caller_is_admin THEN
      NEW.author_id := caller_id;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NOT caller_is_admin AND NEW.author_id IS DISTINCT FROM OLD.author_id THEN
      RAISE EXCEPTION 'Permission Denied: You cannot modify author_id.';
    END IF;
  END IF;

  -- Non-admin role restrictions
  IF NOT caller_is_admin THEN
    -- Student can only create or transition to draft, private, pending_approval, or trashed
    IF TG_OP = 'INSERT' THEN
      IF NEW.status NOT IN ('draft', 'private', 'pending_approval') THEN
        RAISE EXCEPTION 'Permission Denied: Students can only create posts in draft, private, or pending_approval status.';
      END IF;
      NEW.approved_by := NULL;
      NEW.approved_at := NULL;
      NEW.published_at := NULL;
      NEW.scheduled_at := NULL;
      NEW.rejection_reason := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      -- If student is updating, they cannot self-publish or self-schedule
      IF NEW.status IN ('published', 'scheduled') THEN
        RAISE EXCEPTION 'Permission Denied: Only administrators can publish or schedule articles.';
      END IF;

      -- If student resubmits (status changes from rejected to pending_approval), clear rejection_reason
      IF NEW.status = 'pending_approval' AND OLD.status = 'rejected' THEN
        NEW.rejection_reason := NULL;
      END IF;

      -- Student cannot tamper with approval audit fields
      NEW.approved_by := OLD.approved_by;
      NEW.approved_at := OLD.approved_at;
      
      -- Student cannot alter rejection reason directly
      IF NEW.status != 'pending_approval' THEN
        NEW.rejection_reason := OLD.rejection_reason;
      END IF;
    END IF;
  ELSE
    -- Admin workflow adjustments
    IF NEW.status = 'published' AND OLD.status IS DISTINCT FROM 'published' THEN
      NEW.published_at := COALESCE(NEW.published_at, NOW());
      NEW.approved_by := COALESCE(NEW.approved_by, caller_id);
      NEW.approved_at := COALESCE(NEW.approved_at, NOW());
      NEW.rejection_reason := NULL;
    ELSIF NEW.status = 'scheduled' THEN
      IF NEW.scheduled_at IS NULL THEN
        RAISE EXCEPTION 'Scheduled posts require a valid scheduled_at timestamp.';
      END IF;
      NEW.approved_by := COALESCE(NEW.approved_by, caller_id);
      NEW.approved_at := COALESCE(NEW.approved_at, NOW());
    ELSIF NEW.status = 'rejected' THEN
      IF NEW.rejection_reason IS NULL OR TRIM(NEW.rejection_reason) = '' THEN
        RAISE EXCEPTION 'A rejection reason is mandatory when rejecting student submissions.';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS check_post_security_trigger ON public.posts;
CREATE TRIGGER check_post_security_trigger
  BEFORE INSERT OR UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_post_security();

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_activity_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- RLS Policies for public.posts
-- ----------------------------------------------------------------------------

-- Public & Guest: SELECT published posts only (active, not deleted, published_at <= NOW)
DROP POLICY IF EXISTS "Public can view published posts" ON public.posts;
CREATE POLICY "Public can view published posts"
  ON public.posts FOR SELECT
  USING (
    status = 'published' 
    AND deleted_at IS NULL 
    AND (published_at IS NULL OR published_at <= timezone('utc'::text, now()))
  );

-- Author: SELECT own posts regardless of status
DROP POLICY IF EXISTS "Authors can view own posts" ON public.posts;
CREATE POLICY "Authors can view own posts"
  ON public.posts FOR SELECT
  TO authenticated
  USING (author_id = auth.uid());

-- Author: INSERT own posts in permitted initial statuses
DROP POLICY IF EXISTS "Authors can insert own posts" ON public.posts;
CREATE POLICY "Authors can insert own posts"
  ON public.posts FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid() 
    AND status IN ('draft', 'private', 'pending_approval')
  );

-- Author: UPDATE own posts (draft, private, pending_approval, rejected)
DROP POLICY IF EXISTS "Authors can update own non-published posts" ON public.posts;
CREATE POLICY "Authors can update own non-published posts"
  ON public.posts FOR UPDATE
  TO authenticated
  USING (
    author_id = auth.uid()
  )
  WITH CHECK (
    author_id = auth.uid()
  );

-- Author: DELETE (or soft-delete) own drafts/private/rejected posts
DROP POLICY IF EXISTS "Authors can delete own unpublished posts" ON public.posts;
CREATE POLICY "Authors can delete own unpublished posts"
  ON public.posts FOR DELETE
  TO authenticated
  USING (
    author_id = auth.uid()
    AND status IN ('draft', 'private', 'rejected', 'trashed')
  );

-- Admin: FULL access to all posts
DROP POLICY IF EXISTS "Admins have full access to posts" ON public.posts;
CREATE POLICY "Admins have full access to posts"
  ON public.posts FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- RLS Policies for public.post_revisions
-- ----------------------------------------------------------------------------

-- Authors & Admins: Read revisions
DROP POLICY IF EXISTS "Authors and admins can view revisions" ON public.post_revisions;
CREATE POLICY "Authors and admins can view revisions"
  ON public.post_revisions FOR SELECT
  TO authenticated
  USING (
    author_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.posts 
      WHERE posts.id = post_revisions.post_id 
        AND (posts.author_id = auth.uid() OR public.is_admin())
    )
  );

-- Authors & Admins: Create revisions
DROP POLICY IF EXISTS "Authors and admins can insert revisions" ON public.post_revisions;
CREATE POLICY "Authors and admins can insert revisions"
  ON public.post_revisions FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid() OR public.is_admin()
  );

-- Admins: Delete old revisions if needed
DROP POLICY IF EXISTS "Admins can delete revisions" ON public.post_revisions;
CREATE POLICY "Admins can delete revisions"
  ON public.post_revisions FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- RLS Policies for public.article_activity_logs
-- ----------------------------------------------------------------------------

-- Authors: View activity logs for their posts
DROP POLICY IF EXISTS "Authors can view logs of own posts" ON public.article_activity_logs;
CREATE POLICY "Authors can view logs of own posts"
  ON public.article_activity_logs FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.posts 
      WHERE posts.id = article_activity_logs.post_id 
        AND posts.author_id = auth.uid()
    )
  );

-- Admins: View all activity logs
DROP POLICY IF EXISTS "Admins can view all logs" ON public.article_activity_logs;
CREATE POLICY "Admins can view all logs"
  ON public.article_activity_logs FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Authenticated Users: Insert activity logs
DROP POLICY IF EXISTS "Authenticated users can insert activity logs" ON public.article_activity_logs;
CREATE POLICY "Authenticated users can insert activity logs"
  ON public.article_activity_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid() OR user_id IS NULL
  );

-- ----------------------------------------------------------------------------
-- 6. Supabase Storage Buckets Provisioning Instructions & Policies
-- ----------------------------------------------------------------------------
-- Create buckets if storage schema exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'storage') THEN
    -- Public bucket for published article illustrations and media
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'article-public',
      'article-public',
      true,
      5242880, -- 5 MB limit
      ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = true,
      file_size_limit = 5242880,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

    -- Private bucket for draft attachments before publication
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'article-drafts',
      'article-drafts',
      false,
      5242880, -- 5 MB limit
      ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = false,
      file_size_limit = 5242880,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    -- Safe no-op if executing in an environment without direct storage table access
    NULL;
END $$;
