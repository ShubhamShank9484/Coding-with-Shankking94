import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, BookOpen, CheckSquare, ShieldCheck, Terminal } from 'lucide-react';
import { Button } from '@/components/common/Button';

export const HeroSection: React.FC = () => {
  return (
    <section className="relative pt-6 pb-16 md:pt-12 md:pb-24 overflow-hidden">
      {/* Decorative Background Glows */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-orange-500/10 dark:bg-orange-500/15 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="text-center max-w-4xl mx-auto space-y-6">
        {/* Eyebrow Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-100 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800/60 text-orange-800 dark:text-orange-300 text-xs sm:text-sm font-semibold shadow-sm">
          <Sparkles className="w-4 h-4 text-brand" />
          <span>Coding with Shankking94 • 100% Free AI Learning Platform</span>
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
          Learn to Code. <br className="hidden sm:inline" />
          <span className="text-brand">Generate Questions.</span> <br className="hidden sm:inline" />
          Practice & Excel.
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-lg md:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
          The ultimate companion for competitive coders, students, and engineers. Read curated programming guides, generate AI questions from study photos, and practice with our interactive arena.
        </p>

        {/* Call to Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-4">
          <Link to="/learn">
            <Button size="lg" variant="primary" leftIcon={<BookOpen className="w-5 h-5" />} rightIcon={<ArrowRight className="w-4 h-4" />}>
              Start Learning
            </Button>
          </Link>
          <Link to="/ai-generator">
            <Button size="lg" variant="secondary" leftIcon={<Sparkles className="w-5 h-5 text-brand" />}>
              Try AI Generator
            </Button>
          </Link>
          <Link to="/practice">
            <Button size="lg" variant="outline" leftIcon={<CheckSquare className="w-5 h-5" />}>
              Practice MCQs
            </Button>
          </Link>
        </div>

        {/* Feature Highlights Pills */}
        <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto text-left">
          <div className="flex items-center gap-2.5 p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shadow-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="font-medium text-slate-700 dark:text-slate-300">100% Free Tier</span>
          </div>
          <div className="flex items-center gap-2.5 p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shadow-sm">
            <Sparkles className="w-4 h-4 text-brand shrink-0" />
            <span className="font-medium text-slate-700 dark:text-slate-300">Shankking AI Agent</span>
          </div>
          <div className="flex items-center gap-2.5 p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shadow-sm">
            <Terminal className="w-4 h-4 text-blue-500 shrink-0" />
            <span className="font-medium text-slate-700 dark:text-slate-300">Online Compiler</span>
          </div>
          <div className="flex items-center gap-2.5 p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shadow-sm">
            <CheckSquare className="w-4 h-4 text-purple-500 shrink-0" />
            <span className="font-medium text-slate-700 dark:text-slate-300">90/10 Smart Revision</span>
          </div>
        </div>
      </div>
    </section>
  );
};
