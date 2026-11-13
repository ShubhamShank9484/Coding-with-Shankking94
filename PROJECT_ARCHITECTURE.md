# Coding with Shankking94 – Full-Stack Project Architecture

> **Brand Name:** Coding with Shankking94  
> **Tagline:** Learn. Code. Practice. Grow.  
> **Default Brand Colour:** Orange (`#F97316`)  
> **License & Tier:** 100% Free-Tier & Open Source Architecture  

---

## 1. System Vision & Purpose

**Coding with Shankking94** is a modern, unified, full-stack educational and AI-powered learning platform designed to replace and elevate the existing Blogger website (`https://shankking94-code.blogspot.com/`). The platform serves three complementary core pillars:

1. **LEARN:** High-quality, syntax-highlighted coding knowledge, structured articles, theory notes, computer science fundamentals (OS, DBMS, CN, OOP), multi-language problem solutions (Java, Python, C++, C, JavaScript), DSA hierarchies, and curated project ideas.
2. **GENERATE:** Online AI-driven question generation via **Shankking AI Learning Agent** accepting photos, direct text, and public website URLs to produce conceptual MCQs, coding MCQs, code-output MCQs, time-complexity questions, and structured Q&A.
3. **PRACTICE:** Interactive MCQ practice arenas with examination filters (MCA, GATE, Placements), personal timer, score tracking, "My Saved Questions", "My Mistakes Notebook", revision mode, and an embedded free online compiler (OneCompiler embed).

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Client ["Client Layer (Browser / Mobile Responsive / PWA)"]
        UI["React 18 + Vite + TypeScript"]
        Router["React Router (Public, Student, Admin Routes)"]
        ThemeEngine["Theme System (Orange default, Dark/Light, Custom Styles)"]
        GuestStore["Browser LocalStorage (Guest History, Theme, Temporary Bookmarks)"]
    end

    subgraph CDN_Hosting ["Hosting & Edge Distribution"]
        Vercel["Vercel Hobby (Zero Cost Frontend CDN)"]
    end

    subgraph Backend_Services ["Backend as a Service (Supabase Free Tier)"]
        Auth["Supabase Auth (JWT, Role Claims: Admin, Student, Guest)"]
        Postgres[("Supabase PostgreSQL DB (RLS Protected)")]
        Storage["Supabase Storage (Public assets & Private Source Uploads)"]
        EdgeFunctions["Supabase Edge Functions (Deno / TypeScript)"]
    end

    subgraph External_Free_Services ["External Free-Tier Services"]
        GeminiFree["Google Gemini API (Free Tier - AI Question Generation & Vision)"]
        OneCompiler["OneCompiler Free Embed (Sandboxed Code Execution)"]
        BloggerImport["Blogger XML / Atom Feed Parser (Free Migration Tool)"]
    end

    UI --> Router
    Router --> ThemeEngine
    ThemeEngine --> GuestStore
    Client --> Vercel
    Client --> Auth
    Client --> Postgres
    Client --> Storage
    Client --> EdgeFunctions
    EdgeFunctions --> GeminiFree
    Client --> OneCompiler
    EdgeFunctions --> BloggerImport
```

---

## 3. Technology Stack Breakdown & Free-Tier Justification

| Layer | Selected Technology | Free-Tier Guarantee & Rules |
|---|---|---|
| **Frontend Framework** | React 18 + Vite + TypeScript | Open source, zero licensing cost, lightning-fast HMR and optimized builds. |
| **Styling & Design System** | Tailwind CSS + CSS Variables | Dynamic runtime CSS variables for customizable accent colors (default Orange `#F97316`), theme variations (headings, buttons, cards, borders), and zero runtime CSS overhead. |
| **Iconography** | Lucide React | Lightweight, tree-shakeable, open-source iconography. |
| **Code Editor** | CodeMirror 6 | Modern, accessible, modular web code editor with syntax highlighting for HTML, CSS, JavaScript, Java, Python, and C++. |
| **Routing** | React Router v6 | Client-side routing with route guards for Admin, Student, and Guest users. |
| **Database & Auth** | Supabase Free Plan | PostgreSQL database (500MB free quota), Row-Level Security (RLS), Supabase Auth (50,000 MAU free tier). |
| **Edge Compute** | Supabase Edge Functions | 500,000 invocations/month free tier for server-side AI orchestration, API key protection, SSRF-safe URL fetching, and HTML sanitization. |
| **AI Integration** | Google Gemini API (Free Tier) | Gemini Flash 1.5 / 2.0 / 3.x Flash free tier. Server-side key protection, quota tracking, fallback handling, strictly zero paid billing. |
| **Online Compiler** | OneCompiler Embed | Official free responsive iframe embed with language preselection (Java, Python, C, C++, JavaScript). No paid Judge0 or API compute required. |
| **Hosting & CI/CD** | GitHub + Vercel Hobby | Automated Git pushes to Vercel Hobby tier (100GB bandwidth, free personal use). |

