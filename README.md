# Coding with Shankking94

> **Learn. Code. Practice. Grow.**  
> A professional, modern, full-stack coding knowledge-sharing and AI-powered educational platform.

Inspired by the original Blogger website [shankking94-code.blogspot.com](https://shankking94-code.blogspot.com/), this platform combines:
1. **LEARN:** Comprehensive programming tutorials (Java, Python, C++, DSA), technology articles, computer science theory notes, and project ideas.
2. **GENERATE:** Online Shankking AI Learning Agent producing MCQs, coding challenges, and Q&A from photos, text, and URLs.
3. **PRACTICE:** Dynamic MCQ Practice Arena with examination filters, personal timer, "My Saved Questions", "My Mistakes Notebook", and an embedded free online compiler.

---

## 🚀 100% Free-Tier Architecture

This application is strictly built on open-source tools and free service tiers:
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS
- **Styling:** Dynamic CSS Variables, Orange `#F97316` brand default, Dark & Light mode
- **Backend & Database:** Supabase Free Tier (PostgreSQL + RLS + Auth + Edge Functions)
- **AI Engine:** Google Gemini API Free Tier
- **Online Compiler:** OneCompiler Free Responsive Embed
- **Hosting:** Vercel Hobby Free Tier
- **Repository:** GitHub Free

---

## 📂 Implementation Roadmap (22 Modules)

- [x] **Module 1: Project Foundation** (React, Vite, TS, Tailwind, Layout, Responsive Home Skeleton)
- [x] **Module 2: Theme System** (Orange Default, 6 Color Presets, Dark/Light Mode, Custom UI Styles)
- [x] **Module 3: Authentication & Access Control** (Admin, Student, Guest permissions)
- [x] **Module 4: Blogger-Style HTML Editor** (CodeMirror 6, TipTap Compose, Live Preview, DOMPurify, Autosave)
- [x] **Module 5: Form-Based Editor, Article Templates & Custom Builder** (8 system templates, form editor, 16 block types builder, canvas image cropper & positioning, layout extractor, Supabase RLS)
- [x] **Module 6: Content Management & Publishing Workflow** (PostgreSQL schema, status state machine, IST scheduling, Blogger publishing panel, admin suite /admin/posts, moderation queue /admin/approvals, student submissions /dashboard/my-posts, public reader /learn/:slug, revisions & storage)
- [x] **Module 7: Dynamic Learning Hub & Category Management** (Two-level taxonomy, 8 domain categories & subcategories, RLS policies, Admin category manager /admin/categories, Public Learning Hub /learn, Category & Subcategory detail /learn/categories/:slug, live search /learn/search, tag curation /learn/tags/:tagSlug, reader breadcrumbs integration)
- [x] **Module 8: Online Compiler Integration** (OneCompiler free embed, Dedicated Compiler /compiler, 12+ languages, Reusable CodeBlockWithCompiler, Inline Compiler inside articles, Run Code toggle, Copy Code, Open in Compiler handoff)
- [x] **Module 9: Advanced Admin Moderation & Content Review** (Admin Moderation Suite /admin/moderation with 7-tab workflow, Article Review Hub /admin/moderation/:postId, Blogger CSS safe preview, 16-point Quality Checklist, zero-dependency LCS line-by-line Diff Engine, section-anchored review comments with internal notes, Student Submissions Dashboard /dashboard/submissions, Public Article Reporting modal /learn/:slug, in-app notifications bell, PostgreSQL RLS migration)
- [ ] **Module 10: Source Ingestion** (Photos, Text, Safe Web URL extraction)
- [ ] **Module 11: Shankking AI Learning Agent** (Gemini API Free Tier, dynamic models)
- [ ] **Module 12: AI Quality Checker** (Schema validation, correctness, duplicates)
- [ ] **Module 13: MCQ Practice Arena** (GATE/MCA/Placement filters, timers, scoring)
- [ ] **Module 14: Saved Questions** (Bookmarks, custom collections, tests)
- [ ] **Module 15: User Profile & Learning Dashboard** (Analytics, Mistakes Notebook, streaks)
- [ ] **Module 16: Q&A Practice** (Written answers, keyword analysis, AI evaluation)
- [ ] **Module 17: Project Ideas Library** (Categorized project templates & specs)
- [ ] **Module 18: Online Compiler Subsystem** (Dedicated page + embedded problem compiler)
- [ ] **Module 19: Search & SEO** (Full-text search, metadata, sitemaps)
- [ ] **Module 20: Blogger Migration Tool** (XML import from shankking94-code.blogspot.com)
- [ ] **Module 21: Comprehensive Admin Dashboard** (Centralized administration)
- [ ] **Module 22: Testing & Final Free Deployment** (Verification, audit, Vercel launch)

---

## 🛠️ Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

### 3. Run Development Server
```bash
npm run dev
```

### 4. Build for Production
```bash
npm run build
```

---

## 📄 Documentation

- [Project Architecture](./PROJECT_ARCHITECTURE.md)
- [Module Roadmap](./MODULE_ROADMAP.md)
- [Database Schema & RLS](./DATABASE_SCHEMA.md)
- [Developer Setup Guide](./SETUP_GUIDE.md)
- [Deployment Guide](./DEPLOYMENT_GUIDE.md)
- [API Configuration](./API_CONFIGURATION.md)
- [Security Notes](./SECURITY_NOTES.md)
