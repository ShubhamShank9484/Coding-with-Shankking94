import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Coffee, FileCode2, Binary, Cpu, Globe, FolderGit2 } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';

const iconMap: Record<string, React.ElementType> = {
  Coffee,
  FileCode2,
  Binary,
  Cpu,
  Globe,
  FolderGit2,
};

export const CategoryGrid: React.FC = () => {
  return (
    <section className="py-12 border-t border-slate-200/60 dark:border-slate-800/60">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
        <div>
          <Badge variant="brand" size="md" className="mb-2">Learning Hub</Badge>
          <Heading as="h2" className="text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Curated Subjects & Knowledge Hubs
          </Heading>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1">
            Structured study tracks covering language fundamentals, problem-solving, and computer science.
          </p>
        </div>
        <Link
          to="/learn"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-hover transition-colors shrink-0"
        >
          <span>View All Subjects</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {siteConfig.initialCategories.map((cat) => {
          const Icon = iconMap[cat.iconName] || Binary;
          return (
            <Link key={cat.id} to={`/learn?category=${cat.slug}`}>
              <Card variant="interactive" className="p-6 h-full flex flex-col justify-between group">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 text-brand flex items-center justify-center transition-colors group-hover:bg-brand group-hover:text-white">
                      <Icon className="w-5 h-5" />
                    </div>
                    {cat.articleCount && (
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {cat.articleCount}+ articles
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-brand transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {cat.description}
                  </p>
                </div>

                <div className="pt-4 mt-2 flex items-center justify-between text-xs font-semibold text-brand">
                  <span>Explore Topics</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
