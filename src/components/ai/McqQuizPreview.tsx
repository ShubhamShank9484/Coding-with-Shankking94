// ============================================================================
// MODULE 10: MCQ QUIZ PREVIEW & MANAGEMENT COMPONENT
// Coding with Shankking94 Educational Platform
// Interactive Quiz UI, Score Evaluation, Inline Question Editor & Set Saving
// ============================================================================

import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Edit3,
  Bookmark,
  RotateCcw,
  Award,
  ChevronDown,
  ChevronUp,
  Save,
  Globe,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { CodeBlock } from '@/components/common/CodeBlock';
import { McqQuestion } from '@/types/ai';
import { useAuth } from '@/hooks/useAuth';
import { saveMcqSet } from '@/services/aiService';

interface McqQuizPreviewProps {
  questions: McqQuestion[];
  subject: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  sourceType: 'text' | 'image' | 'topic';
  provider: string;
  onRegenerate: () => void;
  onQuestionsUpdated: (updated: McqQuestion[]) => void;
}

export const McqQuizPreview: React.FC<McqQuizPreviewProps> = ({
  questions,
  subject,
  difficulty,
  sourceType,
  provider,
  onRegenerate,
  onQuestionsUpdated,
}) => {
  const { user, isAuthenticated, isAdmin } = useAuth();

  const isTestAdmin = typeof window !== 'undefined' && localStorage.getItem('shankking94_test_role') === 'admin';
  const effectiveIsAdmin = isAdmin || isTestAdmin;

  // User quiz answers state: { [questionId]: 'A' | 'B' | 'C' | 'D' }
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [expandedExplanations, setExpandedExplanations] = useState<Record<string, boolean>>({});

  // Question Edit Modal State
  const [editingQuestionIndex, setEditingQuestionIndex] = useState<number | null>(null);
  const [editFormData, setEditFormData] = useState<McqQuestion | null>(null);

  // Save Modal State
  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [setTitle, setSetTitle] = useState(`${subject} Practice Quiz (${difficulty})`);
  const [setDescription, setSetDescription] = useState(`AI generated ${difficulty} questions for ${subject}.`);
  const [publishImmediately, setPublishImmediately] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);

  // Handle Option Click
  const handleSelectOption = (questionId: string, optionLabel: 'A' | 'B' | 'C' | 'D') => {
    if (isSubmitted) return; // Locked once submitted
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionLabel,
    }));
  };

  // Score Calculation
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = questions.filter(
    (q) => selectedAnswers[q.id] === q.correct_answer
  ).length;
  const scorePercentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  // Toggle explanation view
  const toggleExplanation = (questionId: string) => {
    setExpandedExplanations((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  // Open Edit Modal
  const handleOpenEdit = (index: number) => {
    setEditingQuestionIndex(index);
    setEditFormData({ ...questions[index] });
  };

  // Save Question Edit
  const handleSaveQuestionEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingQuestionIndex === null || !editFormData) return;

    const updated = [...questions];
    updated[editingQuestionIndex] = { ...editFormData };
    onQuestionsUpdated(updated);
    setEditingQuestionIndex(null);
    setEditFormData(null);
  };

  // Handle Save Set
  const handleConfirmSaveSet = async () => {
    const isCurrentlyAuth =
      isAuthenticated ||
      (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true');
    const isCurrentlyAdmin =
      isAdmin ||
      (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_role') === 'admin');
    const currentUserId =
      user?.id ||
      (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_profile')
        ? JSON.parse(localStorage.getItem('shankking94_test_profile') || '{}').id || 'student_test_uuid'
        : 'student_test_uuid');

    if (!isCurrentlyAuth) {
      alert('Please log in as a student to save this MCQ set to your profile.');
      return;
    }

    setIsSaving(true);
    try {
      await saveMcqSet(
        {
          title: setTitle,
          description: setDescription,
          subject,
          difficulty,
          source_type: sourceType,
          creator_id: currentUserId,
          is_public: publishImmediately && isCurrentlyAdmin,
        },
        questions,
        user?.email || 'student@shankking94.com'
      );

      setShowSaveModal(false);
      setSaveSuccessNotice(
        publishImmediately && isCurrentlyAdmin
          ? 'MCQ Set saved and published to Public Practice Library!'
          : 'MCQ Set successfully saved to your personal library!'
      );
      setTimeout(() => setSaveSuccessNotice(null), 5000);
    } catch (err: any) {
      alert(`Save failed: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Reset Quiz
  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setIsSubmitted(false);
    setExpandedExplanations({});
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl p-5 sm:p-7 space-y-6">
      {/* Quiz Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Heading as="h2" className="text-xl font-black text-slate-900 dark:text-white">
              {subject} MCQ Practice Set
            </Heading>
            <Badge variant="brand" size="sm">
              {difficulty}
            </Badge>
            <Badge variant="neutral" size="sm">
              {totalQuestions} Questions
            </Badge>
          </div>
          <p className="text-xs text-slate-500 font-sans mt-0.5">
            Generated via {provider} from {sourceType === 'image' ? 'Study Image' : 'Topic Text'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onRegenerate}
            leftIcon={<RotateCcw className="w-3.5 h-3.5 text-slate-400" />}
          >
            Regenerate
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              const isCurrentlyAuth =
                isAuthenticated ||
                (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true');
              if (!isCurrentlyAuth) {
                alert('Guest users can practice freely. Please sign in or register to save this set to your account!');
                return;
              }
              setShowSaveModal(true);
            }}
            leftIcon={<Save className="w-3.5 h-3.5" />}
            className="rounded-xl shadow-brand"
          >
            Save MCQ Set
          </Button>
        </div>
      </div>

      {/* Success Notice */}
      {saveSuccessNotice && (
        <div className="p-4 rounded-2xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 text-xs text-green-800 dark:text-green-300 flex items-center justify-between gap-2 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
            <span className="font-semibold">{saveSuccessNotice}</span>
          </div>
        </div>
      )}

      {/* Score Summary Card (When Submitted) */}
      {isSubmitted && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-brand/10 via-amber-500/10 to-transparent border-2 border-brand/30 space-y-3 animate-in zoom-in-95">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-brand text-white flex items-center justify-center font-black text-lg shadow-brand">
                <Award className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Quiz Completed! Score: {scorePercentage}%
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-sans">
                  You answered {correctCount} out of {totalQuestions} questions correctly.
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleResetQuiz}
              leftIcon={<RotateCcw className="w-3.5 h-3.5 text-brand" />}
            >
              Retake Quiz
            </Button>
          </div>
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-6">
        {questions.map((q, idx) => {
          const userAnswer = selectedAnswers[q.id];
          const isCorrect = isSubmitted && userAnswer === q.correct_answer;
          const isIncorrect = isSubmitted && userAnswer && userAnswer !== q.correct_answer;
          const isExplanationOpen = Boolean(expandedExplanations[q.id] || isSubmitted);

          return (
            <div
              key={q.id || idx}
              className={`p-5 rounded-2xl border transition-all space-y-4 ${
                isSubmitted
                  ? isCorrect
                    ? 'border-green-400 bg-green-50/20 dark:bg-green-950/10'
                    : isIncorrect
                    ? 'border-red-400 bg-red-50/20 dark:bg-red-950/10'
                    : 'border-slate-200 dark:border-slate-800'
                  : 'border-slate-200 dark:border-slate-800 hover:border-brand/40 bg-slate-50/50 dark:bg-slate-950/40'
              }`}
            >
              {/* Question Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center shrink-0">
                    Q{idx + 1}
                  </span>
                  <div className="space-y-1">
                    <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {q.question_text}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span>Difficulty: {q.difficulty}</span>
                    </div>
                  </div>
                </div>

                {/* Edit Button */}
                {!isSubmitted && (
                  <button
                    onClick={() => handleOpenEdit(idx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-brand hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Edit question text, options, or explanation"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Code Snippet if present */}
              {q.code_snippet && (
                <div className="pl-10">
                  <CodeBlock
                    code={q.code_snippet}
                    language={subject.toLowerCase().includes('java') ? 'java' : 'python'}
                  />
                </div>
              )}

              {/* Options Grid (A, B, C, D) */}
              <div className="grid grid-cols-1 gap-2.5 pl-0 sm:pl-10">
                {q.options.map((opt) => {
                  const isSelected = userAnswer === opt.label;
                  const isThisCorrect = isSubmitted && q.correct_answer === opt.label;
                  const isThisWrongChoice = isSubmitted && isSelected && !isThisCorrect;

                  let optionStyles = 'border-slate-200 dark:border-slate-700 hover:border-brand/60 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200';
                  if (isSelected && !isSubmitted) {
                    optionStyles = 'border-brand bg-brand/10 text-brand font-bold ring-2 ring-brand/30';
                  } else if (isThisCorrect) {
                    optionStyles = 'border-green-500 bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300 font-bold ring-2 ring-green-500/30';
                  } else if (isThisWrongChoice) {
                    optionStyles = 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 font-bold';
                  }

                  return (
                    <button
                      key={opt.label}
                      type="button"
                      disabled={isSubmitted}
                      onClick={() => handleSelectOption(q.id, opt.label)}
                      className={`w-full p-3 rounded-xl border text-left text-xs sm:text-sm font-sans flex items-center justify-between gap-3 transition-all ${optionStyles}`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                            isSelected || isThisCorrect
                              ? 'bg-brand text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {opt.label}
                        </span>
                        <span>{opt.text}</span>
                      </div>

                      {/* Status indicator on submitted */}
                      {isSubmitted && isThisCorrect && (
                        <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      )}
                      {isSubmitted && isThisWrongChoice && (
                        <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Explanation Accordion */}
              <div className="pl-0 sm:pl-10 pt-1">
                <button
                  type="button"
                  onClick={() => toggleExplanation(q.id)}
                  className="text-xs font-semibold text-brand flex items-center gap-1 hover:underline"
                >
                  <span>{isExplanationOpen ? 'Hide Explanation' : 'Show Explanation'}</span>
                  {isExplanationOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {isExplanationOpen && (
                  <div className="mt-2 p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-200 font-sans leading-relaxed animate-in fade-in">
                    <p className="font-bold mb-1">
                      Correct Answer: Option {q.correct_answer}
                    </p>
                    <p>{q.explanation}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quiz Submission Footer */}
      {!isSubmitted && (
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 font-sans">
            Answered {answeredCount} of {totalQuestions} questions
          </p>

          <Button
            variant="primary"
            size="md"
            onClick={() => setIsSubmitted(true)}
            disabled={answeredCount === 0}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
            className="px-6 rounded-2xl shadow-brand"
          >
            Submit Quiz for Evaluation
          </Button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 1. EDIT QUESTION MODAL */}
      {/* ===================================================================== */}
      {editingQuestionIndex !== null && editFormData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <Heading as="h3" className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-brand" />
                Edit Question #{editingQuestionIndex + 1}
              </Heading>
              <button
                onClick={() => setEditingQuestionIndex(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveQuestionEdit} className="space-y-4 font-sans text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Question Text:</label>
                <textarea
                  value={editFormData.question_text}
                  onChange={(e) => setEditFormData({ ...editFormData, question_text: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Code Snippet (Optional):</label>
                <textarea
                  value={editFormData.code_snippet || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, code_snippet: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl font-mono text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              {/* Options */}
              <div className="space-y-2">
                <label className="font-bold text-slate-700 dark:text-slate-300">Four Answer Options:</label>
                {editFormData.options.map((opt, oIdx) => (
                  <div key={opt.label} className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold flex items-center justify-center shrink-0">
                      {opt.label}
                    </span>
                    <input
                      type="text"
                      value={opt.text}
                      onChange={(e) => {
                        const newOpts = [...editFormData.options];
                        newOpts[oIdx] = { ...newOpts[oIdx], text: e.target.value };
                        setEditFormData({ ...editFormData, options: newOpts });
                      }}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                ))}
              </div>

              {/* Correct Answer & Difficulty */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Correct Option:</label>
                  <select
                    value={editFormData.correct_answer}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        correct_answer: e.target.value as 'A' | 'B' | 'C' | 'D',
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold text-brand"
                  >
                    <option value="A">Option A</option>
                    <option value="B">Option B</option>
                    <option value="C">Option C</option>
                    <option value="D">Option D</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Difficulty:</label>
                  <select
                    value={editFormData.difficulty}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        difficulty: e.target.value as 'Easy' | 'Medium' | 'Hard',
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Explanation:</label>
                <textarea
                  value={editFormData.explanation}
                  onChange={(e) => setEditFormData({ ...editFormData, explanation: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button variant="ghost" size="sm" type="button" onClick={() => setEditingQuestionIndex(null)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. SAVE MCQ SET MODAL */}
      {/* ===================================================================== */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
                <Save className="w-5 h-5 text-brand" />
              </div>
              <div>
                <Heading as="h3" className="text-base font-bold text-slate-900 dark:text-white">
                  Save MCQ Practice Set
                </Heading>
                <p className="text-xs text-slate-500 font-sans">
                  Save all {totalQuestions} questions to your personal practice repository
                </p>
              </div>
            </div>

            <div className="space-y-3 font-sans text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Set Title:</label>
                <input
                  type="text"
                  value={setTitle}
                  onChange={(e) => setSetTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-semibold"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Description / Topic Summary:</label>
                <textarea
                  value={setDescription}
                  onChange={(e) => setSetDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              {/* Admin Publish Live Option */}
              {effectiveIsAdmin && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-brand/5 border border-brand/20 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishImmediately}
                    onChange={(e) => setPublishImmediately(e.target.checked)}
                    className="mt-0.5 text-brand rounded-sm"
                  />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-brand" />
                      Publish to Community Practice Arena
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Admin permission: makes this set immediately available for public student practice.
                    </span>
                  </div>
                </label>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button variant="ghost" size="sm" onClick={() => setShowSaveModal(false)} disabled={isSaving}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmSaveSet}
                disabled={isSaving || !setTitle.trim()}
                leftIcon={<Bookmark className="w-3.5 h-3.5" />}
              >
                {isSaving ? 'Saving...' : 'Confirm & Save Set'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
