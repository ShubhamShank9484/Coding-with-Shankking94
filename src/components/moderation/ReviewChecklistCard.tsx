// ============================================================================
// MODULE 9: Content Quality Checklist Component
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState } from 'react';
import {
  CheckSquare,
  CheckCircle2,
  FileText,
  Code,
  Image as ImageIcon,
  ShieldAlert,
} from 'lucide-react';
import { ChecklistItem, ChecklistCategory } from '@/types/moderation';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';

interface ReviewChecklistCardProps {
  items: ChecklistItem[];
  onToggleItem?: (key: string, isPassed: boolean) => Promise<void>;
  readOnly?: boolean;
}

export const ReviewChecklistCard: React.FC<ReviewChecklistCardProps> = ({
  items,
  onToggleItem,
  readOnly = false,
}) => {
  const [activeCategory, setActiveCategory] = useState<ChecklistCategory | 'all'>('all');

  const passedCount = items.filter((i) => i.is_passed).length;
  const totalCount = items.length;
  const percentage = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  const categories: { key: ChecklistCategory; label: string; icon: React.ReactNode }[] = [
    { key: 'article', label: 'Article Structure', icon: <FileText className="w-3.5 h-3.5 text-blue-500" /> },
    { key: 'code', label: 'Code Quality', icon: <Code className="w-3.5 h-3.5 text-emerald-500" /> },
    { key: 'image', label: 'Media & Layout', icon: <ImageIcon className="w-3.5 h-3.5 text-purple-500" /> },
    { key: 'safety', label: 'Safety & Trust', icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-500" /> },
  ];

  const filteredItems = activeCategory === 'all'
    ? items
    : items.filter((i) => i.category === activeCategory);

  const handleMarkAll = async (passed: boolean) => {
    if (!onToggleItem || readOnly) return;
    for (const item of items) {
      if (item.is_passed !== passed) {
        await onToggleItem(item.checklist_key, passed);
      }
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
      {/* Header & Progress */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
              <CheckSquare className="w-4 h-4" />
            </div>
            <div>
              <Heading as="h4" className="text-sm font-bold text-slate-900 dark:text-white">
                Editorial Quality Checklist
              </Heading>
              <p className="text-[11px] text-slate-500">
                16-point review standard for educational submissions
              </p>
            </div>
          </div>

          <Badge
            variant={percentage === 100 ? 'brand' : percentage >= 75 ? 'neutral' : 'warning'}
            size="md"
          >
            {passedCount} / {totalCount} Passed ({percentage}%)
          </Badge>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 rounded-full ${
              percentage === 100
                ? 'bg-emerald-500'
                : percentage >= 50
                ? 'bg-brand'
                : 'bg-amber-500'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* Category Pills & Bulk Helper */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
        <div className="flex flex-wrap gap-1.5 text-xs">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              activeCategory === 'all'
                ? 'bg-brand text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All Standards ({totalCount})
          </button>
          {categories.map((cat) => {
            const count = items.filter((i) => i.category === cat.key).length;
            const catPassed = items.filter((i) => i.category === cat.key && i.is_passed).length;
            return (
              <button
                key={cat.key}
                onClick={() => setActiveCategory(cat.key)}
                className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 transition-colors ${
                  activeCategory === cat.key
                    ? 'bg-brand text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
                <span className="text-[10px] opacity-80">({catPassed}/{count})</span>
              </button>
            );
          })}
        </div>

        {!readOnly && onToggleItem && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleMarkAll(true)}
              className="text-[11px] text-brand hover:underline font-semibold"
            >
              Pass All
            </button>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <button
              onClick={() => handleMarkAll(false)}
              className="text-[11px] text-slate-500 hover:underline"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      {/* Checklist Items Grid */}
      <div className="space-y-2">
        {filteredItems.map((item) => (
          <label
            key={item.id || item.checklist_key}
            className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
              item.is_passed
                ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                : 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800'
            } ${readOnly ? 'cursor-default' : 'cursor-pointer hover:border-brand/40'}`}
          >
            <input
              type="checkbox"
              checked={item.is_passed}
              disabled={readOnly}
              onChange={(e) => onToggleItem && onToggleItem(item.checklist_key, e.target.checked)}
              className="mt-0.5 w-4 h-4 text-brand rounded-sm border-slate-300 dark:border-slate-700 focus:ring-brand shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-semibold ${
                    item.is_passed
                      ? 'text-slate-900 dark:text-white line-through decoration-emerald-500 decoration-2'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.checklist_label}
                </span>
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">
                  {item.category}
                </span>
              </div>
            </div>
            {item.is_passed && (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            )}
          </label>
        ))}
      </div>
    </div>
  );
};
