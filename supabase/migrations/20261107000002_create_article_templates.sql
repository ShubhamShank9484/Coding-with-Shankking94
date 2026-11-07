-- ============================================================================
-- MODULE 5: Article Templates & Custom Template Builder Migration
-- Coding with Shankking94 Educational Platform
-- ============================================================================

-- Create article_templates table
CREATE TABLE IF NOT EXISTS public.article_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'general',
  icon TEXT DEFAULT 'FileText',
  template_schema JSONB NOT NULL,
  default_image_placement TEXT DEFAULT 'top',
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('global', 'private')),
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_article_templates_owner ON public.article_templates(owner_id);
CREATE INDEX IF NOT EXISTS idx_article_templates_visibility ON public.article_templates(visibility);
CREATE INDEX IF NOT EXISTS idx_article_templates_category ON public.article_templates(category);
CREATE INDEX IF NOT EXISTS idx_article_templates_is_system ON public.article_templates(is_system);

-- Enable Row Level Security
ALTER TABLE public.article_templates ENABLE ROW LEVEL SECURITY;

-- 1. Global / System templates: readable by everyone (guests, students, admins)
CREATE POLICY "Allow public read for global templates"
ON public.article_templates FOR SELECT
USING (visibility = 'global');

-- 2. Personal templates: readable by owner
CREATE POLICY "Allow users to read their own templates"
ON public.article_templates FOR SELECT
TO authenticated
USING (owner_id = auth.uid());

-- 3. Authenticated users: can create personal templates (only admins can create global)
CREATE POLICY "Allow authenticated users to create personal templates"
ON public.article_templates FOR INSERT
TO authenticated
WITH CHECK (
  owner_id = auth.uid()
  AND (
    visibility = 'private'
    OR (
      visibility = 'global' AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
      )
    )
  )
);

-- 4. Authenticated users: can update their own templates; Admins can update any
CREATE POLICY "Allow owners and admins to update templates"
ON public.article_templates FOR UPDATE
TO authenticated
USING (
  owner_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
)
WITH CHECK (
  owner_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- 5. Authenticated users: can delete their own templates; Admins can delete any
CREATE POLICY "Allow owners and admins to delete templates"
ON public.article_templates FOR DELETE
TO authenticated
USING (
  owner_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);
