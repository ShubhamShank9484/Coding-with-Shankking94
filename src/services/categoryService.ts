// ============================================================================
// MODULE 7: Dynamic Category & Taxonomy Service
// Coding with Shankking94 Educational Platform
// ============================================================================

import { supabase, isSupabaseConfigured } from '@/services/supabase';
import {
  CategoryRecord,
  CategoryTreeItem,
  CategoryFormData,
  CategoryFilterOptions,
  CategoryStats,
} from '@/types/category';
import { getLocalPosts } from './postService';

export const LOCAL_STORAGE_CATEGORIES_KEY = 'shankking94_learning_categories';

// Seed Initial Categories for Local Fallback & Offline Development
export const SEED_CATEGORIES: CategoryRecord[] = [
  // 1. Programming Languages
  {
    id: 'cat-001',
    name: 'Programming Languages',
    slug: 'programming-languages',
    description: 'Master core syntax, OOP paradigms, idioms, and advanced features across leading languages.',
    parent_id: null,
    icon: 'Code',
    cover_image_path: null,
    display_order: 1,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-001-1',
    name: 'Java',
    slug: 'java',
    description: 'Java Core, Collections, Concurrency, JVM Internals, and Spring Framework.',
    parent_id: 'cat-001',
    icon: 'Code',
    display_order: 1,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-001-2',
    name: 'Python',
    slug: 'python',
    description: 'Modern Python 3, Data Structures, Scripting, and Async Programming.',
    parent_id: 'cat-001',
    icon: 'Terminal',
    display_order: 2,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-001-3',
    name: 'C',
    slug: 'c',
    description: 'Low-level systems programming, pointers, manual memory, and C standard library.',
    parent_id: 'cat-001',
    icon: 'Cpu',
    display_order: 3,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-001-4',
    name: 'C++',
    slug: 'cpp',
    description: 'Modern C++20, STL algorithms, template metaprogramming, and competitive programming.',
    parent_id: 'cat-001',
    icon: 'Cpu',
    display_order: 4,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-001-5',
    name: 'JavaScript',
    slug: 'javascript',
    description: 'ES6+, asynchronous event loop, closures, prototypes, and browser runtime.',
    parent_id: 'cat-001',
    icon: 'Globe',
    display_order: 5,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },

  // 2. DSA & Algorithms
  {
    id: 'cat-002',
    name: 'DSA & Algorithms',
    slug: 'dsa-algorithms',
    description: 'Fundamental data structures, algorithmic techniques, and rigorous complexity proofs for technical interviews.',
    parent_id: null,
    icon: 'GitBranch',
    cover_image_path: null,
    display_order: 2,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-1',
    name: 'Arrays',
    slug: 'arrays',
    description: 'Contiguous memory, two-pointer techniques, sliding window, and prefix sums.',
    parent_id: 'cat-002',
    icon: 'List',
    display_order: 1,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-2',
    name: 'Strings',
    slug: 'strings',
    description: 'Pattern matching, KMP, Rabin-Karp, string manipulation, and anagrams.',
    parent_id: 'cat-002',
    icon: 'Type',
    display_order: 2,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-3',
    name: 'Searching',
    slug: 'searching',
    description: 'Binary search, exponential search, ternary search, and search space reduction.',
    parent_id: 'cat-002',
    icon: 'Search',
    display_order: 3,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-4',
    name: 'Sorting',
    slug: 'sorting',
    description: 'Merge sort, quick sort, heap sort, counting sort, and stability analysis.',
    parent_id: 'cat-002',
    icon: 'ArrowUpDown',
    display_order: 4,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-5',
    name: 'Linked Lists',
    slug: 'linked-lists',
    description: 'Singly, doubly, and circular linked lists with pointer manipulation.',
    parent_id: 'cat-002',
    icon: 'Link2',
    display_order: 5,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-6',
    name: 'Stacks',
    slug: 'stacks',
    description: 'LIFO structures, monotonic stacks, bracket balancing, and infix to postfix.',
    parent_id: 'cat-002',
    icon: 'Layers',
    display_order: 6,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-7',
    name: 'Queues',
    slug: 'queues',
    description: 'FIFO queues, deques, priority queues, and circular buffer implementations.',
    parent_id: 'cat-002',
    icon: 'ListOrdered',
    display_order: 7,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-8',
    name: 'Trees',
    slug: 'trees',
    description: 'Binary trees, BST, AVL, red-black trees, traversals, and segment trees.',
    parent_id: 'cat-002',
    icon: 'FolderTree',
    display_order: 8,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-9',
    name: 'Graphs',
    slug: 'graphs',
    description: 'BFS, DFS, Dijkstra, topological sort, Kruskal, Prim, and union-find.',
    parent_id: 'cat-002',
    icon: 'Network',
    display_order: 9,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-10',
    name: 'Recursion',
    slug: 'recursion',
    description: 'Backtracking, recursion trees, memoization, and combinatorial search.',
    parent_id: 'cat-002',
    icon: 'Repeat',
    display_order: 10,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-11',
    name: 'Dynamic Programming',
    slug: 'dynamic-programming',
    description: '1D/2D DP, knapsack variants, LCS, LIS, digit DP, and state compression.',
    parent_id: 'cat-002',
    icon: 'Grid',
    display_order: 11,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-002-12',
    name: 'Binary Search',
    slug: 'binary-search',
    description: 'Classic binary search, descending arrays, and search on answer space.',
    parent_id: 'cat-002',
    icon: 'Search',
    display_order: 12,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },

  // 3. Web Development
  {
    id: 'cat-003',
    name: 'Web Development',
    slug: 'web-development',
    description: 'Modern frontend interfaces, scalable backend systems, APIs, and production deployments.',
    parent_id: null,
    icon: 'Globe',
    cover_image_path: null,
    display_order: 3,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-003-1',
    name: 'HTML',
    slug: 'html',
    description: 'Semantic markup, accessibility (a11y), forms, and modern web APIs.',
    parent_id: 'cat-003',
    icon: 'FileCode2',
    display_order: 1,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-003-2',
    name: 'CSS',
    slug: 'css',
    description: 'Flexbox, CSS Grid, Tailwind CSS, animations, and responsive UI design.',
    parent_id: 'cat-003',
    icon: 'Palette',
    display_order: 2,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-003-3',
    name: 'Web JavaScript',
    slug: 'web-javascript',
    description: 'DOM manipulation, Fetch API, service workers, and client storage.',
    parent_id: 'cat-003',
    icon: 'Globe',
    display_order: 3,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-003-4',
    name: 'React',
    slug: 'react',
    description: 'React 19, hooks, custom state management, performance, and server components.',
    parent_id: 'cat-003',
    icon: 'Atom',
    display_order: 4,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-003-5',
    name: 'Node.js',
    slug: 'nodejs',
    description: 'Express, event-driven runtime, streams, worker threads, and microservices.',
    parent_id: 'cat-003',
    icon: 'Server',
    display_order: 5,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-003-6',
    name: 'Backend Development',
    slug: 'backend-development',
    description: 'RESTful APIs, GraphQL, authentication, caching, and rate limiting.',
    parent_id: 'cat-003',
    icon: 'Database',
    display_order: 6,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-003-7',
    name: 'Full Stack Development',
    slug: 'full-stack-development',
    description: 'End-to-end architecture connecting modern frontends with secure backends.',
    parent_id: 'cat-003',
    icon: 'Laptop',
    display_order: 7,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },

  // 4. Database & SQL
  {
    id: 'cat-004',
    name: 'Database & SQL',
    slug: 'database-sql',
    description: 'Relational database design, ACID transactions, complex SQL queries, and PostgreSQL optimization.',
    parent_id: null,
    icon: 'Database',
    cover_image_path: null,
    display_order: 4,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-004-1',
    name: 'DBMS',
    slug: 'dbms',
    description: 'Database architecture, entity-relationship models, and normalization forms (1NF-BCNF).',
    parent_id: 'cat-004',
    icon: 'Database',
    display_order: 1,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-004-2',
    name: 'SQL',
    slug: 'sql',
    description: 'SELECT queries, joins, aggregates, window functions, and subqueries.',
    parent_id: 'cat-004',
    icon: 'Table',
    display_order: 2,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-004-3',
    name: 'MySQL',
    slug: 'mysql',
    description: 'InnoDB storage engine, indexes, replication, and query optimization.',
    parent_id: 'cat-004',
    icon: 'Database',
    display_order: 3,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-004-4',
    name: 'PostgreSQL',
    slug: 'postgresql',
    description: 'Advanced PostgreSQL, RLS policies, JSONB indexing, and stored procedures.',
    parent_id: 'cat-004',
    icon: 'Server',
    display_order: 4,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-004-5',
    name: 'Database Design',
    slug: 'database-design',
    description: 'Schema modeling, constraints, foreign keys, and indexing strategies.',
    parent_id: 'cat-004',
    icon: 'Layers',
    display_order: 5,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },

  // 5. Computer Science Theory
  {
    id: 'cat-005',
    name: 'Computer Science Theory',
    slug: 'cs-theory',
    description: 'Foundational concepts in operating systems, networks, OOP, and software engineering.',
    parent_id: null,
    icon: 'BookOpen',
    cover_image_path: null,
    display_order: 5,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-005-1',
    name: 'Operating Systems',
    slug: 'operating-systems',
    description: 'Processes, threads, CPU scheduling, deadlocks, and virtual memory.',
    parent_id: 'cat-005',
    icon: 'Cpu',
    display_order: 1,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-005-2',
    name: 'Computer Networks',
    slug: 'computer-networks',
    description: 'OSI model, TCP/IP, DNS, HTTP/HTTPS, sockets, and routing protocols.',
    parent_id: 'cat-005',
    icon: 'Network',
    display_order: 2,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-005-3',
    name: 'Object-Oriented Programming',
    slug: 'oop',
    description: 'Encapsulation, inheritance, polymorphism, abstraction, and SOLID principles.',
    parent_id: 'cat-005',
    icon: 'Box',
    display_order: 3,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-005-4',
    name: 'Software Engineering',
    slug: 'software-engineering',
    description: 'SDLC, Agile methodology, CI/CD, unit testing, and design patterns.',
    parent_id: 'cat-005',
    icon: 'CheckCircle2',
    display_order: 4,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-005-5',
    name: 'Cloud Computing',
    slug: 'cloud-computing',
    description: 'IaaS, PaaS, serverless, cloud architecture, and object storage.',
    parent_id: 'cat-005',
    icon: 'Cloud',
    display_order: 5,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-005-6',
    name: 'Distributed Systems',
    slug: 'distributed-systems',
    description: 'CAP theorem, consensus, replication, microservices, and message brokers.',
    parent_id: 'cat-005',
    icon: 'Share2',
    display_order: 6,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },

  // 6. AI & Machine Learning
  {
    id: 'cat-006',
    name: 'AI & Machine Learning',
    slug: 'ai-machine-learning',
    description: 'Machine learning algorithms, deep neural networks, computer vision, and prompt engineering.',
    parent_id: null,
    icon: 'Sparkles',
    cover_image_path: null,
    display_order: 6,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-006-1',
    name: 'Artificial Intelligence',
    slug: 'artificial-intelligence',
    description: 'Search algorithms, heuristic search, game theory, and expert systems.',
    parent_id: 'cat-006',
    icon: 'Sparkles',
    display_order: 1,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-006-2',
    name: 'Machine Learning',
    slug: 'machine-learning',
    description: 'Supervised & unsupervised learning, regression, classification, and SVM.',
    parent_id: 'cat-006',
    icon: 'Brain',
    display_order: 2,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-006-3',
    name: 'Deep Learning',
    slug: 'deep-learning',
    description: 'Feedforward neural networks, backpropagation, CNNs, and RNNs.',
    parent_id: 'cat-006',
    icon: 'Cpu',
    display_order: 3,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-006-4',
    name: 'Python for AI',
    slug: 'python-for-ai',
    description: 'NumPy, Pandas, Scikit-Learn, PyTorch, and TensorFlow tutorials.',
    parent_id: 'cat-006',
    icon: 'Terminal',
    display_order: 4,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-006-5',
    name: 'Computer Vision',
    slug: 'computer-vision',
    description: 'Image filtering, edge detection, OpenCV, and object recognition.',
    parent_id: 'cat-006',
    icon: 'Eye',
    display_order: 5,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-006-6',
    name: 'Natural Language Processing',
    slug: 'nlp',
    description: 'Tokenization, word embeddings, transformers, and LLM prompting.',
    parent_id: 'cat-006',
    icon: 'MessageSquare',
    display_order: 6,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },

  // 7. Software Projects
  {
    id: 'cat-007',
    name: 'Software Projects',
    slug: 'software-projects',
    description: 'Hands-on full-stack blueprints, architectural diagrams, and project walkthroughs.',
    parent_id: null,
    icon: 'FolderGit2',
    cover_image_path: null,
    display_order: 7,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-007-1',
    name: 'Beginner Projects',
    slug: 'beginner-projects',
    description: 'Console applications, calculators, to-do apps, and basic CRUD.',
    parent_id: 'cat-007',
    icon: 'Folder',
    display_order: 1,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-007-2',
    name: 'Intermediate Projects',
    slug: 'intermediate-projects',
    description: 'Full-stack blogs, quiz engines, auth systems, and API integrations.',
    parent_id: 'cat-007',
    icon: 'FolderGit2',
    display_order: 2,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-007-3',
    name: 'Advanced Projects',
    slug: 'advanced-projects',
    description: 'Distributed systems, real-time chats, and AI-powered learning platforms.',
    parent_id: 'cat-007',
    icon: 'FolderLock',
    display_order: 3,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-007-4',
    name: 'Java Projects',
    slug: 'java-projects',
    description: 'Spring Boot REST services, desktop tools, and enterprise architectures.',
    parent_id: 'cat-007',
    icon: 'Code',
    display_order: 4,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-007-5',
    name: 'Python Projects',
    slug: 'python-projects',
    description: 'FastAPI backends, web scrapers, data pipelines, and automation bots.',
    parent_id: 'cat-007',
    icon: 'Terminal',
    display_order: 5,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-007-6',
    name: 'Web Projects',
    slug: 'web-projects',
    description: 'Single-page React apps, portfolio templates, and interactive canvases.',
    parent_id: 'cat-007',
    icon: 'Globe',
    display_order: 6,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },

  // 8. Interview Preparation
  {
    id: 'cat-008',
    name: 'Interview Preparation',
    slug: 'interview-preparation',
    description: 'Curated question banks, technical interview patterns, and placement strategies.',
    parent_id: null,
    icon: 'CheckSquare',
    cover_image_path: null,
    display_order: 8,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-008-1',
    name: 'Java Interview Questions',
    slug: 'java-interview-questions',
    description: 'Core Java, memory model, multithreading, and Spring Boot questions.',
    parent_id: 'cat-008',
    icon: 'HelpCircle',
    display_order: 1,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-008-2',
    name: 'Python Interview Questions',
    slug: 'python-interview-questions',
    description: 'Pythonic idioms, GIL, generators, and decorators frequently asked.',
    parent_id: 'cat-008',
    icon: 'HelpCircle',
    display_order: 2,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-008-3',
    name: 'DSA Interview Questions',
    slug: 'dsa-interview-questions',
    description: 'Top 100 LeetCode patterns, edge cases, and optimal complexity proofs.',
    parent_id: 'cat-008',
    icon: 'HelpCircle',
    display_order: 3,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-008-4',
    name: 'SQL Interview Questions',
    slug: 'sql-interview-questions',
    description: 'Complex joins, window ranking functions, and query optimization.',
    parent_id: 'cat-008',
    icon: 'HelpCircle',
    display_order: 4,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'subcat-008-5',
    name: 'Technical Interview Preparation',
    slug: 'technical-interview-prep',
    description: 'System design basics, behavioral strategies, and mock coding rounds.',
    parent_id: 'cat-008',
    icon: 'Award',
    display_order: 5,
    is_active: true,
    created_at: new Date('2026-01-01').toISOString(),
    updated_at: new Date('2026-01-01').toISOString(),
  },
];

