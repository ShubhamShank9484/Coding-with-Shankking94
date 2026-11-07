import React from 'react';
import { ShieldCheck, Sparkles, RefreshCw, Terminal, Palette, FileText } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';

export const FeaturesSection: React.FC = () => {
  const features = [
    {
      title: 'Strictly 100% Free Forever',
      description: 'Zero paywalls, zero paid API keys, and zero mandatory subscriptions. Designed purely around robust open-source stacks and free cloud tiers.',
      icon: ShieldCheck,
      color: 'text-emerald-500',
    },
    {
      title: 'Multi-Source AI Question Generator',
      description: 'Upload handwritten notes or textbook photos, paste code, or provide tutorial URLs. Our free Gemini AI agent parses concepts into original MCQs.',
      icon: Sparkles,
      color: 'text-brand',
    },
    {
      title: '90/10 Smart Spaced Revision',
      description: 'Tests dynamically mix 90% fresh questions with 10% previously attempted questions from your personal history to guarantee long-term retention.',
      icon: RefreshCw,
      color: 'text-blue-500',
    },
    {
      title: 'Dual Content Upload Engine',
      description: 'Choose between a Blogger-style CodeMirror 6 HTML editor or a structured Form editor for publishing coding solutions with time & space complexities.',
      icon: FileText,
      color: 'text-purple-500',
    },
    {
      title: 'Integrated OneCompiler Sandbox',
      description: 'Write, debug, and run Java, Python, C, C++, and JavaScript directly in your browser with our responsive dark-navy compiler interface.',
      icon: Terminal,
      color: 'text-amber-500',
    },
    {
      title: 'Appearance & Theme Engine',
      description: 'Personalize accent colors (Orange default, Yellow, Pink, Red, Blue, Green, Purple), button shapes, card styles, and persistent dark/light mode.',
      icon: Palette,
      color: 'text-pink-500',
    },
  ];

  return (
    <section className="py-12 border-t border-slate-200/60 dark:border-slate-800/60">
      <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
        <Badge variant="brand" size="md">Platform Capabilities</Badge>
        <Heading as="h2" className="text-2xl sm:text-3xl text-slate-900 dark:text-white">
          Engineered for Deep Learning & Performance
        </Heading>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Everything you need to master programming concepts, prepare for tech interviews, and test your skills.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((feat, index) => {
          const Icon = feat.icon;
          return (
            <Card key={index} variant="default" className="p-6 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <Icon className={`w-5 h-5 ${feat.color}`} />
                </div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {feat.title}
                </h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {feat.description}
              </p>
            </Card>
          );
        })}
      </div>
    </section>
  );
};
