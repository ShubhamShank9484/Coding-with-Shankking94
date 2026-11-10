import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { CategoryRecord } from '@/types/category';
import { CategoryIcon } from './CategoryIcon';

interface CategoryCardProps {
  category: CategoryRecord;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({ category }) => {
  const count = category.article_count ?? 0;

  return (
    <Card
      variant="interactive"
      className="p-6 flex flex-col justify-between h-full group bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-brand/50 hover:shadow-lg transition-all duration-200 rounded-2xl overflow-hidden relative"
    >
      {/* Decorative accent top bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand via-brand/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="space-y-4">
        {/* Header: Icon + Article Count Pill */}
        <div className="flex items-center justify-between">
          <div className="w-12 h-12 rounded-xl bg-brand/10 text-brand flex items-center justify-center group-hover:scale-110 group-hover:bg-brand group-hover:text-white transition-all duration-200 shadow-xs">
            <CategoryIcon name={category.icon} className="w-6 h-6 stroke-[2]" />
          </div>

          <span className="text-[11px] font-bold font-mono px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center gap-1">
            <BookOpen className="w-3 h-3 text-brand" />
            <span>{count} {count === 1 ? 'Article' : 'Articles'}</span>
          </span>
        </div>

        {/* Title & Description */}
        <div className="space-y-1.5">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-brand transition-colors line-clamp-1">
            {category.name}
          </h3>
          {category.description && (
            <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
              {category.description}
            </p>
          )}
        </div>

        {/* Subcategories preview tags if available */}
        {category.subcategories && category.subcategories.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {category.subcategories.slice(0, 3).map((sub) => (
              <span
                key={sub.id}
                className="text-[10px] px-2 py-0.5 rounded-md bg-slate-50 dark:bg-slate-800/80 text-slate-500 border border-slate-200/60 dark:border-slate-700/60"
              >
                {sub.name}
              </span>
            ))}
            {category.subcategories.length > 3 && (
              <span className="text-[10px] text-slate-400 self-center">
                +{category.subcategories.length - 3} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer Explore Link */}
      <div className="pt-5 mt-auto border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between">
        <Link
          to={`/learn/categories/${category.slug}`}
          className="text-xs font-bold text-brand hover:text-brand-dark flex items-center gap-1.5 group-hover:translate-x-0.5 transition-transform"
        >
          <span>Explore Category</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </Card>
  );
};
