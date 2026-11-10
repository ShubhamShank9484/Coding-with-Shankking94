# Database Schema & Row-Level Security (RLS) Specification

> **Database:** Supabase PostgreSQL (Free Tier)  
> **Security Strategy:** Strict Row Level Security on all tables, zero client-side bypass.

---

## 1. Schema Overview

```mermaid
erDiagram
    PROFILES ||--o{ POSTS : authors
    PROFILES ||--o{ SUBMISSIONS : submits
    PROFILES ||--o{ QUIZ_ATTEMPTS : takes
    PROFILES ||--o{ SAVED_QUESTIONS : bookmarks
    PROFILES ||--o{ USER_PROGRESS : tracks

    CATEGORIES ||--o{ SUBCATEGORIES : contains
    CATEGORIES ||--o{ POSTS : classifies
    SUBCATEGORIES ||--o{ POSTS : refines

    POSTS ||--o{ CODING_SOLUTIONS : provides
    POSTS ||--o{ POST_REVISIONS : audits

    QUESTIONS ||--o{ QUESTION_OPTIONS : has
    QUESTIONS ||--o{ SAVED_QUESTIONS : bookmarked_in
    QUIZ_ATTEMPTS ||--o{ QUIZ_RESPONSES : records
```

---

## 2. Table Definitions

### 2.1 `profiles`
Stores extended user profile information linked to Supabase `auth.users`.
```sql
CREATE TYPE user_role AS ENUM ('admin', 'student');

CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT,
    avatar_url TEXT,
    role user_role NOT NULL DEFAULT 'student',
    theme_preferences JSONB DEFAULT '{
        "accentColor": "orange",
        "headingStyle": "default",
        "buttonStyle": "default",
        "cardStyle": "default",
        "codeBlockStyle": "default",
        "isDarkMode": false
    }'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 2.2 `categories` (Module 7 Taxonomy Engine)
Self-referential two-level taxonomy managed by admin (root categories have `parent_id IS NULL`; subcategories reference parent via `parent_id`).
```sql
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    parent_id UUID REFERENCES public.categories(id) ON DELETE CASCADE,
    icon TEXT DEFAULT 'Folder',
    color TEXT DEFAULT '#f97316',
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- RLS: Public read, Admin write
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public categories are viewable by everyone" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Admins can insert categories" ON public.categories FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));
CREATE POLICY "Admins can update categories" ON public.categories FOR UPDATE TO authenticated
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
    WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));
CREATE POLICY "Admins can delete categories" ON public.categories FOR DELETE TO authenticated
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));
```

### 2.3 `posts`, `post_revisions` & `article_activity_logs` (Module 6)
All articles, problem solutions, study notes, revision snapshots, and audit trail.

```sql
-- 1. Main Posts Table
CREATE TABLE public.posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    slug TEXT NOT NULL,
    content_html TEXT NOT NULL DEFAULT '',
    excerpt TEXT,
    category TEXT NOT NULL DEFAULT 'General',
    subcategory TEXT,
    tags TEXT[] DEFAULT '{}'::TEXT[],
    featured_image_url TEXT,
    featured_image_alt TEXT,
    featured_image_caption TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'private', 'pending_approval', 'rejected', 'scheduled', 'published', 'trashed')),
    editor_type TEXT NOT NULL DEFAULT 'html' CHECK (editor_type IN ('html', 'form')),
    form_data JSONB,
    seo_title TEXT,
    seo_description TEXT,
    seo_canonical_url TEXT,
    og_image_url TEXT,
    published_at TIMESTAMPTZ,
    scheduled_at TIMESTAMPTZ,
    rejection_reason TEXT,
    approved_by UUID REFERENCES auth.users(id),
    approved_at TIMESTAMPTZ,
    view_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_posts_unique_slug_active ON public.posts(slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_posts_status ON public.posts(status);
CREATE INDEX idx_posts_category ON public.posts(category);
CREATE INDEX idx_posts_published_at ON public.posts(published_at);
CREATE INDEX idx_posts_scheduled_at ON public.posts(scheduled_at);

-- 2. Post Revision Snapshots Table
CREATE TABLE public.post_revisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    revision_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    content_html TEXT NOT NULL,
    summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX idx_post_revisions_lookup ON public.post_revisions(post_id, revision_number DESC);

-- 3. Article Activity & Audit Logs Table
CREATE TABLE public.article_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
CREATE INDEX idx_article_activity_logs_post ON public.article_activity_logs(post_id, created_at DESC);
```

### 2.4 `questions` & `question_options`
Question repository supporting MCQs, Q&A, and AI-generated practice items.
```sql
CREATE TYPE question_type AS ENUM (
    'conceptual_mcq', 'coding_mcq', 'code_output_mcq', 
    'find_error_mcq', 'time_complexity_mcq', 'programming_logic_mcq',
    'short_answer', 'long_answer', 'important_notes'
);

CREATE TABLE questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    type question_type NOT NULL,
    subject TEXT NOT NULL,
    topic TEXT NOT NULL,
    difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
    exam_tag TEXT, -- 'GATE', 'MCA', 'Placements', etc.
    question_text TEXT NOT NULL,
    code_snippet TEXT,
    explanation TEXT NOT NULL,
    expected_answer TEXT, -- For Q&A
    key_points TEXT[],
    is_ai_generated BOOLEAN DEFAULT FALSE,
    ai_provider TEXT,
    ai_model TEXT,
    is_verified BOOLEAN DEFAULT FALSE,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE question_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    option_label CHAR(1) NOT NULL, -- 'A', 'B', 'C', 'D'
    option_text TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE
);
```

### 2.5 `saved_questions` & `saved_collections`
User bookmarks and custom practice tests.
```sql
CREATE TABLE saved_collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE saved_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    collection_id UUID REFERENCES saved_collections(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, question_id)
);
```

### 2.6 `quiz_attempts` & `quiz_responses`
Tracks user practice history, scores, and mistakes.
```sql
CREATE TABLE quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE, -- NULL for guests
    guest_session_id TEXT, -- Fingerprint for guest attempts
    subject TEXT NOT NULL,
    topic TEXT,
    difficulty TEXT,
    total_questions INT NOT NULL,
    correct_count INT NOT NULL DEFAULT 0,
    incorrect_count INT NOT NULL DEFAULT 0,
    score_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    time_taken_seconds INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE quiz_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    selected_option_id UUID,
    user_written_answer TEXT,
    is_correct BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 2.7 `ai_generation_logs`
