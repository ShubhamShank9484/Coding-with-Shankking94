// ============================================================================
// MODULE 9: Report Public Article Modal Component
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState } from 'react';
import {
  AlertTriangle,
  Flag,
  X,
  CheckCircle2,
  ShieldAlert,
  LogIn,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Heading } from '@/components/common/Heading';
import { ArticleReportReason } from '@/types/moderation';
import { reportArticle } from '@/services/moderationService';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'react-router-dom';

interface ReportArticleModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: string;
  articleTitle: string;
}

export const REPORT_REASONS: { key: ArticleReportReason; label: string; description: string }[] = [
  { key: 'incorrect_info', label: 'Incorrect Information', description: 'Factually inaccurate explanation, logic, or algorithmic complexity.' },
  { key: 'broken_code', label: 'Broken or Buggy Code', description: 'Compilation errors, syntax mistakes, or unhandled exceptions.' },
  { key: 'broken_links', label: 'Broken Images or Links', description: 'Missing image assets, 404 links, or unreachable references.' },
  { key: 'spam', label: 'Spam or Promotional Content', description: 'Commercial advertisements, affiliate links, or unsolicited marketing.' },
  { key: 'copyright', label: 'Copyright or Plagiarism', description: 'Direct uncredited copy-paste from an external publication.' },
  { key: 'inappropriate', label: 'Inappropriate Content', description: 'Offensive language, abusive remarks, or policy violation.' },
  { key: 'other', label: 'Other Issue', description: 'Any other educational quality or formatting concern.' },
];

export const ReportArticleModal: React.FC<ReportArticleModalProps> = ({
  isOpen,
  onClose,
  postId,
  articleTitle,
}) => {
  const { user } = useAuth();
  const testProfile = typeof window !== 'undefined' && localStorage.getItem('shankking94_test_profile')
    ? (() => {
        try {
          return JSON.parse(localStorage.getItem('shankking94_test_profile')!);
        } catch {
          return null;
        }
      })()
    : null;
  const isTestAuth = typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true';
  const effectiveUser = user || (isTestAuth ? {
    id: testProfile?.id || 'student_test_uuid',
    email: testProfile?.email || 'scholar@student.com',
  } : null);

  const [selectedReason, setSelectedReason] = useState<ArticleReportReason>('incorrect_info');
  const [description, setDescription] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveUser) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await reportArticle(
        postId,
        effectiveUser.id,
        selectedReason,
        description,
        effectiveUser.email
      );
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setDescription('');
        onClose();
      }, 2500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
              <Flag className="w-4 h-4" />
            </div>
            <div>
              <Heading as="h3" className="text-base font-bold text-slate-900 dark:text-white">
                Report Article
              </Heading>
              <p className="text-xs text-slate-500 line-clamp-1">
                "{articleTitle}"
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Guest Guard: Prompt Sign-In */}
        {!effectiveUser ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <Heading as="h4" className="text-base font-bold text-slate-900 dark:text-white">
                Account Required to Report
              </Heading>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                To prevent spam and ensure educational integrity, please sign in with your student or educator account to submit an article report.
              </p>
            </div>
            <div className="pt-2 flex justify-center gap-3">
              <Link to="/login">
                <Button variant="primary" size="sm" leftIcon={<LogIn className="w-4 h-4" />}>
                  Sign In
                </Button>
              </Link>
              <Button variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </div>
        ) : submitted ? (
          /* Success Screen */
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <Heading as="h4" className="text-base font-bold text-slate-900 dark:text-white">
              Report Submitted for Moderation
            </Heading>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Thank you for keeping Coding with Shankking94 accurate. Our editorial moderation team will investigate your report promptly.
            </p>
          </div>
        ) : (
          /* Report Form */
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Reason for Reporting:
              </label>
              <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                {REPORT_REASONS.map((r) => (
                  <label
                    key={r.key}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      selectedReason === r.key
                        ? 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-slate-900 dark:text-white'
                        : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="reportReason"
                      value={r.key}
                      checked={selectedReason === r.key}
                      onChange={() => setSelectedReason(r.key)}
                      className="mt-0.5 text-rose-600 focus:ring-rose-500"
                    />
                    <div>
                      <div className="font-semibold">{r.label}</div>
                      <div className="text-[11px] text-slate-400 font-sans">{r.description}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Additional Details (Optional):
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Specific line number, error message, or explanation..."
                rows={3}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-sans focus:outline-hidden focus:ring-2 focus:ring-brand resize-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
              <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={submitting}
                leftIcon={<Flag className="w-3.5 h-3.5" />}
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