// Helper: timeout wrapper
const withTimeout = <T>(promise: PromiseLike<T>, timeoutMs = 2500): Promise<T> => {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('Operation timed out')), timeoutMs)
    ),
  ]);
};

// Check whether to query Supabase directly
const shouldUseSupabase = (): boolean => {
  if (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true') {
    return false;
  }
  return isSupabaseConfigured();
};

// ============================================================================
// Local Storage Operations
// ============================================================================

export const getLocalCategories = (): CategoryRecord[] => {
  if (typeof window === 'undefined') return SEED_CATEGORIES;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_CATEGORIES_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_CATEGORIES_KEY, JSON.stringify(SEED_CATEGORIES));
      return SEED_CATEGORIES;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Error reading local categories:', err);
    return SEED_CATEGORIES;
  }
};

export const saveLocalCategories = (categories: CategoryRecord[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_CATEGORIES_KEY, JSON.stringify(categories));
  } catch (err) {
    console.error('Error saving local categories:', err);
  }
};

// Helper: compute article count from published posts
const attachArticleCounts = (categories: CategoryRecord[]): CategoryRecord[] => {
  const publishedPosts = getLocalPosts().filter(
    (p) => p.status === 'published' && !p.deleted_at
  );

  return categories.map((cat) => {
    let count = 0;
    if (cat.parent_id === null) {
      // Main category count: match category name, slug, or category_id
      count = publishedPosts.filter(
        (p) =>
          p.category_id === cat.id ||
          p.category.toLowerCase() === cat.name.toLowerCase() ||
          (cat.slug === 'dsa-algorithms' && p.category.toLowerCase().includes('data structure')) ||
          (cat.slug === 'programming-languages' && p.category.toLowerCase().includes('java'))
      ).length;
    } else {
      // Subcategory count: match subcategory name, slug, or subcategory_id
      count = publishedPosts.filter(
        (p) =>
          p.subcategory_id === cat.id ||
          (p.subcategory && p.subcategory.toLowerCase() === cat.name.toLowerCase()) ||
          (cat.slug === 'searching' && (p.subcategory?.toLowerCase().includes('search') || p.title.toLowerCase().includes('binary search'))) ||
          (cat.slug === 'binary-search' && p.title.toLowerCase().includes('binary search'))
      ).length;
    }
    return { ...cat, article_count: count };
  });
};