---

## 4. Key Subsystem Architectures

### 4.1 Theme & Appearance Engine
- **Primary Color:** `#F97316` (Vibrant Orange).
- **Secondary Palette:** Yellow (`#EAB308`), Pink (`#EC4899`), Red (`#EF4444`), Blue (`#3B82F6`), Green (`#10B981`), Purple (`#8B5CF6`).
- **Dark/Light Mode:** Controlled via class `.dark` on `document.documentElement` with CSS variables for semantic tokens (`--bg-primary`, `--bg-surface`, `--text-primary`, `--text-muted`, `--border-color`, `--accent-primary`).
- **Customization Controls:** Accent color, heading typography style, button shape/hover style, card border/shadow style, and code block styling. Preferences are stored in `localStorage` for guests and synced to `profiles.theme_preferences` for logged-in users.

### 4.2 Content Management & Dual-Editor Subsystem (Module 4 Implemented)
- **Blogger-Style Content Editor (`/editor/html`):**
  - **HTML View (CodeMirror 6):** Full HTML & CSS syntax highlighting, line numbers, automatic bracket matching, auto-closing tags, search & replace, folding, copy source code, select all, undo/redo, responsive layout, dark/light theme integration.
  - **Compose View (TipTap):** Visual rich-text authoring with Blogger formatting toolbar: Headings 1-3 & Paragraph, Bold, Italic, Underline, Strikethrough, Text alignment (left/center/right/justify), Bulleted/Numbered lists, Blockquote, Divider, Hyperlinks, Image by URL, Tables (insert, add/delete rows/cols), Inline Code & Code Blocks, Undo/Redo.
  - **Bidirectional Synchronization:** Single source of truth in HTML. When switching to Compose, unsupported tags/scripts are detected and flagged with a non-blocking warning. If Compose is not modified, original HTML source is preserved byte-for-byte without unwanted reformatting.
  - **Live Preview System:** Isolated sandboxed iframe (`sandbox="allow-same-origin"`, strictly no `allow-scripts` so JavaScript cannot execute), DOMPurify sanitization, and responsive device simulator frames (Desktop 100%, Tablet 768px, Mobile 375px). Supports side-by-side split view and fullscreen modal.
  - **HTML Import & Export:** Upload `.html`/`.htm` files (with 5MB validation), paste raw HTML, and export/download self-contained styled HTML documents.
  - **LocalStorage Autosave:** Scoped per user ID (`shankking94_editor_draft_${userId}`), debounced automatic save, status indicator (Saving, Saved with timestamp, Unsaved), and draft restoration.
  - **Access Control:** Restricted via `ProtectedRoute` to authenticated Admins and Students; unauthenticated Guests are redirected to `/login`.
- **Form-Based Structured Editor & Article Templates (Module 5 Completed):**
  - **Ready-Made Template Library (`/editor/templates`):** 8 pre-built system templates (Coding Solution, Technology Article, Theory & Study Notes, Project Idea, Step-by-Step Tutorial, Image & Text Article, Simple Blog Post, Q&A and Interview) with category filtering, search, and full structure preview modal.
  - **Form-Based Article Editor (`/editor/form`):** Dynamic form generator based on template blocks, live side-by-side sandboxed preview, section addition/removal, HTML5 canvas image editor (crop aspects 1:1, 4:3, 16:9, free; rotation; small/medium/large/full/custom sizing; left/right text-wrapping and center positioning), debounced autosave (`shankking94_form_draft_${userId}`), and seamless handoff to Module 4 Compose or HTML view.
  - **Visual Custom Template Builder (`/editor/templates/create`):** Palette of 16 modular block types, drag/reordering, duplication, deletion, property configuration, and saving to `public.article_templates` or offline local storage.
  - **Save Current Layout as Template:** Layout extractor in both Form and HTML editors that strips private text content and saves clean structural schemas into the template library.
  - **Supabase Integration & RLS:** Dedicated `public.article_templates` table with public global access, private user isolation, and admin global publishing controls.
