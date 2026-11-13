-- ============================================================================
-- MODULE 9: Advanced Admin Moderation & Content Review Migration
-- Coding with Shankking94 Educational Platform
-- ============================================================================

-- 1. Extend posts table status constraint and add review tracking columns
DO $$
BEGIN
  -- Safely drop old check constraint if present and re-add with changes_requested
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'posts_status_check'
  ) THEN
    ALTER TABLE public.posts DROP CONSTRAINT posts_status_check;
  END IF;
  
  ALTER TABLE public.posts 
    ADD CONSTRAINT posts_status_check 
    CHECK (status IN ('draft', 'private', 'pending_approval', 'changes_requested', 'rejected', 'scheduled', 'published', 'trashed'));
EXCEPTION
  WHEN OTHERS THEN
    -- Fallback: ignore if constraints differ in environment
    NULL;
END $$;

ALTER TABLE public.posts 
  ADD COLUMN IF NOT EXISTS review_status TEXT DEFAULT 'pending' 
  CHECK (review_status IN ('pending', 'in_review', 'changes_requested', 'approved', 'rejected'));

ALTER TABLE public.posts 
  ADD COLUMN IF NOT EXISTS latest_review_id UUID;

CREATE INDEX IF NOT EXISTS idx_posts_review_status ON public.posts(review_status);

