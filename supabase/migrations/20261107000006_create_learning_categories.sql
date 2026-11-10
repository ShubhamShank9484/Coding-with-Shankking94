-- ============================================================================
-- MODULE 7: Dynamic Learning Categories & Taxonomy Migration
-- Coding with Shankking94 Educational Platform
--
-- File: supabase/migrations/20261107000006_create_learning_categories.sql
-- Description:
--   1. Creates public.categories table with parent_id self-reference for subcategories.
--   2. Links public.posts with category_id and subcategory_id foreign keys.
--   3. Configures strict Row Level Security (RLS) policies.
--   4. Seeds initial programming categories and subcategories.
--   5. Backfills existing posts to maintain zero data loss.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Create Categories Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  icon TEXT DEFAULT 'BookOpen',
  cover_image_path TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for taxonomy traversal, ordering, and slug resolution
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON public.categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_display_order ON public.categories(display_order);
CREATE INDEX IF NOT EXISTS idx_categories_is_active ON public.categories(is_active);

-- Auto-update updated_at timestamp on category modifications
DROP TRIGGER IF EXISTS update_categories_timestamp ON public.categories;
CREATE TRIGGER update_categories_timestamp
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Link Categories to Posts Table
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'posts' 
      AND column_name = 'category_id'
  ) THEN
    ALTER TABLE public.posts ADD COLUMN category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'posts' 
      AND column_name = 'subcategory_id'
  ) THEN
    ALTER TABLE public.posts ADD COLUMN subcategory_id UUID REFERENCES public.categories(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_posts_category_id ON public.posts(category_id);
CREATE INDEX IF NOT EXISTS idx_posts_subcategory_id ON public.posts(subcategory_id);

-- ----------------------------------------------------------------------------
-- 3. Row Level Security (RLS) on Categories Table
-- ----------------------------------------------------------------------------
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Policy 1: Public Read Access
-- Guests and registered students can read ACTIVE categories (is_active = true).
-- Administrators can view all categories (including inactive/draft categories).
DROP POLICY IF EXISTS "Public can view active categories" ON public.categories;
CREATE POLICY "Public can view active categories"
  ON public.categories FOR SELECT
  USING (is_active = true OR public.is_admin());

-- Policy 2: Administrator Insert Access
-- Only verified administrators can create global categories and subcategories.
DROP POLICY IF EXISTS "Admins can insert categories" ON public.categories;
CREATE POLICY "Admins can insert categories"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- Policy 3: Administrator Update Access
-- Only administrators can modify category names, slugs, icons, orders, or active status.
DROP POLICY IF EXISTS "Admins can update categories" ON public.categories;
CREATE POLICY "Admins can update categories"
  ON public.categories FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Policy 4: Administrator Delete Access
-- Only administrators can delete categories.
DROP POLICY IF EXISTS "Admins can delete categories" ON public.categories;
CREATE POLICY "Admins can delete categories"
  ON public.categories FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. Seed Initial Programming Categories & Subcategories
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_prog_lang_id UUID;
  v_dsa_id UUID;
  v_web_dev_id UUID;
  v_db_id UUID;
  v_cs_theory_id UUID;
  v_ai_ml_id UUID;
  v_projects_id UUID;
  v_interview_id UUID;
BEGIN
  -- Main 1: Programming Languages
  INSERT INTO public.categories (name, slug, description, icon, display_order, is_active)
  VALUES (
    'Programming Languages',
    'programming-languages',
    'Master core syntax, OOP paradigms, idioms, and advanced features across leading languages.',
    'Code',
    1,
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    display_order = EXCLUDED.display_order
  RETURNING id INTO v_prog_lang_id;

  -- Subcategories for Programming Languages
  INSERT INTO public.categories (name, slug, description, parent_id, icon, display_order, is_active)
  VALUES
    ('Java', 'java', 'Java Core, Collections, Concurrency, JVM Internals, and Spring Framework.', v_prog_lang_id, 'Code', 1, true),
    ('Python', 'python', 'Modern Python 3, Data Structures, Scripting, and Async Programming.', v_prog_lang_id, 'Terminal', 2, true),
    ('C', 'c', 'Low-level systems programming, pointers, manual memory, and C standard library.', v_prog_lang_id, 'Cpu', 3, true),
    ('C++', 'cpp', 'Modern C++20, STL algorithms, template metaprogramming, and competitive programming.', v_prog_lang_id, 'Cpu', 4, true),
    ('JavaScript', 'javascript', 'ES6+, asynchronous event loop, closures, prototypes, and browser runtime.', v_prog_lang_id, 'Globe', 5, true)
  ON CONFLICT (slug) DO NOTHING;

  -- Main 2: DSA & Algorithms
  INSERT INTO public.categories (name, slug, description, icon, display_order, is_active)
  VALUES (
    'DSA & Algorithms',
    'dsa-algorithms',
    'Fundamental data structures, algorithmic techniques, and rigorous complexity proofs for technical interviews.',
    'GitBranch',
    2,
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    display_order = EXCLUDED.display_order
  RETURNING id INTO v_dsa_id;

  -- Subcategories for DSA & Algorithms
  INSERT INTO public.categories (name, slug, description, parent_id, icon, display_order, is_active)
  VALUES
    ('Arrays', 'arrays', 'Contiguous memory, two-pointer techniques, sliding window, and prefix sums.', v_dsa_id, 'List', 1, true),
    ('Strings', 'strings', 'Pattern matching, KMP, Rabin-Karp, string manipulation, and anagrams.', v_dsa_id, 'Type', 2, true),
    ('Searching', 'searching', 'Binary search, exponential search, ternary search, and search space reduction.', v_dsa_id, 'Search', 3, true),
    ('Sorting', 'sorting', 'Merge sort, quick sort, heap sort, counting sort, and stability analysis.', v_dsa_id, 'ArrowUpDown', 4, true),
    ('Linked Lists', 'linked-lists', 'Singly, doubly, and circular linked lists with pointer manipulation.', v_dsa_id, 'Link2', 5, true),
    ('Stacks', 'stacks', 'LIFO structures, monotonic stacks, bracket balancing, and infix to postfix.', v_dsa_id, 'Layers', 6, true),
    ('Queues', 'queues', 'FIFO queues, deques, priority queues, and circular buffer implementations.', v_dsa_id, 'ListOrdered', 7, true),
    ('Trees', 'trees', 'Binary trees, BST, AVL, red-black trees, traversals, and segment trees.', v_dsa_id, 'FolderTree', 8, true),
    ('Graphs', 'graphs', 'BFS, DFS, Dijkstra, topological sort, Kruskal, Prim, and union-find.', v_dsa_id, 'Network', 9, true),
    ('Recursion', 'recursion', 'Backtracking, recursion trees, memoization, and combinatorial search.', v_dsa_id, 'Repeat', 10, true),
    ('Dynamic Programming', 'dynamic-programming', '1D/2D DP, knapsack variants, LCS, LIS, digit DP, and state compression.', v_dsa_id, 'Grid', 11, true),
    ('Binary Search', 'binary-search', 'Classic binary search, descending arrays, and search on answer space.', v_dsa_id, 'Search', 12, true)
  ON CONFLICT (slug) DO NOTHING;

  -- Main 3: Web Development
  INSERT INTO public.categories (name, slug, description, icon, display_order, is_active)
  VALUES (
    'Web Development',
    'web-development',
    'Modern frontend interfaces, scalable backend systems, APIs, and production deployments.',
    'Globe',
    3,
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    display_order = EXCLUDED.display_order
  RETURNING id INTO v_web_dev_id;

  -- Subcategories for Web Development
  INSERT INTO public.categories (name, slug, description, parent_id, icon, display_order, is_active)
  VALUES
    ('HTML', 'html', 'Semantic markup, accessibility (a11y), forms, and modern web APIs.', v_web_dev_id, 'FileCode2', 1, true),
    ('CSS', 'css', 'Flexbox, CSS Grid, Tailwind CSS, animations, and responsive UI design.', v_web_dev_id, 'Palette', 2, true),
    ('Web JavaScript', 'web-javascript', 'DOM manipulation, Fetch API, service workers, and client storage.', v_web_dev_id, 'Globe', 3, true),
    ('React', 'react', 'React 19, hooks, custom state management, performance, and server components.', v_web_dev_id, 'Atom', 4, true),
    ('Node.js', 'nodejs', 'Express, event-driven runtime, streams, worker threads, and microservices.', v_web_dev_id, 'Server', 5, true),
    ('Backend Development', 'backend-development', 'RESTful APIs, GraphQL, authentication, caching, and rate limiting.', v_web_dev_id, 'Database', 6, true),
    ('Full Stack Development', 'full-stack-development', 'End-to-end architecture connecting modern frontends with secure backends.', v_web_dev_id, 'Laptop', 7, true)
  ON CONFLICT (slug) DO NOTHING;

  -- Main 4: Database & SQL
  INSERT INTO public.categories (name, slug, description, icon, display_order, is_active)
  VALUES (
    'Database & SQL',
    'database-sql',
    'Relational database design, ACID transactions, complex SQL queries, and PostgreSQL optimization.',
    'Database',
    4,
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    display_order = EXCLUDED.display_order
  RETURNING id INTO v_db_id;

  -- Subcategories for Database & SQL
  INSERT INTO public.categories (name, slug, description, parent_id, icon, display_order, is_active)
  VALUES
    ('DBMS', 'dbms', 'Database architecture, entity-relationship models, and normalization forms (1NF-BCNF).', v_db_id, 'Database', 1, true),
    ('SQL', 'sql', 'SELECT queries, joins, aggregates, window functions, and subqueries.', v_db_id, 'Table', 2, true),
    ('MySQL', 'mysql', 'InnoDB storage engine, indexes, replication, and query optimization.', v_db_id, 'Database', 3, true),
    ('PostgreSQL', 'postgresql', 'Advanced PostgreSQL, RLS policies, JSONB indexing, and stored procedures.', v_db_id, 'Server', 4, true),
    ('Database Design', 'database-design', 'Schema modeling, constraints, foreign keys, and indexing strategies.', v_db_id, 'Layers', 5, true)
  ON CONFLICT (slug) DO NOTHING;

  -- Main 5: Computer Science Theory
  INSERT INTO public.categories (name, slug, description, icon, display_order, is_active)
  VALUES (
    'Computer Science Theory',
    'cs-theory',
    'Foundational concepts in operating systems, networks, OOP, and software engineering.',
    'BookOpen',
    5,
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    display_order = EXCLUDED.display_order
  RETURNING id INTO v_cs_theory_id;

  -- Subcategories for Computer Science Theory
  INSERT INTO public.categories (name, slug, description, parent_id, icon, display_order, is_active)
  VALUES
    ('Operating Systems', 'operating-systems', 'Processes, threads, CPU scheduling, deadlocks, and virtual memory.', v_cs_theory_id, 'Cpu', 1, true),
    ('Computer Networks', 'computer-networks', 'OSI model, TCP/IP, DNS, HTTP/HTTPS, sockets, and routing protocols.', v_cs_theory_id, 'Network', 2, true),
    ('Object-Oriented Programming', 'oop', 'Encapsulation, inheritance, polymorphism, abstraction, and SOLID principles.', v_cs_theory_id, 'Box', 3, true),
    ('Software Engineering', 'software-engineering', 'SDLC, Agile methodology, CI/CD, unit testing, and design patterns.', v_cs_theory_id, 'CheckCircle2', 4, true),
    ('Cloud Computing', 'cloud-computing', 'IaaS, PaaS, serverless, cloud architecture, and object storage.', v_cs_theory_id, 'Cloud', 5, true),
    ('Distributed Systems', 'distributed-systems', 'CAP theorem, consensus, replication, microservices, and message brokers.', v_cs_theory_id, 'Share2', 6, true)
  ON CONFLICT (slug) DO NOTHING;

  -- Main 6: AI & Machine Learning
  INSERT INTO public.categories (name, slug, description, icon, display_order, is_active)
  VALUES (
    'AI & Machine Learning',
    'ai-machine-learning',
    'Machine learning algorithms, deep neural networks, computer vision, and prompt engineering.',
    'Sparkles',
    6,
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    display_order = EXCLUDED.display_order
  RETURNING id INTO v_ai_ml_id;

  -- Subcategories for AI & Machine Learning
  INSERT INTO public.categories (name, slug, description, parent_id, icon, display_order, is_active)
  VALUES
    ('Artificial Intelligence', 'artificial-intelligence', 'Search algorithms, heuristic search, game theory, and expert systems.', v_ai_ml_id, 'Sparkles', 1, true),
    ('Machine Learning', 'machine-learning', 'Supervised & unsupervised learning, regression, classification, and SVM.', v_ai_ml_id, 'Brain', 2, true),
    ('Deep Learning', 'deep-learning', 'Feedforward neural networks, backpropagation, CNNs, and RNNs.', v_ai_ml_id, 'Cpu', 3, true),
    ('Python for AI', 'python-for-ai', 'NumPy, Pandas, Scikit-Learn, PyTorch, and TensorFlow tutorials.', v_ai_ml_id, 'Terminal', 4, true),
    ('Computer Vision', 'computer-vision', 'Image filtering, edge detection, OpenCV, and object recognition.', v_ai_ml_id, 'Eye', 5, true),
    ('Natural Language Processing', 'nlp', 'Tokenization, word embeddings, transformers, and LLM prompting.', v_ai_ml_id, 'MessageSquare', 6, true)
  ON CONFLICT (slug) DO NOTHING;

  -- Main 7: Software Projects
  INSERT INTO public.categories (name, slug, description, icon, display_order, is_active)
  VALUES (
    'Software Projects',
    'software-projects',
    'Hands-on full-stack blueprints, architectural diagrams, and project walkthroughs.',
    'FolderGit2',
    7,
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    display_order = EXCLUDED.display_order
  RETURNING id INTO v_projects_id;

  -- Subcategories for Software Projects
  INSERT INTO public.categories (name, slug, description, parent_id, icon, display_order, is_active)
  VALUES
    ('Beginner Projects', 'beginner-projects', 'Console applications, calculators, to-do apps, and basic CRUD.', v_projects_id, 'Folder', 1, true),
    ('Intermediate Projects', 'intermediate-projects', 'Full-stack blogs, quiz engines, auth systems, and API integrations.', v_projects_id, 'FolderGit2', 2, true),
    ('Advanced Projects', 'advanced-projects', 'Distributed systems, real-time chats, and AI-powered learning platforms.', v_projects_id, 'FolderLock', 3, true),
    ('Java Projects', 'java-projects', 'Spring Boot REST services, desktop tools, and enterprise architectures.', v_projects_id, 'Code', 4, true),
    ('Python Projects', 'python-projects', 'FastAPI backends, web scrapers, data pipelines, and automation bots.', v_projects_id, 'Terminal', 5, true),
    ('Web Projects', 'web-projects', 'Single-page React apps, portfolio templates, and interactive canvases.', v_projects_id, 'Globe', 6, true)
  ON CONFLICT (slug) DO NOTHING;

  -- Main 8: Interview Preparation
  INSERT INTO public.categories (name, slug, description, icon, display_order, is_active)
  VALUES (
    'Interview Preparation',
    'interview-preparation',
    'Curated question banks, technical interview patterns, and placement strategies.',
    'CheckSquare',
    8,
    true
  )
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    display_order = EXCLUDED.display_order
  RETURNING id INTO v_interview_id;

  -- Subcategories for Interview Preparation
  INSERT INTO public.categories (name, slug, description, parent_id, icon, display_order, is_active)
  VALUES
    ('Java Interview Questions', 'java-interview-questions', 'Core Java, memory model, multithreading, and Spring Boot questions.', v_interview_id, 'HelpCircle', 1, true),
    ('Python Interview Questions', 'python-interview-questions', 'Pythonic idioms, GIL, generators, and decorators frequently asked.', v_interview_id, 'HelpCircle', 2, true),
    ('DSA Interview Questions', 'dsa-interview-questions', 'Top 100 LeetCode patterns, edge cases, and optimal complexity proofs.', v_interview_id, 'HelpCircle', 3, true),
    ('SQL Interview Questions', 'sql-interview-questions', 'Complex joins, window ranking functions, and query optimization.', v_interview_id, 'HelpCircle', 4, true),
    ('Technical Interview Preparation', 'technical-interview-prep', 'System design basics, behavioral strategies, and mock coding rounds.', v_interview_id, 'Award', 5, true)
  ON CONFLICT (slug) DO NOTHING;

END $$;

-- ----------------------------------------------------------------------------
-- 5. Safe Backfill of Existing Posts
-- ----------------------------------------------------------------------------
-- Map existing posts to category_id using existing category text names
UPDATE public.posts p
SET category_id = c.id
FROM public.categories c
WHERE p.category_id IS NULL
  AND c.parent_id IS NULL
  AND (
    LOWER(TRIM(p.category)) = LOWER(TRIM(c.name))
    OR (LOWER(p.category) LIKE '%data structure%' AND c.slug = 'dsa-algorithms')
    OR (LOWER(p.category) LIKE '%java%' AND c.slug = 'programming-languages')
    OR (LOWER(p.category) LIKE '%python%' AND c.slug = 'programming-languages')
    OR (LOWER(p.category) LIKE '%web%' AND c.slug = 'web-development')
    OR (LOWER(p.category) LIKE '%database%' AND c.slug = 'database-sql')
    OR (LOWER(p.category) LIKE '%interview%' AND c.slug = 'interview-preparation')
    OR (LOWER(p.category) LIKE '%theory%' AND c.slug = 'cs-theory')
  );

-- Map existing posts to subcategory_id where subcategory text matches
UPDATE public.posts p
SET subcategory_id = sub.id
FROM public.categories sub
WHERE p.subcategory_id IS NULL
  AND sub.parent_id IS NOT NULL
  AND p.subcategory IS NOT NULL
  AND (
    LOWER(TRIM(p.subcategory)) = LOWER(TRIM(sub.name))
    OR (LOWER(p.subcategory) LIKE '%search%' AND sub.slug = 'binary-search')
    OR (LOWER(p.subcategory) LIKE '%concurrency%' AND sub.slug = 'java')
  );
