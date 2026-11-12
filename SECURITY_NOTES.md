# Security Notes & Hardening Specifications

> **Project:** Coding with Shankking94  
> **Security Mandate:** Zero trust for client-side claims. Enforce protections at the protocol, database, and sanitizer levels.

---

## 1. Row Level Security (RLS)

- **Principle of Least Privilege:**
  - Anonymous visitors (guests) and registered students can only read published posts (`status = 'published'`).
  - Drafts (`status = 'draft'`), private items (`status = 'private'`), and pending submissions (`status = 'pending_approval'`) are invisible in public queries.
  - Row-Level Security checks are executed on PostgreSQL directly; frontend hiding is only cosmetic.
- **Admin Role Defense:**
  - Administrative claims are checked against `profiles.role = 'admin'` with server-side auth verification.
  - Users cannot update their own `role` field; database trigger blocks any non-superuser role escalations.

---

## 2. HTML Sanitization & XSS Defense

- **Blogger HTML Articles (Module 4):**
  - All user-supplied and imported HTML is parsed through `DOMPurify` before rendering or exporting.
  - **Allowed tags:** `h1`-`h6`, `p`, `span`, `div`, `strong`, `b`, `em`, `i`, `u`, `s`, `strike`, `del`, `code`, `pre`, `blockquote`, `ul`, `ol`, `li`, `a`, `img`, `table`, `thead`, `tbody`, `tr`, `th`, `td`, `hr`, `br`, `figure`, `figcaption`, `sub`, `sup`, `mark`, `kbd`, `details`, `summary`.
  - **Forbidden tags:** `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<input>`, `<button>`, `<textarea>`, `<select>`, `<link>`, `<meta>`, `<base>`, `<applet>`.
  - **Forbidden attributes:** all inline `on*` event handlers (`onload`, `onerror`, `onclick`, `onmouseover`, etc.) and `javascript:` URIs.
  - **Allowed URI protocols:** `https:`, `http:`, `mailto:`, `tel:`, and safe `data:image/` URLs.
  - **Isolated Sandboxed Iframe Preview:**
    - Preview renders inside `<iframe sandbox="allow-same-origin">`.
    - Critically, `allow-scripts` is omitted so scripts can NEVER execute under any circumstances.
  - **Import & File Upload Safety:**
    - Validates file extensions (`.html`, `.htm`) and enforces a strict 5 MB file size limit.
    - Sanitizes on import and safe export.

---

## 3. Server-Side URL Fetching & SSRF Defense

- For the AI Question Generator "Website URL Input" option:
  - Validates URLs against private IP ranges:
    - `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `localhost`, `0.0.0.0`.
  - Only HTTP and HTTPS protocols are accepted.
  - Strict redirect depth limit (max 2 redirects).
  - Maximum body size limit (2 MB) to prevent denial-of-service memory exhaustion.
  - Request timeout capped at 6 seconds.

---

## 4. API Key Confidentiality

- **Frontend Variables (`.env`):**
  - Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are exposed to the client.
- **Backend Secrets:**
  - Gemini API keys and Supabase `SERVICE_ROLE` keys are stored only as secure server environment secrets in Supabase Edge Functions.
  - Never committed to Git repository or logged in client console.

---

## 7. Article Templates & Form Editor Security (Module 5)

- **Template Visibility Isolation:**
  - Students can only create and manage `private` custom templates scoped to their own `owner_id`.
  - Only authenticated administrators with verified `role = 'admin'` in `public.profiles` can publish or update `global` templates visible to all students.
  - RLS policies enforce this boundary at the database layer (`WITH CHECK (auth.uid() = owner_id AND visibility = 'private')`).
- **Client-Side Image Processing Security:**
  - Image cropping, rotation, and sizing are executed entirely client-side using native HTML5 Canvas (`document.createElement('canvas')`).
  - No untrusted binaries or server-side image processing libraries are executed.
  - Object URLs are revoked immediately after use to prevent memory leaks and unauthorized reuse.
- **Markup & Layout Extraction Security:**
  - Extracting templates from existing HTML articles (`extractLayoutAsTemplate`) parses the DOM in a sandboxed parser, strips all user text, and retains only structural block definitions.
  - Scripts, inline event handlers, and data bindings are omitted from generated template schemas.

---

## 8. Content Management & Publishing Security (Module 6)

- **Post Security Definer Trigger (`public.enforce_post_security()`):**
  - Evaluates every insert and update on `public.posts` with `SECURITY DEFINER` privileges.
  - Non-admin callers attempting to set `status` to `published` or `scheduled` trigger an immediate PostgreSQL exception (`RAISE EXCEPTION 'Permission Denied'`).
  - Non-admins cannot alter audit columns (`approved_by`, `approved_at`).
  - Non-admins cannot reassign or forge `author_id` (always forced to `auth.uid()`).
  - Transitions to `pending_approval` automatically clear past `rejection_reason`.
- **Admin Moderation & Rejection Integrity:**
  - When an admin rejects an article, a descriptive `rejection_reason` is strictly required (`rejection_reason IS NOT NULL AND TRIM(rejection_reason) != ''`).
- **Row Level Security (RLS) on `public.posts`:**
  - Guests and anon callers are granted `SELECT` access exclusively to posts where `status = 'published' AND deleted_at IS NULL AND (published_at IS NULL OR published_at <= NOW())`.
  - Student authors can only view, update, or soft-delete their own posts (`author_id = auth.uid()`).
  - Admins hold full management privileges guarded by `public.is_admin()`.
- **Revision History & Activity Log Security:**
  - `public.post_revisions` and `public.article_activity_logs` are protected by RLS; authors can only inspect logs relating to their own submissions.
- **Supabase Storage Bucket Security:**
  - Max file upload size of 5MB enforced at both client and bucket levels.
  - Strict MIME whitelist: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/svg+xml`.
  - `article-drafts` bucket is private; only author and admin have read/write access.
  - `article-public` bucket is public-read, with uploads restricted to authenticated users.

