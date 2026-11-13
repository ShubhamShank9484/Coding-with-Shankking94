// ============================================================================
// MODULE 10: COMPLETE AI LAB PAGE (/ai-lab)
// Coding with Shankking94 Educational Platform
// Consolidates AI Learning Assistant & AI Multimodal MCQ Generator
// ============================================================================

import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Sparkles,
  Bot,
  FileQuestion,
  Bookmark,
  Terminal,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { AiChatAssistant } from '@/components/ai/AiChatAssistant';
import { AiMcqGenerator } from '@/components/ai/AiMcqGenerator';
import { McqQuizPreview } from '@/components/ai/McqQuizPreview';
import { SavedMcqLibraryModal } from '@/components/ai/SavedMcqLibraryModal';
import { McqQuestion, McqSetRecord } from '@/types/ai';

type AiLabTab = 'assistant' | 'mcq';

export const AiLabPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Tab State
  const tabParam = searchParams.get('tab');
  const initialTab: AiLabTab = tabParam === 'mcq' ? 'mcq' : 'assistant';
  const [activeTab, setActiveTab] = useState<AiLabTab>(initialTab);

  // Sync tab with URL parameter
  useEffect(() => {
    const currentParam = searchParams.get('tab');
    if (currentParam === 'mcq' && activeTab !== 'mcq') {
      setActiveTab('mcq');
    } else if (currentParam === 'assistant' && activeTab !== 'assistant') {
      setActiveTab('assistant');
    }
  }, [searchParams]);

  const handleTabChange = (newTab: AiLabTab) => {
    setActiveTab(newTab);
    setSearchParams({ tab: newTab });
  };

  // Generated MCQ state
  const [generatedQuestions, setGeneratedQuestions] = useState<McqQuestion[] | null>(null);
  const [generationMeta, setGenerationMeta] = useState<{
    subject: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    sourceType: 'text' | 'image' | 'topic';
    provider: string;
  } | null>(null);

  // Saved Library Modal
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  const handleQuestionsGenerated = (
    questions: McqQuestion[],
    meta: {
      subject: string;
      difficulty: 'Easy' | 'Medium' | 'Hard';
      sourceType: 'text' | 'image' | 'topic';
      provider: string;
    }
  ) => {
    setGeneratedQuestions(questions);
    setGenerationMeta(meta);
  };

  const handleLoadSavedSet = (set: McqSetRecord) => {
    if (set.questions && set.questions.length > 0) {
      setGeneratedQuestions(set.questions);
      setGenerationMeta({
        subject: set.subject,
        difficulty: set.difficulty,
        sourceType: (set.source_type as any) || 'text',
        provider: 'Saved Repository',
      });
      setActiveTab('mcq');
      setSearchParams({ tab: 'mcq' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 py-6 px-4 sm:px-6 lg:px-8">
      {/* Top Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-brand/10 via-amber-500/10 to-transparent border border-brand/20 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="brand" size="md">
              <Sparkles className="w-3.5 h-3.5 mr-1" />
              Module 10: AI Intelligence Suite
            </Badge>
            <Badge variant="neutral" size="sm">
              Free Access
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsLibraryOpen(true)}
              leftIcon={<Bookmark className="w-3.5 h-3.5 text-brand" />}
            >
              Saved MCQ Library
            </Button>
            <Link to="/compiler">
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Terminal className="w-3.5 h-3.5 text-slate-500" />}
              >
                Compiler
              </Button>
            </Link>
          </div>
        </div>

        <Heading as="h1" className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white">
          Coding with Shankking94 <span className="text-brand">AI Lab</span>
        </Heading>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
          Accelerate your programming knowledge with our free conversational AI mentor and multimodal MCQ generator.
          Ask coding concepts, debug errors, generate study notes, or upload textbook photos to create interactive single-correct quizzes.
        </p>
      </div>

      {/* Main Tab Strip */}
      <div className="flex gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/60 max-w-md">
        <button
          onClick={() => handleTabChange('assistant')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'assistant'
              ? 'bg-white dark:bg-slate-900 text-brand shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>AI Assistant</span>
        </button>

        <button
          onClick={() => handleTabChange('mcq')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'mcq'
              ? 'bg-white dark:bg-slate-900 text-brand shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <FileQuestion className="w-4 h-4" />
          <span>AI MCQ Generator</span>
        </button>
      </div>

      {/* TAB 1: AI Chat Assistant */}
      {activeTab === 'assistant' && (
        <div className="animate-in fade-in">
          <AiChatAssistant />
        </div>
      )}

      {/* TAB 2: AI MCQ Generator & Practice Lab */}
      {activeTab === 'mcq' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Generator Form */}
          <AiMcqGenerator onQuestionsGenerated={handleQuestionsGenerated} />

          {/* Quiz Preview & Interactive Evaluation */}
          {generatedQuestions && generationMeta && (
            <div className="animate-in zoom-in-95">
              <McqQuizPreview
                questions={generatedQuestions}
                subject={generationMeta.subject}
                difficulty={generationMeta.difficulty}
                sourceType={generationMeta.sourceType}
                provider={generationMeta.provider}
                onRegenerate={() => {
                  setGeneratedQuestions(null);
                  window.scrollTo({ top: 300, behavior: 'smooth' });
                }}
                onQuestionsUpdated={(updated) => setGeneratedQuestions(updated)}
              />
            </div>
          )}
        </div>
      )}

      {/* Saved Library Modal */}
      <SavedMcqLibraryModal
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        onLoadSet={handleLoadSavedSet}
      />
    </div>
  );
};