Tracks AI usage to prevent quota abuse without paying for third-party rate limiters.
```sql
CREATE TABLE ai_generation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    client_ip_hash TEXT NOT NULL,
    source_type TEXT NOT NULL, -- 'photo', 'text', 'url'
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    tokens_estimated INT DEFAULT 0,
    status TEXT NOT NULL, -- 'success', 'rate_limited', 'failed'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 3. Row-Level Security (RLS) Policies

```sql
-- Enable RLS on all sensitive tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_generation_logs ENABLE ROW LEVEL SECURITY;

-- 1. Profiles: Anyone can read basic public profile info, only owner or admin can update
CREATE POLICY "Public profiles are readable" ON profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- 2. Posts: Published posts are readable by anyone (guests & users)
CREATE POLICY "Public can view published posts" ON posts
    FOR SELECT USING (status = 'published');

-- Author can view own drafts, private, pending, rejected posts
CREATE POLICY "Authors can view own posts" ON posts
    FOR SELECT USING (auth.uid() = author_id);

-- Admins can view ALL posts
CREATE POLICY "Admins can view all posts" ON posts
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
    );

-- Authors can insert their own posts
CREATE POLICY "Authors can create posts" ON posts
    FOR INSERT WITH CHECK (auth.uid() = author_id);

-- Authors can update their own non-published or draft posts
CREATE POLICY "Authors can update own drafts" ON posts
    FOR UPDATE USING (
        auth.uid() = author_id AND status IN ('draft', 'private', 'rejected')
    );

-- Admins can update any post (approve/reject/edit)
CREATE POLICY "Admins can manage any post" ON posts
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
    );

-- 3. Saved Questions: Private to each user
CREATE POLICY "Users can manage own saved questions" ON saved_questions
    FOR ALL USING (auth.uid() = user_id);

-- 4. Quiz History: Private to each user
CREATE POLICY "Users can manage own quiz attempts" ON quiz_attempts
    FOR ALL USING (auth.uid() = user_id);

-- 5. Article Templates (Module 5):
-- Public & students read global templates + private own templates
CREATE POLICY "Public read global article templates" ON public.article_templates
    FOR SELECT USING (visibility = 'global');

CREATE POLICY "Users read own article templates" ON public.article_templates
    FOR SELECT USING (auth.uid() = owner_id);

CREATE POLICY "Admins manage all article templates" ON public.article_templates
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
    );

CREATE POLICY "Users manage own article templates" ON public.article_templates
    FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users update own article templates" ON public.article_templates
    FOR UPDATE USING (auth.uid() = owner_id AND visibility = 'private');

CREATE POLICY "Users delete own article templates" ON public.article_templates
    FOR DELETE USING (auth.uid() = owner_id AND visibility = 'private');
```
