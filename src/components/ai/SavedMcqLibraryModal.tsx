// ============================================================================
// MODULE 10: SAVED MCQ LIBRARY MODAL COMPONENT
// Coding with Shankking94 Educational Platform
// Browse student saved sets and public community practice sets
// ============================================================================

import React, { useState, useEffect } from 'react';
import {
  Bookmark,
  Globe,
  Play,
  X,
  FileQuestion,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { McqSetRecord } from '@/types/ai';
import { getStudentSavedSets, getPublicMcqSets, updateMcqSetPublication } from '@/services/aiService';
import { useAuth } from '@/hooks/useAuth';

interface SavedMcqLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadSet: (set: McqSetRecord) => void;
}

export const SavedMcqLibraryModal: React.FC<SavedMcqLibraryModalProps> = ({
  isOpen,
  onClose,
  onLoadSet,
}) => {
  const { user, isAdmin } = useAuth();
  const isTestAuth = typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true';
  const isTestAdmin = typeof window !== 'undefined' && localStorage.getItem('shankking94_test_role') === 'admin';
  const effectiveIsAdmin = isAdmin || isTestAdmin;
  const effectiveUserId = user?.id || (isTestAuth ? (isTestAdmin ? 'admin_test_uuid' : 'student_test_uuid') : undefined);

  const [activeTab, setActiveTab] = useState<'my_sets' | 'public_sets'>('my_sets');
  const [sets, setSets] = useState<McqSetRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'my_sets') {
        const studentSets = await getStudentSavedSets(effectiveIsAdmin ? undefined : effectiveUserId);
        setSets(studentSets);
      } else {
        const publicSets = await getPublicMcqSets();
        setSets(publicSets);
      }
    } catch (err) {
      console.error('Failed to load MCQ sets:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, activeTab, effectiveUserId]);

  if (!isOpen) return null;

  const handleTogglePublic = async (set: McqSetRecord) => {
    if (!effectiveIsAdmin) return;
    try {
      const updated = await updateMcqSetPublication(
        set.id,
        !set.is_public,
        !set.is_public ? 'approved' : 'pending',
        user?.email || 'admin@shankking94.com'
      );
      setSets((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } catch (err: any) {
      alert(`Publication update failed: ${err.message}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 space-y-5 max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
              <FileQuestion className="w-5 h-5 text-brand" />
            </div>
            <div>
              <Heading as="h3" className="text-base font-bold text-slate-900 dark:text-white">
                Saved MCQ Practice Library
              </Heading>
              <p className="text-xs text-slate-500 font-sans">
                Review your saved generated question sets or practice community sets
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/60 max-w-xs">
          <button
            onClick={() => setActiveTab('my_sets')}
            className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'my_sets'
                ? 'bg-white dark:bg-slate-900 text-brand shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {effectiveIsAdmin ? 'All Submissions' : 'My Saved Sets'}
          </button>
          <button
            onClick={() => setActiveTab('public_sets')}
            className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'public_sets'
                ? 'bg-white dark:bg-slate-900 text-brand shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Public Arena
          </button>
        </div>

        {/* List of sets */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading MCQ sets...</div>
          ) : sets.length === 0 ? (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <Bookmark className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
              <p className="text-xs font-semibold">No MCQ sets found in this view.</p>
              <p className="text-[11px] text-slate-500">
                Generate questions with the AI MCQ generator and click "Save MCQ Set" to build your repository.
              </p>
            </div>
          ) : (
            sets.map((set) => (
              <div
                key={set.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-brand/40 transition-all flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {set.title}
                    </span>
                    <Badge variant="brand" size="sm">
                      {set.difficulty}
                    </Badge>
                    {set.is_public && (
                      <Badge variant="success" size="sm">
                        <Globe className="w-3 h-3 mr-1" />
                        Public
                      </Badge>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-1">{set.description}</p>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                    <span>{set.subject}</span>
                    <span>•</span>
                    <span>{set.total_questions || set.questions?.length || 0} Questions</span>
                    <span>•</span>
                    <span>{new Date(set.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {effectiveIsAdmin && (
                    <Button
                      variant={set.is_public ? 'ghost' : 'outline'}
                      size="sm"
                      onClick={() => handleTogglePublic(set)}
                      title={set.is_public ? 'Make Private' : 'Publish Live to Public Arena'}
                    >
                      {set.is_public ? 'Unpublish' : 'Publish'}
                    </Button>
                  )}

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      onLoadSet(set);
                      onClose();
                    }}
                    leftIcon={<Play className="w-3.5 h-3.5" />}
                  >
                    Practice Quiz
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close Library
          </Button>
        </div>
      </div>
    </div>
  );
};