// ============================================================================
// Public Category Queries
// ============================================================================

/**
 * Fetch all categories with optional filters.
 */
export const getCategories = async (
  options: CategoryFilterOptions = {}
): Promise<CategoryRecord[]> => {
  const { includeInactive = false, parentOnly = false, parentId } = options;

  if (shouldUseSupabase()) {
    try {
      let query = supabase
        .from('categories')
        .select('*')
        .order('display_order', { ascending: true });

      if (!includeInactive) {
        query = query.eq('is_active', true);
      }
      if (parentOnly) {
        query = query.is('parent_id', null);
      } else if (parentId !== undefined) {
        query = parentId === null ? query.is('parent_id', null) : query.eq('parent_id', parentId);
      }

      const response = await withTimeout(query);
      const { data, error } = response as any;
      if (!error && data && data.length > 0) {
        return attachArticleCounts(data);
      }
    } catch {
      // Fallback to local
    }
  }

  // Local fallback
  let categories = getLocalCategories();

  if (!includeInactive) {
    categories = categories.filter((c) => c.is_active);
  }
  if (parentOnly) {
    categories = categories.filter((c) => c.parent_id === null);
  } else if (parentId !== undefined) {
    categories = categories.filter((c) => c.parent_id === parentId);
  }

  categories.sort((a, b) => a.display_order - b.display_order);
  return attachArticleCounts(categories);
};