---

## 9. Dynamic Learning Hub & Category Management Security (Module 7)

- **Taxonomy Access Separation:**
  - `public.categories` is publicly readable by all roles (`anon`, `authenticated`), enabling visitors and search engines to explore educational domains.
  - All write operations (`INSERT`, `UPDATE`, `DELETE`) are strictly locked to users with `role = 'admin'` verified against `public.profiles`.
  - Student accounts attempting category mutations via direct PostgREST calls are rejected by PostgreSQL RLS.
- **Relational Integrity & Safe Deletions:**
  - `public.posts.category_id` and `public.posts.subcategory_id` are configured with `ON DELETE SET NULL`. Deleting a category never deletes or corrupts linked articles.
  - Category tree deletion cascades (`ON DELETE CASCADE`) cleanly from parent domain to child subcategories.
  - Admin UI enforces pre-deletion impact analysis, calculating linked article counts and child dependencies before deletion confirmation.
- **Strict Content Visibility in Discovery Routes:**
  - Learning Hub (`/learn`), Category Pages (`/learn/categories/:slug`), Search (`/learn/search`), and Tag Hubs (`/learn/tags/:slug`) strictly filter posts using `status = 'published' AND deleted_at IS NULL AND published_at <= NOW()`.
  - Under no circumstances are drafts, private notes, rejected articles, or future-scheduled posts leaked to guest visitors.

---

## 10. Sandboxed Compiler Execution & postMessage Origin Security (Module 8)

- **Isolated Third-Party Execution Sandbox:**
  - User and article code execution is completely offloaded to OneCompiler's external infrastructure via an embedded iframe.
  - No untrusted or arbitrary user code is ever evaluated or executed inside the parent browser window or application backend.
  - Strict minimum iframe sandbox permissions: `sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"`. No camera, microphone, or geolocation permissions are granted.
- **Strict postMessage Origin Validation:**
  - Outbound commands (`populateCode`, `triggerRun`) explicitly specify target origin `'https://onecompiler.com'`. Wildcard targets (`'*'`) are strictly prohibited to prevent cross-frame payload leaks.
  - Inbound messages to the parent window are accepted only if `event.origin === 'https://onecompiler.com'` AND `event.source === activeIframe.contentWindow`. All other cross-origin messages are ignored.
- **Safe Internal Code Handoff & Privacy:**
  - Code transferred from articles via "Open in Compiler" is passed through temporary `sessionStorage` with strict payload size validation (capped at 250 KB) and language normalization.
  - The handoff payload is immediately deleted upon consumption in `/compiler`, preventing code leakage to subsequent users on shared devices.
  - Local workspace persistence is strictly scoped per authenticated user ID or an isolated guest key (`shankking94_compiler_ws_guest`).

---

## 11. Content Moderation, Reviewer Privacy & Reporting Defense (Module 9)

- **Internal Admin Comment Confidentiality (`is_admin_private`):**
  - Admins can record private editorial observations, plagiarism suspicions, or internal policy notes by flagging comments with `is_admin_private = true`.
  - Database-level RLS policy on `public.post_review_comments` strictly restricts rows with `is_admin_private = true` to `role = 'admin'`.
  - Even if a student inspects network responses or executes raw Supabase queries, private admin notes are never returned by PostgreSQL.
- **Author Isolation & Review Status Integrity:**
  - Authors can only view review sessions and public review comments associated with their own posts (`posts.author_id = auth.uid()`).
  - Authors cannot forge approval or bypass moderation; the `review_status` on `public.posts` and `decision` on `public.post_reviews` are protected by check constraints and admin-only update policies.
  - When an admin executes "Request Changes", the post status transitions to `'changes_requested'`, safely unlocking the article for author edits without granting unauthorized publishing rights.
- **Abuse & Spam Prevention on Public Article Reports:**
  - Article reporting requires authentication (verified student or admin profile) to prevent automated anonymous reporting flooding.
  - Duplicate report protection: `reportArticle()` checks for existing pending reports from the same user for the same post before accepting a new submission.
  - Public report queue (`/admin/moderation?tab=reported`) is strictly isolated behind `AdminRoute` and Supabase RLS admin policies.
- **Safe HTML Preview in Moderation Hub:**
  - The Article Review page renders student-submitted HTML through the isolated `DOMPurify` sanitizer, preserving Blogger highlight classes (`.highlight`, `.highlight-green`, etc.) while stripping all `<script>`, `<iframe>`, and malicious event attributes.



