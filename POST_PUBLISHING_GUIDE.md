# Content Management & Publishing Workflow Guide (Module 6)
## Coding with Shankking94 – Full-Stack Coding Knowledge & AI Learning Platform

This document provides a comprehensive operational guide to the Content Management and Publishing Workflow implemented in **Module 6** of the **Coding with Shankking94** educational platform.

---

## 1. Overview & Objectives

Module 6 turns the platform's content creation tools (Module 4 Blogger-Style HTML Editor and Module 5 Form-Based Structured Editor) into a permanent, production-ready publishing and content moderation system similar to Blogger and Dev.to, powered by Supabase PostgreSQL with strict Row Level Security (RLS).

### Key Architectural Pillars
- **Unified Article Table (`public.posts`)**: Both the HTML Editor and Form Editor read and write to the same database table with full schema parity.
- **Role-Gated State Machine**: Students cannot self-publish, self-approve, or forge author identities. Every submission follows a strict moderation workflow.
- **Asia/Kolkata (IST) Timezone Scheduling**: Publication scheduling is localized in Indian Standard Time (IST, UTC+05:30) with automatic UTC timestamp conversion for global database consistency.
- **Revision History (`public.post_revisions`)**: Automatic snapshot generation on every title/content update with full rollback support.
- **Activity Audit Trail (`public.article_activity_logs`)**: Tamper-proof event logs tracking post creation, submission, approval, scheduling, rejection, and deletion.
- **Storage Subsystem**: Dedicated buckets (`article-public` and `article-drafts`) for media attachments under 5MB with local data-URL fallback.
- **100% Free-Tier Architecture**: Uses standard PostgreSQL functions (`publish_due_posts()`), optional `pg_cron`, and client-side opportunistic triggers with zero paid background workers.

---

## 2. Article Status State Machine

Every article progresses through well-defined statuses:

```mermaid
stateDiagram-v2
    [*] --> draft: Author Creates Post
    [*] --> private: Author Saves Private
    draft --> private: Author Marks Private
    private --> draft: Author Reverts to Draft
    draft --> pending_approval: Author Submits for Review
    private --> pending_approval: Author Submits for Review
    pending_approval --> rejected: Admin Rejects (Feedback required)
    rejected --> pending_approval: Author Edits & Resubmits
    pending_approval --> published: Admin Approves & Publishes
    pending_approval --> scheduled: Admin Approves & Schedules
    scheduled --> published: Scheduler Publishes (IST Due)
    published --> draft: Admin Unpublishes
    draft --> trashed: Author / Admin Moves to Trash
    private --> trashed: Author / Admin Moves to Trash
    rejected --> trashed: Author / Admin Moves to Trash
    trashed --> draft: Restore from Trash
    trashed --> [*]: Admin Permanently Deletes
```

### Status Reference Table

| Status | Publicly Visible? | Who Can View? | Who Can Set? | Description |
|---|---|---|---|---|
| `draft` | ❌ No | Author & Admin | Author & Admin | Working draft in progress. Saved to DB or browser cache. |
| `private` | ❌ No | Author & Admin | Author & Admin | Personal notes or private educational study guides. |
| `pending_approval` | ❌ No | Author & Admin | Author | Student has submitted article to the admin moderation queue. |
| `rejected` | ❌ No | Author & Admin | Admin | Rejected by reviewer. Contains mandatory revision feedback. |
| `scheduled` | ❌ No | Author & Admin | Admin | Approved for publication at a future IST date/time. |
| `published` | ✅ Yes | Everyone (Guests, Students, Admins) | Admin | Live on `/learn/:slug`. Tracked with view count. |
| `trashed` | ❌ No | Author & Admin | Author & Admin | Soft-deleted (`deleted_at` set). Can be restored or deleted. |

---

## 3. Blogger-Style Publishing Settings Panel

Both `/editor/html` and `/editor/form` feature a Blogger-style slide-over Publishing Settings panel with 8 collapsible sections:

1. **Publishing Actions**:
   - **Admins**: "Publish Now" (immediate live release), "Schedule" (set future IST timestamp), "Save Draft", "Save Private".
   - **Students**: "Submit for Review" / "Resubmit for Review", "Save Draft", "Save Private", optional reviewer notes.
2. **Published On (Asia/Kolkata IST)**:
   - "Automatic" (publishes immediately upon approval).
   - "Set date and time (IST)" with `<input type="datetime-local">` displaying formatted IST string (`DD MMM YYYY, hh:mm A IST`).
