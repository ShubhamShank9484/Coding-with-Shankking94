# Supabase Storage Configuration & Security Guide (Module 6)
## Coding with Shankking94 – Full-Stack Coding Knowledge & AI Learning Platform

This document details the configuration and Row Level Security (RLS) policies for Supabase Storage buckets:
- `article-public` (public = true, 5MB limit, image MIME whitelist)
- `article-drafts` (public = false, 5MB limit, image MIME whitelist)

Migration File: [`supabase/migrations/20261107000005_create_storage_security_policies.sql`](file:///c:/Users/LENOVO/Downloads/Coding%20with%20Shankking94/supabase/migrations/20261107000005_create_storage_security_policies.sql)

---

## 1. Bucket Specifications

| Bucket Name | Visibility | File Size Limit | Whitelisted MIME Types | Purpose |
|---|---|---|---|---|
| `article-public` | **Public** (`public = true`) | 5 MB (5,242,880 bytes) | `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/svg+xml` | Featured images, cover art, and diagrams embedded in published articles. Public read-only access. |
| `article-drafts` | **Private** (`public = false`) | 5 MB (5,242,880 bytes) | `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/svg+xml` | Temporary uploads for working drafts and articles under moderation review. Author and Admin only. |

---

## 2. Storage Row Level Security (RLS) Policies

To protect private student assets while keeping published articles readable globally, `storage.objects` is protected by 8 dedicated policies:

### Public Bucket (`article-public`)

| Policy Name | Action | Target Role | Access Rules |
|---|---|---|---|
| `storage_public_read_article_public` | `SELECT` | `public` (Guests, Students, Admins) | Anyone can view published article images (`bucket_id = 'article-public'`). |
| `storage_admin_insert_article_public` | `INSERT` | `authenticated` | Only administrators (`public.is_admin()`) or server-side workflows (`service_role`) can add files. |
| `storage_admin_update_article_public` | `UPDATE` | `authenticated` | Only administrators or server-side workflows can update files. |
| `storage_admin_delete_article_public` | `DELETE` | `authenticated` | Only administrators or server-side workflows can delete files. |

### Private Bucket (`article-drafts`)

| Policy Name | Action | Target Role | Access Rules |
|---|---|---|---|
| `storage_drafts_select_policy` | `SELECT` | `authenticated` | The author (`owner = auth.uid()` or path `articles/<user_id>/...`) and administrators (`public.is_admin()`) can view draft assets. Supports upsert existence checks. |
| `storage_drafts_insert_policy` | `INSERT` | `authenticated` | Authors can upload only under `articles/` path convention (`articles/<user_id>/...` or `articles/...`), owned by caller. Strict conditions; no `WITH CHECK (true)`. |
| `storage_drafts_update_policy` | `UPDATE` | `authenticated` | Authors can update/overwrite only their own draft assets. Admins can moderate. |
| `storage_drafts_delete_policy` | `DELETE` | `authenticated` | Authors can delete only their own draft assets. Admins can remove inappropriate assets. |

---

## 3. Verification SQL Query for Supabase SQL Editor

Run this query in your **Supabase Dashboard -> SQL Editor** to verify that all 8 policies are active on `storage.objects`:

```sql
SELECT 
  policyname,
  tablename,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
ORDER BY policyname;
```

### Expected Output Rows (8 Policies)

```
1. storage_admin_delete_article_public   | objects | {authenticated} | DELETE | (bucket_id = 'article-public' AND (public.is_admin() OR auth.role() = 'service_role'))
2. storage_admin_insert_article_public   | objects | {authenticated} | INSERT | ... WITH CHECK (bucket_id = 'article-public' AND (public.is_admin() OR auth.role() = 'service_role'))
3. storage_admin_update_article_public   | objects | {authenticated} | UPDATE | ... USING (...) WITH CHECK (...)
4. storage_drafts_delete_policy          | objects | {authenticated} | DELETE | (bucket_id = 'article-drafts' AND (owner = auth.uid() OR split_part(name, '/', 2) = auth.uid()::text OR public.is_admin()))
5. storage_drafts_insert_policy          | objects | {authenticated} | INSERT | ... WITH CHECK (bucket_id = 'article-drafts' AND split_part(name, '/', 1) = 'articles' AND ...)
6. storage_drafts_select_policy          | objects | {authenticated} | SELECT | (bucket_id = 'article-drafts' AND (owner = auth.uid() OR split_part(name, '/', 2) = auth.uid()::text OR public.is_admin()))
7. storage_drafts_update_policy          | objects | {authenticated} | UPDATE | ... USING (...) WITH CHECK (...)
8. storage_public_read_article_public    | objects | {public}        | SELECT | (bucket_id = 'article-public')
```

---

## 4. Security Test Matrix

### Test 1: Owner Access (Student A)
- **Actor**: Authenticated Student A (`auth.uid() = 'student-a-uuid'`).
- **Target**: `article-drafts/articles/student-a-uuid/cover.png`.
- **Expected Outcome**:
  - `INSERT`: **ALLOWED** (Matches user subfolder and `articles/` prefix).
  - `SELECT`: **ALLOWED** (Matches `auth.uid() = owner` or `split_part(name, '/', 2) = auth.uid()`).
  - `UPDATE`: **ALLOWED** (Enables seamless upsert without 403).
  - `DELETE`: **ALLOWED** (Author can remove their own image).

### Test 2: Cross-User Access (Student B -> Student A's Draft)
- **Actor**: Authenticated Student B (`auth.uid() = 'student-b-uuid'`).
- **Target**: `article-drafts/articles/student-a-uuid/cover.png`.
- **Expected Outcome**:
  - `SELECT`: **DENIED** (0 rows returned; `auth.uid()` does not match owner and student is not admin).
  - `UPDATE`: **DENIED** (Permission denied; RLS blocks update).
  - `DELETE`: **DENIED** (Permission denied; RLS blocks deletion).

### Test 3: Administrator Access
- **Actor**: Authenticated Admin (`public.is_admin() = true`).
- **Target**: `article-drafts/articles/student-a-uuid/cover.png` and `article-public/articles/cover.png`.
- **Expected Outcome**:
  - `article-drafts` Review: **ALLOWED** (Admin can inspect draft illustrations during moderation review).
  - `article-public` Publish / Upload: **ALLOWED** (Admin can move approved images into public storage).

### Test 4: Guest Access (Unauthenticated)
- **Actor**: Anonymous Guest (`auth.role() = 'anon'`, `auth.uid() IS NULL`).
- **Target 1**: `article-public/articles/binary-search.png` -> **ALLOWED** (Public article reader displays images).
- **Target 2**: `article-drafts/articles/...` -> **DENIED** (Private drafts are strictly inaccessible to guests).

---

## 5. Client Path & Upsert Support

In `src/services/postService.ts`:
- Uploads automatically scope the path: `articles/<authorId>/<timestamp>-<hash>.<ext>`.
- The storage policy includes a matching `SELECT` rule for `article-drafts`, fulfilling the Supabase Storage API prerequisite when using `{ upsert: true }` or checking object existence.
- Free-tier safety: No service-role keys are exposed on the client; all operations rely on authenticated JWTs evaluated by PostgreSQL RLS.