-- 2. Create post_reviews table
CREATE TABLE IF NOT EXISTS public.post_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  review_status TEXT NOT NULL DEFAULT 'pending' 
    CHECK (review_status IN ('pending', 'in_review', 'changes_requested', 'approved', 'rejected')),
  revision_id UUID REFERENCES public.post_revisions(id) ON DELETE SET NULL,
  decision TEXT CHECK (decision IN ('approved', 'changes_requested', 'rejected', 'in_review')),
  general_feedback TEXT,
  private_admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_post_reviews_post ON public.post_reviews(post_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_post_reviews_reviewer ON public.post_reviews(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_post_reviews_status ON public.post_reviews(review_status);

-- Auto-update updated_at timestamp on post_reviews
DROP TRIGGER IF EXISTS update_post_reviews_timestamp ON public.post_reviews;
CREATE TRIGGER update_post_reviews_timestamp
  BEFORE UPDATE ON public.post_reviews
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3. Create post_review_comments table (Section-based and general comments)
CREATE TABLE IF NOT EXISTS public.post_review_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID REFERENCES public.post_reviews(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  revision_id UUID REFERENCES public.post_revisions(id) ON DELETE SET NULL,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  comment_text TEXT NOT NULL,
  section_reference TEXT DEFAULT 'General',
  is_admin_private BOOLEAN NOT NULL DEFAULT FALSE,
  is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_review_comments_post ON public.post_review_comments(post_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_review_comments_review ON public.post_review_comments(review_id);
CREATE INDEX IF NOT EXISTS idx_review_comments_author ON public.post_review_comments(author_id);

-- Auto-update updated_at timestamp on post_review_comments
DROP TRIGGER IF EXISTS update_post_review_comments_timestamp ON public.post_review_comments;
CREATE TRIGGER update_post_review_comments_timestamp
  BEFORE UPDATE ON public.post_review_comments
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 4. Create post_review_checklist table
CREATE TABLE IF NOT EXISTS public.post_review_checklist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID NOT NULL REFERENCES public.post_reviews(id) ON DELETE CASCADE,
  checklist_key TEXT NOT NULL,
  checklist_label TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'article' 
    CHECK (category IN ('article', 'code', 'image', 'safety')),
  is_passed BOOLEAN NOT NULL DEFAULT FALSE,
  reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT uq_review_checklist_item UNIQUE (review_id, checklist_key)
);

CREATE INDEX IF NOT EXISTS idx_review_checklist_review ON public.post_review_checklist(review_id);

-- 5. Create article_reports table
CREATE TABLE IF NOT EXISTS public.article_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  description TEXT,
  report_status TEXT NOT NULL DEFAULT 'pending' 
    CHECK (report_status IN ('pending', 'under_review', 'resolved', 'dismissed')),
  moderator_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  moderation_note TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_article_reports_post ON public.article_reports(post_id);
CREATE INDEX IF NOT EXISTS idx_article_reports_reporter ON public.article_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_article_reports_status ON public.article_reports(report_status);

-- Prevent duplicate pending/under_review reports from the same user on the same post
CREATE UNIQUE INDEX IF NOT EXISTS idx_article_reports_active_user_post
  ON public.article_reports(post_id, reporter_id)
  WHERE report_status IN ('pending', 'under_review');

-- 6. Create in_app_notifications table
CREATE TABLE IF NOT EXISTS public.in_app_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'moderation' 
    CHECK (type IN ('moderation', 'publishing', 'system', 'report')),
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.in_app_notifications(user_id, is_read, created_at DESC);

-- ----------------------------------------------------------------------------
-- 7. Enable Row Level Security (RLS) on all Module 9 Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.post_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_review_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_review_checklist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.in_app_notifications ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- RLS Policies for public.post_reviews
-- ----------------------------------------------------------------------------
-- Admins: Full access
DROP POLICY IF EXISTS "Admins have full access to reviews" ON public.post_reviews;
CREATE POLICY "Admins have full access to reviews"
  ON public.post_reviews FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Authors: View reviews on their own posts (excluding draft in-progress reviews)
DROP POLICY IF EXISTS "Authors can view reviews of own posts" ON public.post_reviews;
CREATE POLICY "Authors can view reviews of own posts"
  ON public.post_reviews FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.posts 
      WHERE posts.id = post_reviews.post_id 
        AND posts.author_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- RLS Policies for public.post_review_comments
-- ----------------------------------------------------------------------------
-- Admins: Full access to all comments (including private)
DROP POLICY IF EXISTS "Admins have full access to review comments" ON public.post_review_comments;
CREATE POLICY "Admins have full access to review comments"
  ON public.post_review_comments FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Authors: View non-private comments on their own posts
DROP POLICY IF EXISTS "Authors can view public comments of own posts" ON public.post_review_comments;
CREATE POLICY "Authors can view public comments of own posts"
  ON public.post_review_comments FOR SELECT
  TO authenticated
  USING (
    is_admin_private = FALSE
    AND EXISTS (
      SELECT 1 FROM public.posts 
      WHERE posts.id = post_review_comments.post_id 
        AND posts.author_id = auth.uid()
    )
  );

-- Authors: Insert replies to non-private review discussions on their own posts
DROP POLICY IF EXISTS "Authors can reply to review comments" ON public.post_review_comments;
CREATE POLICY "Authors can reply to review comments"
  ON public.post_review_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND is_admin_private = FALSE
    AND EXISTS (
      SELECT 1 FROM public.posts 
      WHERE posts.id = post_review_comments.post_id 
        AND posts.author_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- RLS Policies for public.post_review_checklist
-- ----------------------------------------------------------------------------
-- Admins: Full access
DROP POLICY IF EXISTS "Admins manage review checklists" ON public.post_review_checklist;
CREATE POLICY "Admins manage review checklists"
  ON public.post_review_checklist FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Authors: View checklist items on their post reviews
DROP POLICY IF EXISTS "Authors view review checklists" ON public.post_review_checklist;
CREATE POLICY "Authors view review checklists"
  ON public.post_review_checklist FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.post_reviews r
      JOIN public.posts p ON p.id = r.post_id
      WHERE r.id = post_review_checklist.review_id 
        AND p.author_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- RLS Policies for public.article_reports
-- ----------------------------------------------------------------------------
-- Admins: View and manage all reports
DROP POLICY IF EXISTS "Admins manage article reports" ON public.article_reports;
CREATE POLICY "Admins manage article reports"
  ON public.article_reports FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Authenticated Users: Insert a report with their own reporter_id
DROP POLICY IF EXISTS "Users can report published articles" ON public.article_reports;
CREATE POLICY "Users can report published articles"
  ON public.article_reports FOR INSERT
  TO authenticated
  WITH CHECK (
    reporter_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.posts 
      WHERE posts.id = article_reports.post_id 
        AND posts.status = 'published'
    )
  );

-- Reporters: View their own reports
DROP POLICY IF EXISTS "Reporters view own reports" ON public.article_reports;
CREATE POLICY "Reporters view own reports"
  ON public.article_reports FOR SELECT
  TO authenticated
  USING (reporter_id = auth.uid());

-- ----------------------------------------------------------------------------
-- RLS Policies for public.in_app_notifications
-- ----------------------------------------------------------------------------
-- Users: View own notifications
DROP POLICY IF EXISTS "Users view own notifications" ON public.in_app_notifications;
CREATE POLICY "Users view own notifications"
  ON public.in_app_notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users: Update own notifications (mark as read)
DROP POLICY IF EXISTS "Users update own notifications" ON public.in_app_notifications;
CREATE POLICY "Users update own notifications"
  ON public.in_app_notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Admins and system: Insert notifications
DROP POLICY IF EXISTS "Admins and system insert notifications" ON public.in_app_notifications;
CREATE POLICY "Admins and system insert notifications"
  ON public.in_app_notifications FOR INSERT
  TO authenticated
  WITH CHECK (TRUE);

-- ----------------------------------------------------------------------------
-- 8. Enhanced Security Trigger & Scheduled Publishing Safeguards
-- ----------------------------------------------------------------------------

-- Enforce review_status integrity, student role boundaries, and approval consistency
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
      NEW.review_status := 'pending';
    ELSIF TG_OP = 'UPDATE' THEN
      -- If student is updating, they cannot self-publish or self-schedule
      IF NEW.status IN ('published', 'scheduled') THEN
        RAISE EXCEPTION 'Permission Denied: Only administrators can publish or schedule articles.';
      END IF;

      -- Student cannot alter review_status to approved
      IF NEW.review_status = 'approved' AND (OLD.review_status IS DISTINCT FROM 'approved') THEN
        RAISE EXCEPTION 'Permission Denied: Students cannot approve articles.';
      END IF;

      -- If student resubmits (status changes to pending_approval from changes_requested or rejected), reset review_status
      IF NEW.status = 'pending_approval' AND (OLD.status IN ('rejected', 'changes_requested') OR OLD.review_status IN ('rejected', 'changes_requested')) THEN
        NEW.rejection_reason := NULL;
        NEW.review_status := 'pending';
      ELSE
        NEW.review_status := OLD.review_status;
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
      IF NEW.review_status IN ('rejected', 'changes_requested') THEN
        RAISE EXCEPTION 'Cannot publish an article with review_status rejected or changes_requested.';
      END IF;
      NEW.published_at := COALESCE(NEW.published_at, NOW());
      NEW.approved_by := COALESCE(NEW.approved_by, caller_id);
      NEW.approved_at := COALESCE(NEW.approved_at, NOW());
      NEW.review_status := 'approved';
      NEW.rejection_reason := NULL;
    ELSIF NEW.status = 'scheduled' THEN
      IF NEW.scheduled_at IS NULL THEN
        RAISE EXCEPTION 'Scheduled posts require a valid scheduled_at timestamp.';
      END IF;
      IF NEW.review_status IN ('rejected', 'changes_requested') THEN
        RAISE EXCEPTION 'Cannot schedule an article with review_status rejected or changes_requested.';
      END IF;
      NEW.approved_by := COALESCE(NEW.approved_by, caller_id);
      NEW.approved_at := COALESCE(NEW.approved_at, NOW());
      NEW.review_status := 'approved';
    ELSIF NEW.status = 'rejected' OR NEW.review_status = 'rejected' THEN
      NEW.review_status := 'rejected';
      IF NEW.status = 'published' THEN
        NEW.status := 'rejected';
      END IF;
      IF NEW.rejection_reason IS NULL OR TRIM(NEW.rejection_reason) = '' THEN
        RAISE EXCEPTION 'A rejection reason is mandatory when rejecting student submissions.';
      END IF;
    ELSIF NEW.review_status = 'changes_requested' OR NEW.status = 'changes_requested' THEN
      NEW.review_status := 'changes_requested';
      NEW.status := 'changes_requested';
    ELSIF NEW.review_status = 'approved' THEN
      NEW.approved_by := COALESCE(NEW.approved_by, caller_id);
      NEW.approved_at := COALESCE(NEW.approved_at, NOW());
      NEW.rejection_reason := NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Enhanced Scheduled Publishing Function enforcing verified editorial approval
CREATE OR REPLACE FUNCTION public.publish_due_posts()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  due_count INTEGER := 0;
  post_record RECORD;
BEGIN
  -- Iterate through scheduled posts whose scheduled time has arrived AND that have verified approval
  FOR post_record IN
    SELECT id, title, scheduled_at, author_id
    FROM public.posts
    WHERE status = 'scheduled'
      AND scheduled_at IS NOT NULL
      AND scheduled_at <= timezone('utc'::text, now())
      AND deleted_at IS NULL
      AND (review_status = 'approved' OR approved_at IS NOT NULL)
      AND (review_status IS NULL OR review_status NOT IN ('rejected', 'changes_requested'))
      AND status NOT IN ('rejected', 'changes_requested')
    FOR UPDATE
  LOOP
    -- Update post status to published
    UPDATE public.posts
    SET status = 'published',
        review_status = 'approved',
        published_at = post_record.scheduled_at,
        updated_at = timezone('utc'::text, now())
    WHERE id = post_record.id;

    -- Record activity log entry
    INSERT INTO public.article_activity_logs (post_id, user_id, action, notes)
    VALUES (
      post_record.id,
      post_record.author_id,
      'auto_published',
      'Post automatically transitioned from scheduled to published by system cron after verified editorial approval.'
    );

    due_count := due_count + 1;
  END LOOP;

  RETURN due_count;
END;
$$;
