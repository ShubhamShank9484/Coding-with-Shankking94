# 100% Free Deployment Guide

> **Platforms:** Vercel Hobby (Frontend) + Supabase Free (Backend) + GitHub Free (Source Control)  
> **Mandatory Rule:** Strictly Zero Paid Add-ons, Zero Auto-Billing.

---

## 1. Hosting Architecture

```mermaid
flowchart LR
    GitHub["GitHub Repository (Free)"] -->|Git Push| Vercel["Vercel Hobby (Free Tier)"]
    Vercel -->|Serves Web Assets| User["User Browser / Mobile"]
    User -->|API & Realtime| Supabase["Supabase Free Plan (Postgres + Auth)"]
    Supabase -->|Server-Side Request| GeminiAPI["Gemini API Free Tier"]
```

---

## 2. Step-by-Step Free Deployment

### Step A: Push Code to GitHub
1. Initialize git and commit:
   ```bash
   git init
   git add .
   git commit -m "feat: Module 1 Project Foundation"
   ```
2. Create a free repository on GitHub (`coding-with-shankking94`).
3. Link and push to `main` branch.

### Step B: Create Free Supabase Project
1. Log in to [Supabase](https://supabase.com) using your free GitHub account.
2. Click **New Project** under the Free Plan tier (select nearest free region).
3. Copy **Project URL** and **anon public key** from `Settings > API`.
4. Run the schema migrations from `DATABASE_SCHEMA.md` inside Supabase SQL Editor.

### Step C: Deploy to Vercel Hobby
1. Log in to [Vercel](https://vercel.com) using your GitHub account.
2. Click **Add New... > Project** and import the `coding-with-shankking94` repository.
3. Framework Preset: **Vite**.
4. Set Environment Variables:
   - `VITE_SUPABASE_URL`: `https://your-project.supabase.co`
   - `VITE_SUPABASE_ANON_KEY`: `your-anon-key`
5. Click **Deploy**. Vercel will build and assign a free URL (e.g. `coding-with-shankking94.vercel.app`).

### Step D: Zero-Cost Verification
- Ensure billing alerts are off or strictly at \$0 limit.
- No custom domain purchase is required (uses official `*.vercel.app` free subdomain).
- When free quotas (Gemini rate limits or Supabase transfer) are reached, the platform displays clean informative notices without triggering paid tiers.