3. **Permalink / Slug**:
   - Auto-generated kebab-case slug (`/learn/binary-search-descending-array`).
   - Custom editable slug with collision avoidance and "Regenerate" button.
4. **Labels & Tags**:
   - Badge tag chips with removable `x` buttons.
   - Enter/comma-separated input + 1-click popular suggestions (`Java`, `DSA`, `Python`, `Binary Search`, `Interview`, `GATE`, etc.).
5. **Category & Taxonomy**:
   - Primary category dropdown (DSA, Java, Python, Web Dev, CS Theory, System Design, Database, Interview).
   - Subcategory / topic field.
6. **Featured Image & Social Card**:
   - Upload file button (<5MB check) or direct image URL input.
   - Alt text (SEO/accessibility) and caption fields.
   - 16:9 thumbnail preview.
7. **SEO & Search Description**:
   - Meta description with live character counter (`0/160`).
   - Custom SEO title override.
8. **Post Revisions**:
   - Chronological revision history with revision number and timestamp.
   - One-click rollback button to restore any historical snapshot.

---

## 4. Admin Management Suites

### A. Content Management (`/admin/posts`)
- **Status Tabs**: All Posts, Published, Scheduled, Pending Review, Drafts, Private, Rejected, Trash.
- **Search & Filters**: Real-time search across title, slug, excerpt, tags; filter by category; sort by last updated, date created, published at, view count.
- **Bulk Actions**: Select multiple articles with checkboxes for bulk publishing or bulk trashing.
- **Row Actions**:
  - **Edit**: Intelligently routes to Form Editor (`/editor/form?id=:id`) or HTML Editor (`/editor/html?id=:id`) depending on `editor_type`.
  - **Preview**: Opens public reader in preview mode (`/learn/:slug?preview=true`).
  - **Publish Now / Unpublish**: Immediate status toggle.
  - **Schedule**: Date/time picker modal in IST.
  - **Trash / Restore / Permanent Delete**.

### B. Moderation Queue (`/admin/approvals`)
- Filtered specifically to student articles in `pending_approval`.
- Author metadata (full name, email, submission timestamp in IST).
- Full article review modal with Rendered tab (TipTap/Blogger preview) and Source tab (raw HTML).
- One-click approval actions:
  - "Approve & Publish Immediately"
  - "Approve & Schedule"
  - "Reject with Feedback" (requires mandatory reason text so student knows what to revise).

---

## 5. Student Author Studio (`/dashboard/my-posts`)

Students have a dedicated management interface for their submissions:
- Tabs for All Articles, Published, Under Review, Needs Revision, Drafts, Private.
- Prominent Red Feedback Banner for rejected articles displaying administrator feedback verbatim with a direct **"Edit & Resubmit"** button.
- Direct links to live articles on `/learn/:slug` with live view count for published content.

---

## 6. Scheduled Publishing Automation (pg_cron & Fallback)

### PostgreSQL Function: `publish_due_posts()`
The migration `supabase/migrations/20261107000004_setup_scheduled_publishing.sql` defines:

```sql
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
  FOR post_record IN
    SELECT id, title, scheduled_at, author_id
    FROM public.posts
    WHERE status = 'scheduled'
      AND scheduled_at IS NOT NULL
      AND scheduled_at <= timezone('utc'::text, now())
      AND deleted_at IS NULL
    FOR UPDATE
  LOOP
    UPDATE public.posts
    SET status = 'published',
        published_at = post_record.scheduled_at,
        updated_at = timezone('utc'::text, now())
    WHERE id = post_record.id;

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
```

### Free-Tier Automation Options
1. **Option A (Supabase pg_cron - Recommended)**:
   - In Supabase Dashboard -> Database -> Extensions -> Enable `pg_cron`.
   - The migration automatically registers:
     ```sql
     SELECT cron.schedule('publish_due_posts_minutely', '* * * * *', 'SELECT public.publish_due_posts();');
     ```
2. **Option B (Zero-Config Client-Side Fallback)**:
   - When any student, admin, or guest visits `/learn`, `/admin/posts`, or `/learn/:slug`, the client calls `checkAndPublishDueScheduledPosts()`.
   - This checks for scheduled posts whose IST time has elapsed and transitions them to published automatically, guaranteeing 100% free operation without requiring external cron servers!
