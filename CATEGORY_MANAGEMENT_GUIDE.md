# Category & Taxonomy Management Guide
## Coding with Shankking94 – Dynamic Learning Hub & Category Management (Module 7)

This guide documents the taxonomy hierarchy, database schema, security policies, administrative capabilities, and public discovery features implemented in **Module 7**.

---

## 1. Architecture Overview

Module 7 transforms "Coding with Shankking94" into a multi-tiered educational content hub. The architecture supports:
- **Two-Level Taxonomy**: Main Domains (Categories) and Curriculum Subtopics (Subcategories).
- **Relational Integrity**: Articles in `public.posts` link directly to `category_id` and optional `subcategory_id` with `ON DELETE SET NULL`.
- **Hybrid Availability (100% Free Tier)**: Dual-layer querying: connects directly to Supabase PostgreSQL when available, and transparently falls back to an offline curated cache if network drops or the free-tier Supabase project is paused.
- **Strict Content Boundary**: Only published, non-archived articles are visible on public discovery routes.

```
                    ┌─────────────────────────┐
                    │      Learning Hub       │ (/learn)
                    │   Hero Search & Grid    │
                    └────────────┬────────────┘
                                 │
           ┌─────────────────────┼─────────────────────┐
           ▼                     ▼                     ▼
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ Category Page    │  │ Search Page      │  │ Tag Articles     │
│ (/learn/         │  │ (/learn/search)  │  │ (/learn/tags/    │
│  categories/:c)  │  │                  │  │  :tagSlug)       │
└──────────┬───────┘  └──────────────────┘  └──────────────────┘
           │
           ▼
┌──────────────────┐
│ Subcategory Page │
│ (/learn/         │
│  categories/     │
│  :c/:sub)        │
└──────────┬───────┘
           │
           ▼
┌──────────────────┐
│ Article Reader   │ (/learn/:slug)
│ Breadcrumbs &    │
│ Syntax Highlight │
└──────────────────┘
```

---

## 2. Database Schema (`public.categories`)

### 2.1 Table Structure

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
```

### 2.2 Posts Table Extensions

The `public.posts` table is augmented with relational foreign keys:
```sql
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS subcategory_id UUID REFERENCES public.categories(id) ON DELETE SET NULL;
```

### 2.3 Row Level Security (RLS)

| Role | Operation | Permitted | Policy Definition |
| :--- | :--- | :--- | :--- |
| `anon`, `authenticated` | `SELECT` | Yes | Everyone can browse categories (`true`) |
| `admin` | `INSERT` | Yes | Admins can create new categories/subcategories |
| `admin` | `UPDATE` | Yes | Admins can update name, slug, description, order, icon, color |
| `admin` | `DELETE` | Yes | Admins can delete categories/subcategories |
| `student` | Write (`INSERT`/`UPDATE`/`DELETE`) | No | Blocked by RLS |

Admin authorization check in RLS:
```sql
CREATE POLICY "Admins can insert categories"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );
```

---

## 3. Seeded Taxonomy Hierarchy

Module 7 pre-seeds 8 primary engineering domains and their curriculum subtopics:

1. **Data Structures & Algorithms (`dsa-algorithms`)**
   - Icon: `Binary` | Color: `#f97316` (Brand Orange)
   - Subcategories:
     - Arrays & Pointers (`arrays-pointers`)
     - Binary Search & Two Pointers (`binary-search`)
     - Linked Lists & Trees (`linked-lists-trees`)
     - Dynamic Programming & Graphs (`dynamic-programming-graphs`)

2. **Java Programming (`java-programming`)**
   - Icon: `Coffee` | Color: `#ea580c`
   - Subcategories:
     - Core Java & OOP (`core-java-oop`)
     - Java Collections Framework (`java-collections`)
     - Multithreading & Concurrency (`multithreading-concurrency`)
     - JVM Internals & Memory (`jvm-internals`)

3. **Spring Boot & Microservices (`spring-boot-microservices`)**
   - Icon: `Cpu` | Color: `#10b981`
   - Subcategories:
     - Spring Core & Dependency Injection (`spring-core-di`)
     - Spring Data JPA & Hibernate (`spring-data-jpa`)
     - REST API Design & Security (`rest-api-security`)
     - Microservices Architecture (`microservices-architecture`)

4. **Frontend & Full Stack (`frontend-fullstack`)**
   - Icon: `Globe` | Color: `#06b6d4`
   - Subcategories:
     - React & Component Design (`react-component-design`)
     - TypeScript Essentials (`typescript-essentials`)
     - Tailwind CSS & Design Systems (`tailwind-design-systems`)
     - State Management & Hooks (`state-management-hooks`)

5. **Databases & SQL Mastery (`databases-sql`)**
   - Icon: `Database` | Color: `#8b5cf6`
   - Subcategories:
     - PostgreSQL & Advanced SQL (`postgresql-advanced-sql`)
     - Query Optimization & Indexing (`query-optimization-indexing`)
     - NoSQL & Redis Caching (`nosql-redis-caching`)
     - Database Transactions & ACID (`database-transactions`)