/**
 * Fetch hierarchical category tree (main categories with nested subcategories array).
 */
export const getCategoryTree = async (
  options: { includeInactive?: boolean } = {}
): Promise<CategoryTreeItem[]> => {
  const allCategories = await getCategories({ includeInactive: options.includeInactive });

  const mainCategories = allCategories
    .filter((c) => c.parent_id === null)
    .sort((a, b) => a.display_order - b.display_order);

  return mainCategories.map((main) => {
    const subs = allCategories
      .filter((c) => c.parent_id === main.id)
      .sort((a, b) => a.display_order - b.display_order);
    return {
      ...main,
      subcategories: subs,
    };
  });
};

/**
 * Fetch a single category by its slug.
 */
export const getCategoryBySlug = async (
  slug: string
): Promise<CategoryRecord | null> => {
  const cleanSlug = slug.toLowerCase().trim();

  if (shouldUseSupabase()) {
    try {
      const response = await withTimeout(
        supabase.from('categories').select('*').eq('slug', cleanSlug).maybeSingle()
      );
      const { data, error } = response as any;
      if (!error && data) {
        const enriched = attachArticleCounts([data]);
        return enriched[0];
      }
    } catch {
      // Fallback to local
    }
  }

  const all = getLocalCategories();
  const found = all.find((c) => c.slug.toLowerCase() === cleanSlug);
  if (!found) return null;
  const enriched = attachArticleCounts([found]);
  return enriched[0];
};

