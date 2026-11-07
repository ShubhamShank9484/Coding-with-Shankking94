import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Eye, Code2 } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';

export const RecentArticles: React.FC = () => {
  const articles = [
    {
      id: 'two-sum-problem',
      title: 'Two Sum Problem: Optimal Hash Map Approach in Java & Python',
      category: 'Data Structures',
      difficulty: 'Easy' as const,
      summary: 'Detailed step-by-step breakdown of the classic array problem, from naive O(n²) brute force to single-pass O(n) hash table solution with memory analysis.',
      tags: ['Arrays', 'Hash Table', 'Java', 'Python'],
      readingTime: '5 min read',
      views: 1420,
      slug: 'two-sum-optimal-approach',
    },
    {
      id: 'java-gc-memory-model',
      title: 'Java Memory Management: Heap, Stack & Garbage Collectors in Depth',
      category: 'Java Programming',
      difficulty: 'Medium' as const,
      summary: 'Understand Eden space, Survivor spaces, Tenured generation, G1, and ZGC algorithms with visual memory architecture diagrams.',
      tags: ['Java', 'JVM', 'Memory', 'Interview Prep'],
      readingTime: '8 min read',
      views: 980,
      slug: 'java-memory-heap-stack-gc',
    },
    {
      id: 'binary-tree-traversals',
      title: 'Binary Tree Traversals: Recursive vs Iterative Solutions (C++ & Python)',
      category: 'Algorithms',
      difficulty: 'Medium' as const,
      summary: 'Complete implementations of Inorder, Preorder, Postorder and Level-Order traversals using call-stacks and explicit Queues.',
      tags: ['Trees', 'Recursion', 'BFS', 'DFS'],
      readingTime: '7 min read',
      views: 1150,
      slug: 'binary-tree-traversals-recursive-iterative',
    },
    {
      id: 'dbms-acid-concurrency',
      title: 'DBMS ACID Properties, Concurrency Anomalies & Two-Phase Locking',
      category: 'CS Theory',
      difficulty: 'Hard' as const,
      summary: 'Core database theory: Dirty reads, non-repeatable reads, phantom reads, and how strict 2PL prevents conflicts in production DBMS.',
      tags: ['DBMS', 'Transactions', 'ACID', 'GATE CS'],
      readingTime: '10 min read',
      views: 890,
      slug: 'dbms-acid-concurrency-locking',
    },
  ];

  const getDifficultyBadge = (diff: 'Easy' | 'Medium' | 'Hard') => {
    switch (diff) {
      case 'Easy':
        return <Badge variant="success" size="sm">Easy</Badge>;
      case 'Medium':
        return <Badge variant="warning" size="sm">Medium</Badge>;
      case 'Hard':
        return <Badge variant="brand" size="sm">Hard</Badge>;
    }
  };

  return (
    <section className="py-12 border-t border-slate-200/60 dark:border-slate-800/60">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
        <div>
          <Badge variant="brand" size="md" className="mb-2">Recent Publications</Badge>
          <Heading as="h2" className="text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Latest Coding Problems & Study Guides
          </Heading>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1">
            Hand-crafted tutorials with full source code, complexities, and interview talking points.
          </p>
        </div>
        <Link
          to="/learn"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-hover transition-colors shrink-0"
        >
          <span>Browse All Articles</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {articles.map((item) => (
          <Link key={item.id} to={`/learn/${item.slug}`}>
            <Card variant="interactive" className="p-6 h-full flex flex-col justify-between group">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-brand uppercase tracking-wider">
                      {item.category}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">•</span>
                    {getDifficultyBadge(item.difficulty)}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {item.readingTime}
                    </span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      {item.views}
                    </span>
                  </div>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-brand transition-colors line-clamp-2">
                  {item.title}
                </h3>

                <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                  {item.summary}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-brand">
                <span className="flex items-center gap-1">
                  <Code2 className="w-3.5 h-3.5" />
                  Read Full Solution
                </span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
};