- **Content Management & Publishing Workflow (Module 6 Completed):**
  - **Unified Permanent Database Storage (`public.posts`):** Unified schema bridging Module 4 (HTML/Compose Editor) and Module 5 (Form Editor) with full offline fallback and seed foundation posts.
  - **Complete Status Lifecycle:** `draft`, `private`, `pending_approval`, `rejected`, `scheduled`, `published`, `trashed` with server-side trigger verification (`enforce_post_security`).
  - **Blogger-Style Publishing Settings Panel (`PublishingSettingsPanel`):** Collapsible 8-section slide-over sidebar in both editors providing status controls, IST timing, custom slugs, tags, taxonomies, featured cover image uploads, SEO descriptions, and revision rollback.
  - **Asia/Kolkata (IST = UTC+5:30) Scheduling:** Timezone-aware date pickers converting IST to UTC ISO timestamps for database persistence, with zero-cost automation via `publish_due_posts()` function, optional `pg_cron`, and client-side check triggers.
  - **Admin Content Suite (`/admin/posts`):** Comprehensive table with status tabs, search, category filtering, sorting, bulk actions, and direct editor routing based on `editor_type`.
  - **Moderation Queue (`/admin/approvals`):** Dedicated moderation queue for student submissions with full rendered/source article review modal, immediate approval, scheduled approval, and rejection with mandatory feedback notes.
  - **Student Author Studio (`/dashboard/my-posts`):** Student-facing submission center with real-time status tracking, rejection feedback displays, and 1-click "Edit & Resubmit" workflow.
  - **Public Article Reader (`/learn/:slug` & `/learn/:category/:slug`):** High-fidelity article reader preserving custom CSS style blocks (`<style>`), `.highlight` classes, syntax-highlighted code blocks, tables, responsive images, and view count tracking.
  - **Revision History (`public.post_revisions`):** Automated snapshot generation on every title/content edit with full revision inspection and rollback.
  - **Activity Audit Trail (`public.article_activity_logs`):** Immutable log of all article transitions.
  - **Supabase Storage Subsystem:** Dedicated `article-public` and `article-drafts` buckets with 5MB validation, image MIME whitelist, and local Data-URL fallback.

### 4.5 Dynamic Learning Hub & Category Management Subsystem (Module 7 Completed)
- **Hierarchical Taxonomy Model (`public.categories`):**
  - Two-level taxonomy supporting root programming domains and nested curriculum subcategories through self-referential `parent_id`.
  - Configurable attributes: unique slugs, names, descriptions, dynamic Lucide icons (`Binary`, `Coffee`, `Cpu`, `Globe`, `Database`, `Server`, `Network`, `Sparkles`), color hex accents, and display order indices.
  - Foreign key integration with `public.posts.category_id` and `public.posts.subcategory_id` with `ON DELETE SET NULL` safety.
- **Admin Category Management (`/admin/categories`):**
  - Interactive hierarchical tree view with parent expansion and nested subcategory listing.
  - Dynamic sort ordering with instant up/down reordering.
  - Interactive modal dialog for creating/editing categories and subcategories with live real-time card preview and icon picker.
  - Deletion impact analyzer: calculates linked published articles and child dependencies before prompting confirmation.
- **Public Learning Discovery Suite:**
  - **Learning Hub Home (`/learn`):** Hero search bar with instant query redirect, featured domain cards, latest published articles, popular & trending posts ranked by actual views, explore by domain grid, and recently updated curriculum feed.
  - **Category Detail Page (`/learn/categories/:categorySlug`):** Dedicated domain curriculum hub with subcategory tabs, search within category, tag filtering pills, sorting, and grid/list view toggle.
  - **Subcategory Detail Page (`/learn/categories/:categorySlug/:subcategorySlug`):** Deep nested topic page with hierarchical breadcrumbs and curated article listing.
  - **Dedicated Search Page (`/learn/search`):** Real-time debounced search (300ms) across titles, excerpts, HTML content, and tags, with category filtering.
  - **Tag Discovery Page (`/learn/tags/:tagSlug`):** Tag-based curation hub with related tags cloud.
  - **Reader Integration:** Navigational breadcrumb trail in `PublicArticlePage` connecting directly to category and subcategory hubs.