/**
 * Fetch a subcategory by parent category slug and subcategory slug.
 */
export const getSubcategoryBySlug = async (
  categorySlug: string,
  subcategorySlug: string
): Promise<{ parent: CategoryRecord; subcategory: CategoryRecord } | null> => {
  const parent = await getCategoryBySlug(categorySlug);
  if (!parent) return null;

  const cleanSubSlug = subcategorySlug.toLowerCase().trim();

  if (shouldUseSupabase()) {
    try {
      const response = await withTimeout(
        supabase
          .from('categories')
          .select('*')
          .eq('parent_id', parent.id)
          .eq('slug', cleanSubSlug)
          .maybeSingle()
      );
      const { data, error } = response as any;
      if (!error && data) {
        const enriched = attachArticleCounts([data]);
        return { parent, subcategory: enriched[0] };
      }
    } catch {}
  }

  const all = getLocalCategories();
  const sub = all.find(
    (c) => c.parent_id === parent.id && c.slug.toLowerCase() === cleanSubSlug
  );
  if (!sub) return null;

  const enriched = attachArticleCounts([sub]);
  return { parent, subcategory: enriched[0] };
};

// ============================================================================
// Administrative CRUD Operations
// ============================================================================

export const createCategory = async (
  formData: CategoryFormData,
  creatorId?: string
): Promise<CategoryRecord> => {
  const now = new Date().toISOString();
  const slug = formData.slug.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  const newCategory: CategoryRecord = {
    id: `cat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    name: formData.name.trim(),
    slug,
    description: formData.description?.trim() || null,
    parent_id: formData.parent_id || null,
    icon: formData.icon || 'BookOpen',
    cover_image_path: formData.cover_image_path || null,
    display_order: Number(formData.display_order) || 0,
    is_active: Boolean(formData.is_active),
    created_by: creatorId || null,
    created_at: now,
    updated_at: now,
  };

  if (shouldUseSupabase()) {
    try {
      const response = await withTimeout(
        supabase.from('categories').insert(newCategory).select().single()
      );
      const { data, error } = response as any;
      if (!error && data) {
        // Also update local cache
        const local = getLocalCategories();
        local.push(data);
        saveLocalCategories(local);
        return data;
      }
    } catch (err: any) {
      console.warn('Supabase category creation failed, saving locally:', err);
    }
  }

  const local = getLocalCategories();
  // Check duplicate slug
  if (local.some((c) => c.slug === slug)) {
    throw new Error(`Category with slug "${slug}" already exists.`);
  }

  local.push(newCategory);
  saveLocalCategories(local);
  return newCategory;
};

export const updateCategory = async (
  id: string,
  updates: Partial<CategoryFormData>
): Promise<CategoryRecord> => {
  const now = new Date().toISOString();
  const local = getLocalCategories();
  const index = local.findIndex((c) => c.id === id);

  if (index === -1) {
    throw new Error(`Category with id "${id}" not found.`);
  }

  const existing = local[index];
  const slug = updates.slug
    ? updates.slug.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    : existing.slug;

  const updated: CategoryRecord = {
    ...existing,
    ...updates,
    slug,
    updated_at: now,
  };

  if (shouldUseSupabase()) {
    try {
      const { data, error } = await withTimeout(
        supabase.from('categories').update(updated).eq('id', id).select().single()
      ) as any;
      if (!error && data) {
        local[index] = data;
        saveLocalCategories(local);
        return data;
      }
    } catch {}
  }

  local[index] = updated;
  saveLocalCategories(local);
  return updated;
};

/**
 * Checks how many posts and subcategories are linked to a category before deletion.
 */
export const checkCategoryDeletionImpact = async (
  id: string
): Promise<{ linkedPostCount: number; subcategoryCount: number; categoryName: string }> => {
  const allCategories = getLocalCategories();
  const cat = allCategories.find((c) => c.id === id);
  const categoryName = cat?.name || 'Category';

  const subcategoryCount = allCategories.filter((c) => c.parent_id === id).length;

  const allPosts = getLocalPosts();
  const linkedPostCount = allPosts.filter(
    (p) =>
      p.category_id === id ||
      p.subcategory_id === id ||
      (cat && p.category.toLowerCase() === cat.name.toLowerCase()) ||
      (cat && p.subcategory && p.subcategory.toLowerCase() === cat.name.toLowerCase())
  ).length;

  return { linkedPostCount, subcategoryCount, categoryName };
};

export const deleteCategory = async (
  id: string,
  reassignCategoryId?: string
): Promise<void> => {
  const allCategories = getLocalCategories();
  const target = allCategories.find((c) => c.id === id);
  if (!target) throw new Error('Category not found');

  // Handle reassigning posts or subcategories
  if (reassignCategoryId) {
    const allPosts = getLocalPosts();
    const targetReassign = allCategories.find((c) => c.id === reassignCategoryId);
    const updatedPosts = allPosts.map((p) => {
      if (p.category_id === id) {
        return {
          ...p,
          category_id: reassignCategoryId,
          category: targetReassign?.name || p.category,
        };
      }
      return p;
    });
    localStorage.setItem('shankking94_published_posts', JSON.stringify(updatedPosts));
  }

  if (shouldUseSupabase()) {
    try {
      await withTimeout(supabase.from('categories').delete().eq('id', id));
    } catch {}
  }

  // Remove locally (and un-parent any children if deleting main category)
  const filtered = allCategories
    .filter((c) => c.id !== id)
    .map((c) => (c.parent_id === id ? { ...c, parent_id: null } : c));

  saveLocalCategories(filtered);
};

export const reorderCategories = async (
  orders: { id: string; display_order: number }[]
): Promise<void> => {
  const local = getLocalCategories();
  const orderMap = new Map(orders.map((o) => [o.id, o.display_order]));

  const updated = local.map((cat) => {
    if (orderMap.has(cat.id)) {
      return { ...cat, display_order: orderMap.get(cat.id)! };
    }
    return cat;
  });

  saveLocalCategories(updated);

  if (shouldUseSupabase()) {
    try {
      for (const item of orders) {
        await supabase
          .from('categories')
          .update({ display_order: item.display_order })
          .eq('id', item.id);
      }
    } catch {}
  }
};

/**
 * Return live statistics for the Admin Category Dashboard.
 */
export const getCategoryStats = async (): Promise<CategoryStats> => {
  const categories = await getCategories({ includeInactive: true });
  const publishedPosts = getLocalPosts().filter((p) => p.status === 'published' && !p.deleted_at);

  let totalCategories = 0;
  let totalSubcategories = 0;
  let activeCategories = 0;
  let inactiveCategories = 0;
  const articlesPerCategory: Record<string, number> = {};

  categories.forEach((cat) => {
    if (cat.parent_id === null) {
      totalCategories++;
    } else {
      totalSubcategories++;
    }

    if (cat.is_active) {
      activeCategories++;
    } else {
      inactiveCategories++;
    }

    articlesPerCategory[cat.name] = cat.article_count || 0;
  });

  return {
    totalCategories,
    totalSubcategories,
    activeCategories,
    inactiveCategories,
    totalPublishedArticles: publishedPosts.length,
    articlesPerCategory,
  };
};
