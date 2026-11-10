# Supabase Storage Configuration Guide (Module 6)
## Coding with Shankking94 – Full-Stack Coding Knowledge & AI Learning Platform

This document explains the configuration of Supabase Storage buckets for article illustrations, diagrams, and cover images in **Module 6**.

---

## 1. Bucket Specifications

| Bucket Name | Access | Max Size | Allowed MIME Types | Purpose |
|---|---|---|---|---|
| `article-public` | **Public** | 5 MB | `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/svg+xml` | Featured images and media embedded in published articles. Public read-only access. |
| `article-drafts` | **Private** | 5 MB | `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/svg+xml` | Temporary uploads for working drafts and pending moderation articles. Author/Admin only. |

---

## 2. Setup via Supabase SQL Editor

If you have already executed `supabase/migrations/20261107000003_create_posts_and_publishing.sql`, the buckets are provisioned automatically.

To manually create or inspect the buckets in the **Supabase Dashboard -> Storage**:

```sql
-- 1. Create Public Bucket for Published Articles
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

-- 2. Create Private Bucket for In-Progress Drafts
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
```

---

## 3. Storage Row Level Security (RLS) Policies

To enforce author isolation and security in Supabase Storage, run the following policies:

```sql
-- Allow public reading of objects in 'article-public'
DROP POLICY IF EXISTS "Public can view article-public images" ON storage.objects;
CREATE POLICY "Public can view article-public images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'article-public');

-- Allow authenticated users to upload images to 'article-public' and 'article-drafts' (<5MB)
DROP POLICY IF EXISTS "Authenticated users can upload article media" ON storage.objects;
CREATE POLICY "Authenticated users can upload article media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('article-public', 'article-drafts')
  );

-- Allow authors to update or delete their own media
DROP POLICY IF EXISTS "Authors can manage own article images" ON storage.objects;
CREATE POLICY "Authors can manage own article images"
  ON storage.objects FOR ALL
  TO authenticated
  USING (
    bucket_id IN ('article-public', 'article-drafts')
    AND (auth.uid() = owner OR public.is_admin())
  );
```

---

## 4. Local Development & Offline Fallback

The client application includes automatic fallback handling in `src/services/postService.ts`:
- When Supabase credentials or network access are unavailable, the image upload pipeline converts the image file into a local Data URL (`data:image/png;base64,...`) via HTML5 `FileReader`.
- Size limits (<5MB) and format validations (`JPG`, `PNG`, `WEBP`, `GIF`, `SVG`) are strictly verified on the client before processing.
- This ensures offline testing and local demonstrations work reliably without external dependencies.
