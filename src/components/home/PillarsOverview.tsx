import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Sparkles, CheckSquare, ArrowRight } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';

export const PillarsOverview: React.FC = () => {
  const pillars = [
    {
      id: 'learn',
      title: '1. LEARN',
      badge: 'Knowledge Hub',
      subtitle: 'Coding, Theory & DSA',
      description: 'Explore comprehensive guides across Java, Python, C++, and CS fundamentals (Operating Systems, DBMS, Networks, OOP) with syntax-highlighted solutions.',
      features: ['Step-by-step approach & complexities', 'Multi-language code tabs', 'Interview preparation notes'],
      icon: BookOpen,
      href: '/learn',
      ctaText: 'Explore Learning Hub',
      borderHover: 'hover:border-orange-500/50',
    },
    {
      id: 'generate',
      title: '2. GENERATE',
      badge: 'Shankking AI Agent',
      subtitle: 'Photos, Notes & URLs to MCQs',
      description: 'Harness free online AI models to transform your study photos, textbook snippets, or web articles into high-yield MCQs, code-output puzzles, and structured Q&A.',
      features: ['Photo & image conceptual parsing', 'Strict 4-option schema validation', 'Zero paid keys or accounts required'],
      icon: Sparkles,
      href: '/ai-generator',
      ctaText: 'Generate Questions',
      borderHover: 'hover:border-amber-500/50',
    },
    {
      id: 'practice',
      title: '3. PRACTICE',
      badge: 'Arena & Revision',
      subtitle: 'MCQs, Compiler & Mistakes',
      description: 'Test your knowledge with timed quizzes, GATE/MCA placement filters, 90% new / 10% repeat revision algorithms, and run code directly in the embedded compiler.',
      features: ['Automated scoring & explanations', 'My Mistakes Notebook', 'Sandboxed OneCompiler embed'],
      icon: CheckSquare,
      href: '/practice',
      ctaText: 'Enter Practice Arena',
      borderHover: 'hover:border-red-500/50',
    },
  ];

  return (
    <section className="py-12 border-t border-slate-200/60 dark:border-slate-800/60">
      <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
        <Badge variant="brand" size="md">Core Pillars</Badge>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Three Engines in One Platform
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Seamlessly transition from studying theory to generating original challenges and practicing under exam conditions.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <Card
              key={pillar.id}
              variant="interactive"
              className={`p-6 flex flex-col justify-between group relative overflow-hidden ${pillar.borderHover}`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-brand flex items-center justify-center transition-transform group-hover:scale-110">
                    <Icon className="w-6 h-6" />
                  </div>
                  <Badge variant="brand" size="sm">{pillar.badge}</Badge>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand">
                    {pillar.title}
                  </h3>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {pillar.subtitle}
                  </h4>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {pillar.description}
                </p>

                <ul className="space-y-2 pt-2 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80">
                  {pillar.features.map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6 mt-4">
                <Link
                  to={pillar.href}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-hover transition-colors group-hover:translate-x-1 duration-150"
                >
                  <span>{pillar.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
};
