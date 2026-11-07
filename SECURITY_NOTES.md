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
