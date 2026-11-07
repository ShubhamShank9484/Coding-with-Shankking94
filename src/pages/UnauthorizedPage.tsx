import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Home, LayoutDashboard } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { useAuth } from '@/hooks/useAuth';

export const UnauthorizedPage: React.FC = () => {
  const { role } = useAuth();

  return (
    <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 flex items-center justify-center mx-auto shadow-sm">
        <ShieldAlert className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <Badge variant="warning" size="md">403 Access Denied</Badge>
        <Heading as="h1" className="text-3xl text-slate-900 dark:text-white">
          Administrator Access Required
        </Heading>
        <p className="text-slate-600 dark:text-slate-400 text-sm max-w-md mx-auto leading-relaxed">
          You are currently signed in with a <strong className="text-slate-900 dark:text-slate-200 capitalize">{role}</strong> account. The requested area is strictly reserved for the website owner and authorized administrators.
        </p>
      </div>

      <Card variant="subtle" className="p-5 text-left text-xs text-slate-600 dark:text-slate-400 space-y-2 max-w-md mx-auto">
        <span className="font-bold text-slate-800 dark:text-slate-200 block uppercase tracking-wider text-[11px]">
          Security Policy
        </span>
        <p className="leading-relaxed">
          In accordance with the <strong>Coding with Shankking94</strong> security model, administrative privileges cannot be self-assigned through public registration.
        </p>
      </Card>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link to="/dashboard">
          <Button variant="primary" size="md" leftIcon={<LayoutDashboard className="w-4 h-4" />}>
            Go to Student Dashboard
          </Button>
        </Link>
        <Link to="/">
          <Button variant="outline" size="md" leftIcon={<Home className="w-4 h-4" />}>
            Return to Homepage
          </Button>
        </Link>
      </div>
    </div>
  );
};
