import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Heading } from '@/components/common/Heading';

interface PlaceholderPageProps {
  title: string;
  moduleNumber: number;
  description: string;
  icon?: React.ReactNode;
}

export const PlaceholderPage: React.FC<PlaceholderPageProps> = ({
  title,
  moduleNumber,
  description,
  icon,
}) => {
  return (
    <div className="py-12 max-w-2xl mx-auto text-center space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-brand-light dark:bg-brand-dark-surface text-brand flex items-center justify-center mx-auto shadow-sm">
        {icon}
      </div>

      <div className="space-y-2">
        <Badge variant="brand" size="md">Module {moduleNumber} • Scheduled in Roadmap</Badge>
        <Heading as="h1" className="text-3xl text-slate-900 dark:text-white">
          {title}
        </Heading>
        <p className="text-slate-600 dark:text-slate-400 text-base max-w-lg mx-auto">
          {description}
        </p>
      </div>

      <Card variant="subtle" className="p-6 text-left max-w-md mx-auto space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <Clock className="w-4 h-4 text-brand" />
          <span>Implementation Protocol</span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          In accordance with the <strong>Master Project Workflow</strong>, modules are engineered and validated step by step. Currently, <strong>Module 2 (Theme System)</strong> is active.
        </p>
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="w-4 h-4" />
          <span>100% Free-Tier Architecture Guaranteed</span>
        </div>
      </Card>

      <div className="pt-4">
        <Link to="/">
          <Button variant="outline" size="md" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Homepage
          </Button>
        </Link>
      </div>
    </div>
  );
};