6. **DevOps, Docker & Cloud (`devops-docker-cloud`)**
   - Icon: `Server` | Color: `#3b82f6`
   - Subcategories:
     - Docker & Containerization (`docker-containerization`)
     - CI/CD Pipelines (`cicd-pipelines`)
     - Cloud Infrastructure (`cloud-infrastructure`)
     - Linux & Bash Essentials (`linux-bash-essentials`)

7. **System Design & Architecture (`system-design`)**
   - Icon: `Network` | Color: `#ec4899`
   - Subcategories:
     - Scalability & Load Balancing (`scalability-load-balancing`)
     - Distributed Caching & Queues (`caching-message-queues`)
     - Microservices Patterns (`microservices-patterns`)
     - High Availability & Resilience (`resilience-patterns`)

8. **AI & Machine Learning Engineering (`ai-ml-engineering`)**
   - Icon: `Sparkles` | Color: `#f59e0b`
   - Subcategories:
     - Generative AI & LLM Applications (`generative-ai-llms`)
     - Prompt Engineering (`prompt-engineering`)
     - Python for AI (`python-ai-data`)
     - AI Agents & Autonomous Systems (`ai-agents-systems`)

---

## 4. Admin Category Management Dashboard (`/admin/categories`)

Admins have full visual control of the taxonomy from the dashboard:

1. **Live Analytics & KPIs**:
   - Total Main Categories count.
   - Total Subcategories count.
   - Total Published Articles across domains.
   - Domain Hierarchy Health.

2. **Hierarchical Category Tree**:
   - Visual hierarchy showing parent categories and nested subcategories.
   - Reorder Up/Down buttons that dynamically update `order_index`.
   - Direct button to add subcategories to any parent.

3. **Interactive Modal Form**:
   - Create or edit category/subcategory.
   - Slug generation utility.
   - Lucide Icon picker (Folder, Binary, Coffee, Cpu, Globe, Database, Server, Sparkles, Terminal, Code, BookOpen, Layers, etc.).
   - Hex Color picker with brand swatch shortcuts.
   - Live real-time Category Card preview.

4. **Safe Deletion with Impact Assessment**:
   - Calculates linked articles and child subcategories before deletion.
   - Warns the admin if published articles will be unassigned.
   - Provides safe reassignment or unlinking (`ON DELETE SET NULL`).

---

## 5. Public Learning Hub Features

1. **Learning Hub Home (`/learn`)**:
   - Hero banner with quick search bar and popular search shortcuts.
   - Featured Category Cards with icons, accent borders, and published article counts.
   - "Latest Articles" feed with author avatars, published dates (IST), tags, and read times.
   - "Popular & Trending" section ranked by actual views.
   - "Explore by Domain" taxonomy grid.
   - "Recently Updated" section for curriculum revisions.

2. **Category Detail Page (`/learn/categories/:categorySlug`)**:
   - Dynamic Lucide icon and custom color accent banner.
   - Subcategory filter tabs ("All Topics" + individual subcategory pills).
   - In-category search input.
   - Tag filter pills.
   - Sort dropdown (Latest, Oldest, Most Viewed, Alphabetical A-Z).
   - Grid / List view toggle.
   - Pagination (9 articles per page).

3. **Subcategory Detail Page (`/learn/categories/:categorySlug/:subcategorySlug`)**:
   - Multi-tier breadcrumb trail (`Home` > `Learn` > `Category` > `Subcategory`).
   - Deeply filtered curriculum articles.

4. **Dedicated Search Page (`/learn/search?q=...`)**:
   - Real-time debounced search (300ms) across title, description, content, and tags.
   - Category filtering dropdown.
   - Live result counter.
   - Search query clearing pill.

5. **Tag Discovery Page (`/learn/tags/:tagSlug`)**:
   - Collects all published articles containing the specific tag.
   - Shows related tags cloud.
   - Seamless navigation back to category hubs.

6. **Article Reader Integration (`/learn/:slug`)**:
   - Top navigational breadcrumb trail pointing directly back to the article's category and subcategory.
   - Linked category badge in article metadata header.
   - Fully preserves Blogger HTML styles, syntax highlighting, and responsive typography.

---

## 6. Supabase SQL Execution Checklist

When deploying to a live Supabase environment:
1. Open the Supabase Project Dashboard.
2. Navigate to **SQL Editor**.
3. Open `supabase/migrations/20261107000006_create_learning_categories.sql`.
4. Run the SQL script.
5. Verify in **Table Editor** that:
   - `public.categories` has 8 parent rows and 32 child subcategory rows.
   - `public.posts` contains the `category_id` and `subcategory_id` columns.
   - Existing sample posts are backfilled with category IDs.
