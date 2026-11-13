-- ============================================================================
-- MODULE 10: AI LEARNING ASSISTANT & MCQ GENERATOR DATABASE MIGRATION
-- Coding with Shankking94 Educational Platform
-- Migration: 20261107000008_create_mcq_and_ai_tables.sql
-- ============================================================================

-- 1. MCQ Sets Table (Saved AI & manual MCQ question packages)
CREATE TABLE IF NOT EXISTS public.mcq_sets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    subject TEXT NOT NULL DEFAULT 'General CS',
    difficulty TEXT NOT NULL DEFAULT 'Medium' CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
    source_type TEXT NOT NULL DEFAULT 'topic' CHECK (source_type IN ('text', 'image', 'topic', 'manual')),
    total_questions INTEGER NOT NULL DEFAULT 0,
    is_public BOOLEAN NOT NULL DEFAULT false,
    review_status TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending', 'in_review', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_mcq_sets_creator ON public.mcq_sets(creator_id);
CREATE INDEX IF NOT EXISTS idx_mcq_sets_subject ON public.mcq_sets(subject);
CREATE INDEX IF NOT EXISTS idx_mcq_sets_public_status ON public.mcq_sets(is_public, review_status) WHERE deleted_at IS NULL;

-- 2. MCQ Questions Table (Individual Single-Correct MCQs belonging to a set)
CREATE TABLE IF NOT EXISTS public.mcq_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    set_id UUID NOT NULL REFERENCES public.mcq_sets(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    code_snippet TEXT,
    options JSONB NOT NULL, -- Array of 4 options: [{"label":"A","text":"..."},{"label":"B","text":"..."},...]
    correct_answer CHAR(1) NOT NULL CHECK (correct_answer IN ('A', 'B', 'C', 'D')),
    explanation TEXT NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'Medium' CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_mcq_questions_set ON public.mcq_questions(set_id, order_index ASC);

-- 3. AI Usage & Abuse Prevention Logs (Tracks server-side generation counts)
CREATE TABLE IF NOT EXISTS public.ai_generation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    ip_hash TEXT NOT NULL DEFAULT 'anonymous',
    action_type TEXT NOT NULL CHECK (action_type IN ('chat', 'mcq_text', 'mcq_image')),
    provider TEXT NOT NULL DEFAULT 'gemini',
    model TEXT,
    tokens_used INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_ai_generation_logs_ip ON public.ai_generation_logs(ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_generation_logs_user ON public.ai_generation_logs(user_id, created_at DESC);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.mcq_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mcq_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_generation_logs ENABLE ROW LEVEL SECURITY;

-- mcq_sets Policies:
-- 1. Public visitors can read sets that are public and approved
CREATE POLICY "Public can view approved public MCQ sets"
    ON public.mcq_sets FOR SELECT
    USING (is_public = true AND review_status = 'approved' AND deleted_at IS NULL);

-- 2. Authenticated students can read their own sets
CREATE POLICY "Students can view their own MCQ sets"
    ON public.mcq_sets FOR SELECT
    TO authenticated
    USING (creator_id = auth.uid() AND deleted_at IS NULL);

-- 3. Authenticated students can insert their own sets
CREATE POLICY "Students can create MCQ sets"
    ON public.mcq_sets FOR INSERT
    TO authenticated
    WITH CHECK (creator_id = auth.uid());

-- 4. Students can update their own sets (cannot unilaterally approve)
CREATE POLICY "Students can update their own MCQ sets"
    ON public.mcq_sets FOR UPDATE
    TO authenticated
    USING (creator_id = auth.uid())
    WITH CHECK (
        creator_id = auth.uid()
        AND (
            review_status = 'pending'
            OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
        )
    );

-- 5. Students can delete (soft delete or hard delete) their own sets
CREATE POLICY "Students can delete their own MCQ sets"
    ON public.mcq_sets FOR DELETE
    TO authenticated
    USING (creator_id = auth.uid());

-- 6. Admins have complete read/write access to all MCQ sets
CREATE POLICY "Admins full access to MCQ sets"
    ON public.mcq_sets FOR ALL
    TO authenticated
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
    WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

-- mcq_questions Policies:
-- 1. Viewable if parent set is viewable
CREATE POLICY "Users can view questions of readable sets"
    ON public.mcq_questions FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.mcq_sets
            WHERE mcq_sets.id = mcq_questions.set_id
            AND (
                (mcq_sets.is_public = true AND mcq_sets.review_status = 'approved' AND mcq_sets.deleted_at IS NULL)
                OR mcq_sets.creator_id = auth.uid()
                OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
            )
        )
    );

-- 2. Questions insertable by set owner or admin
CREATE POLICY "Set owners can insert questions"
    ON public.mcq_questions FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.mcq_sets
            WHERE mcq_sets.id = mcq_questions.set_id
            AND (mcq_sets.creator_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
        )
    );

-- 3. Questions updateable by set owner or admin
CREATE POLICY "Set owners can update questions"
    ON public.mcq_questions FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.mcq_sets
            WHERE mcq_sets.id = mcq_questions.set_id
            AND (mcq_sets.creator_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
        )
    );

-- 4. Questions deleteable by set owner or admin
CREATE POLICY "Set owners can delete questions"
    ON public.mcq_questions FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.mcq_sets
            WHERE mcq_sets.id = mcq_questions.set_id
            AND (mcq_sets.creator_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
        )
    );

-- ai_generation_logs Policies:
-- Insertable by service role or authenticated users; viewable only by admins
CREATE POLICY "Admins can view AI generation logs"
    ON public.ai_generation_logs FOR SELECT
    TO authenticated
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE POLICY "Anyone can log AI generation through backend"
    ON public.ai_generation_logs FOR INSERT
    WITH CHECK (true);
