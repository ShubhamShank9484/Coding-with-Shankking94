import React from 'react';
import { Link } from 'react-router-dom';
import { Code2, ExternalLink, Heart, Sparkles, Terminal, BookOpen, ShieldCheck } from 'lucide-react';
import { siteConfig } from '@/config/site';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors duration-200 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-12">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand flex items-center justify-center text-white shadow-brand">
                <Code2 className="w-5 h-5 stroke-[2.2]" />
              </div>
              <span className="font-extrabold text-lg text-slate-900 dark:text-white">
                Coding with <span className="text-brand">Shankking94</span>
              </span>
            </Link>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm leading-relaxed">
              Empowering students, developers, and competitive coders with free, high-quality programming tutorials, AI-driven question generation, and interactive MCQ practice.
            </p>
            <div className="flex items-center gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Strictly Free-Tier & Open Source • Zero Paid Subscriptions</span>
            </div>
            <div className="pt-2">
              <a
                href={siteConfig.bloggerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline"
              >
                <span>Visit original Blogger archive ({siteConfig.bloggerUrl.replace('https://', '').replace('/', '')})</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Learn Column */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-200 mb-3 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-brand" />
              <span>Learn Coding</span>
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/learn" className="hover:text-brand transition-colors">Core Java & OOP</Link></li>
              <li><Link to="/learn" className="hover:text-brand transition-colors">Python Masterclass</Link></li>
              <li><Link to="/learn" className="hover:text-brand transition-colors">Data Structures & Algo</Link></li>
              <li><Link to="/learn" className="hover:text-brand transition-colors">CS Theory (OS, DBMS, CN)</Link></li>
              <li><Link to="/learn" className="hover:text-brand transition-colors">Web Development</Link></li>
            </ul>
          </div>

          {/* Practice & AI Column */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-200 mb-3 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand" />
              <span>AI & Practice</span>
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/ai-generator" className="hover:text-brand transition-colors">AI Question Generator</Link></li>
              <li><Link to="/practice" className="hover:text-brand transition-colors">MCQ Practice Arena</Link></li>
              <li><Link to="/compiler" className="hover:text-brand transition-colors">Online Compiler</Link></li>
              <li><Link to="/projects" className="hover:text-brand transition-colors">Project Ideas</Link></li>
              <li><Link to="/practice" className="hover:text-brand transition-colors">Placement & GATE MCQs</Link></li>
            </ul>
          </div>

          {/* Platform Settings & Resources */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-200 mb-3 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-brand" />
              <span>Preferences</span>
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/settings" className="hover:text-brand transition-colors">Appearance & Themes</Link></li>
              <li><Link to="/settings" className="hover:text-brand transition-colors">Orange Theme Default</Link></li>
              <li><Link to="/settings" className="hover:text-brand transition-colors">Dark / Light Mode</Link></li>
              <li><Link to="/learn" className="hover:text-brand transition-colors">Study Notes</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} Coding with Shankking94. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Built with <Heart className="w-3.5 h-3.5 text-red-500 fill-current" /> for coders and learners everywhere.
          </p>
        </div>
      </div>
    </footer>
  );
};