- **Resilient Hybrid Architecture (100% Free Tier):**
  - Automatic Supabase PostgREST synchronization with 2500ms timeout protection.
  - Zero-latency local fallback cache loaded from curated seeds when offline or during test harness executions.

### 4.6 Online Compiler Subsystem (Module 8 Completed)
- **OneCompiler Free Embed Architecture:**
  - Zero-cost sandboxed execution using official OneCompiler iframe embed (`https://onecompiler.com/embed/<language>`).
  - No paid APIs, no API tokens in frontend, no self-hosted compiler backend.
  - Centrally defined language mapping (`src/config/compilerLanguages.ts`) supporting 12 featured languages (Java, Python, C, C++, JavaScript, TypeScript, C#, PHP, Go, Rust, SQL, HTML/CSS) and 150+ searchable environments.
  - Query parameters for `theme=dark|light`, `listenToEvents=true`, `codeChangeEvent=true`, and customized UI controls while keeping Run, STDIN, and Result fully accessible.
- **Dedicated Online Compiler Workspace (`/compiler`):**
  - Full-featured coding environment with language selector, reset to starter template, code copy, workspace clearing, fullscreen toggle, and help modal.
  - Safe sessionStorage handoff consuming code snippets transferred from articles without modifying original posts.
  - LocalStorage temporary workspace persistence scoped to user ID / guest.
- **Inline Compiler & Reusable CodeBlock Component:**
  - `CodeBlockWithCompiler` provides language badge, file name, copy code (preserves indentation, omits line numbers), and expandable inline OneCompiler drawer.
  - `ArticleContentWithCompiler` enhances `<pre><code class="language-...">` blocks in published articles while preserving 100% of custom Blogger CSS styles (`.highlight`, `<style>`).
  - Prepared for future Module 13 MCQ integration with `questionContext` and `isExecutable` props.
- **Security & postMessage Protocol:**
  - Strict outbound targetOrigin `'https://onecompiler.com'` (wildcards forbidden).
  - Strict inbound event validation checking `event.origin === 'https://onecompiler.com'` and `event.source === iframe.contentWindow`.

### 4.7 Advanced Admin Moderation & Content Review Subsystem (Module 9 Completed)
- **Admin Moderation Command Center (`/admin/moderation`):**
  - Centralized 7-tab workflow lifecycle: Pending Review, In Review, Changes Requested, Approved, Rejected, Reported Articles, and Review History.
  - Live KPI summary metrics computing submission counts, queue bottlenecks, approval rates, and pending community flags.
  - Granular filtering across category taxonomy, search query by title/slug/author, and ascending/descending timestamp sorting.
- **Dedicated Article Review & Inspection Hub (`/admin/moderation/:postId`):**
  - High-fidelity safe Blogger preview rendering `<style>` blocks and custom CSS classes (`.highlight`, `.highlight-green`, etc.) with zero style bleed.
  - Post metadata inspector displaying author profile, word count, reading time, category breadcrumbs, and publication targets.
  - Revision diff engine toggle displaying side-by-side or inline line changes.
  - Four definitive editorial decision pathways:
    1. *Approve*: Admin selects immediate live publication (`status: 'published'`, `review_status: 'approved'`) or keeps as approved unpublished article (`review_status: 'approved'`, keeping post status non-public).
    2. *Request Changes*: Mandatory actionable feedback recorded, article unlocks for student editing (`status: 'changes_requested'`, `review_status: 'changes_requested'`), activity logged.
    3. *Reject*: Documented rejection rationale, post marked `status: 'rejected'` and `review_status: 'rejected'`, historical revisions preserved.
    4. *Return to Review*: Reverts article to `review_status: 'in_review'` for further moderation inquiry.
- **Zero-Dependency Revision Diff Engine (`src/utils/diffUtils.ts`):**
  - Pure TypeScript Longest Common Subsequence (LCS) line-by-line diff algorithm operating with zero external paid APIs or large bundles.
  - Unified inline view and Split side-by-side view with addition/deletion token counts.
  - Preserves exact code indentation, whitespace, and formatting for Java, Python, C++, and HTML.
  - Non-destructive revision restore action empowering admins to roll back to any historical snapshot.
- **16-Point Editorial Quality Checklist (`src/components/moderation/ReviewChecklistCard.tsx`):**
  - Standardized quality assessment across 4 categories:
    1. *Article Structure* (Clear title, descriptive excerpt, introduction, progressive depth, logical conclusion).
    2. *Code Quality* (Syntax highlighted, complete runnable examples, variable naming, complexity analysis).
    3. *Media & Layout* (Quality screenshots, alt text, responsive code blocks, clean formatting).
    4. *Content Safety* (Originality, no harmful content, working external links, correct categorization).
  - Real-time progress bar calculation and completion percentage indicator.
- **Section-Anchored Threaded Comments (`src/components/moderation/ReviewCommentsThread.tsx`):**
  - Anchors discussion items to article sections (General, Intro, Code, Complexity, Conclusion).
  - Admin-only internal note toggle (`is_admin_private`) securely hiding confidential moderation discussions from students via PostgreSQL RLS.
  - Student reply capability enabling collaborative feedback resolution.
- **Student Submissions Dashboard (`/dashboard/submissions` & `/dashboard/submissions/:postId`):**
  - Student portal tracking personal submissions and review states (`pending_approval`, `changes_requested`, `approved` via `review_status`, `rejected`, `published`).
  - Highlights reviewer feedback, requested changes, and comment threads.
  - Direct deep-links to Form or HTML editors to perform requested corrections, and one-click resubmission modal.
- **Public Community Article Reporting (`/learn/:slug`):**
  - Standardized "Report" action button on all public educational articles.
  - Modal offering 7 violation categories (incorrect info, broken code, broken links, spam, copyright, inappropriate, other).
  - Guest authentication guard prompting sign-in, with duplicate report prevention per user/post.
  - Admin report queue supporting investigation, resolution, and dismissal workflows.
- **In-App Notifications Bell:**
  - Real-time bell notification widget in the navigation header with unread badge counter.
  - Direct navigation links to relevant submission review pages or articles upon interaction.

### 4.8 Shankking AI Learning Agent Orchestration (Module 10)
- **Public AI Lab (`/ai-lab`):**
  - Public conversational AI Learning Assistant for Java, Python, C, C++, JavaScript, SQL, DSA, and CS concepts.
  - Interactive modes: Ask Question, Explain Concept (with analogies), Explain Code (line-by-line), Debug Code (find bugs and suggest fixes), and Theory Notes (exam revision points).
- **Multimodal MCQ Generator:**
  - Input Channels:
    1. Direct Text / Topic Input: Syllabus topics, algorithm names, or pasted study material.
    2. Photo / Document Upload (JPG, PNG, WEBP, <5MB) -> Processed via server-side vision AI model.
  - Output Validation: Strict JSON schema enforcement ensuring exactly 4 answer options (A, B, C, D), single verified correct answer, detailed pedagogical explanation, and difficulty rating. Malformed responses are caught and rejected server-side.
- **Interactive Quiz Player & Management:**
  - Option-by-option answer selection with instant evaluation or final test report.
  - Inline question editor allowing users/admins to modify questions before saving.
  - Student library saving (`mcq_sets` and `mcq_questions`).
  - Admin moderation and community publishing toggle.
- **Provider-Agnostic Edge Function (`supabase/functions/ai-engine`):**
  - Multi-provider architecture with adapters for Google Gemini 1.5 Flash (Free Tier recommended), OpenAI (GPT-4o-mini), and Anthropic Claude (Claude 3.5 Haiku).
  - Secure Deno environment secrets (`GEMINI_API_KEY`, etc.) preventing any API key exposure in frontend code.
  - Server-side rate limiting and informative error messaging when no provider is configured.
  - Deterministic educational simulation mode for zero-cost automated testing.

### 4.4 90/10 Question Repetition Engine
- Algorithm guarantees a 90% new / 10% repeat balance in test sessions.
- Pulls repeats from the user's previously attempted questions (registered user database history or guest localStorage history).
- Built-in Levenshtein / Jaccard token text similarity prevents near-duplicate questions from appearing in the same session.

### 4.5 Security Architecture
- Zero API secrets in frontend code.
- Supabase Row Level Security (RLS) restricts read access of drafts, private notes, and source uploads strictly to the author and verified admins.
- HTML sanitization using an allowlist of tags and styles, stripping `<script>`, `onerror`, `onload`, and external `javascript:` protocol URLs.
- Admin role verified through Supabase Auth user metadata and `profiles.role = 'admin'` database check, preventing client-side role forgery.
