-- ============================================================================
-- MODULE 6: Scheduled Publishing Function & pg_cron Automation
-- Coding with Shankking94 Educational Platform
-- ============================================================================

-- 1. Create function to publish scheduled posts that are due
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
  -- Iterate through all scheduled posts whose time has arrived
  FOR post_record IN
    SELECT id, title, scheduled_at, author_id
    FROM public.posts
    WHERE status = 'scheduled'
      AND scheduled_at IS NOT NULL
      AND scheduled_at <= timezone('utc'::text, now())
      AND deleted_at IS NULL
    FOR UPDATE
  LOOP
    -- Update post status to published
    UPDATE public.posts
    SET status = 'published',
        published_at = post_record.scheduled_at,
        updated_at = timezone('utc'::text, now())
    WHERE id = post_record.id;

    -- Record activity log entry
    INSERT INTO public.article_activity_logs (post_id, user_id, action, notes)
    VALUES (
      post_record.id,
      post_record.author_id,
      'auto_published',
      'Post automatically transitioned from scheduled to published by system cron.'
    );

    due_count := due_count + 1;
  END LOOP;

  RETURN due_count;
END;
$$;

-- Allow authenticated users & anon (if invoking via client check or edge function) to call publish_due_posts
GRANT EXECUTE ON FUNCTION public.publish_due_posts() TO authenticated, anon, service_role;

-- 2. Setup pg_cron Job (Free-tier PostgreSQL Extension on Supabase)
-- NOTE: In Supabase, the pg_cron extension can be enabled under Database -> Extensions -> "pg_cron".
-- The DO block below safely registers the recurring cron job if pg_cron is enabled.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_extension WHERE extname = 'pg_cron'
  ) THEN
    -- Unschedule existing job if already present to avoid duplicate triggers
    PERFORM cron.unschedule('publish_due_posts_minutely')
    WHERE EXISTS (
      SELECT 1 FROM cron.job WHERE jobname = 'publish_due_posts_minutely'
    );

    -- Run every minute: check for scheduled posts due for publication
    PERFORM cron.schedule(
      'publish_due_posts_minutely',
      '* * * * *',
      'SELECT public.publish_due_posts();'
    );
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    -- If pg_cron is not yet enabled, ignore error and continue.
    -- The frontend service also runs an opportunistic trigger on page visits!
    NULL;
END $$;
