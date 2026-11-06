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

- **Blogger HTML Articles:**
  - Blogger imports and user-provided HTML are parsed through an allowlist sanitizer before rendering.
  - Disallowed elements: `<script>`, `<iframe src="javascript:...">`, `<object>`, `<embed>`, `<form>`, `<button onclick="...">`.
  - Disallowed attributes: all inline `on*` event handlers (`onload`, `onerror`, `onmouseover`, etc.).
  - Allowed styling: safe inline CSS properties (color, background, font-size, margin, padding, border, text-align).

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
