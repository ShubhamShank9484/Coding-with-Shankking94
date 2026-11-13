// ============================================================================
// MODULE 10: AI MCQ GENERATOR FORM COMPONENT
// Coding with Shankking94 Educational Platform
// Supports Text-based & Image-based (Study Photograph) MCQ Generation
// ============================================================================

import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Upload,
  FileText,
  Image as ImageIcon,
  X,
  AlertTriangle,
  CheckCircle2,
  Cpu,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { AiProviderType, McqQuestion, GenerateMcqOptions } from '@/types/ai';
import { generateMcqs, fileToBase64 } from '@/services/aiService';

interface AiMcqGeneratorProps {
  onQuestionsGenerated: (
    questions: McqQuestion[],
    metadata: {
      subject: string;
      difficulty: 'Easy' | 'Medium' | 'Hard';
      sourceType: 'text' | 'image' | 'topic';
      provider: string;
    }
  ) => void;
}

const SUBJECTS = [
  'Java',
  'Python',
  'C++',
  'C Programming',
  'JavaScript',
  'SQL & Databases',
  'Data Structures',
  'Algorithms',
  'Operating Systems',
  'Computer Networks',
];

export const AiMcqGenerator: React.FC<AiMcqGeneratorProps> = ({ onQuestionsGenerated }) => {
  const [activeTab, setActiveTab] = useState<'text' | 'image'>('text');

  // Text inputs
  const [inputText, setInputText] = useState('');
  const [topicName, setTopicName] = useState('');

  // Image inputs
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');

  // Generation settings
  const [subject, setSubject] = useState('Java');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [provider, setProvider] = useState<AiProviderType>('gemini');

  // Execution states
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // File selection handler
  const handleFileSelect = async (file: File) => {
    setErrorMsg(null);
    try {
      const { base64, mimeType } = await fileToBase64(file);
      setImageFile(file);
      setImageBase64(base64);
      setImageMimeType(mimeType);

      // Create preview object URL
      const url = URL.createObjectURL(file);
      setImagePreviewUrl(url);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to read image file.');
      setImageFile(null);
      setImagePreviewUrl(null);
      setImageBase64(null);
    }
  };

  const handleClearImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl(null);
    setImageBase64(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (activeTab === 'image' && !imageBase64) {
      setErrorMsg('Please upload a clear photograph of your study notes or textbook page.');
      return;
    }

    const effectiveText = (inputText || topicName).trim();
    if (activeTab === 'text' && effectiveText.length < 3) {
      setErrorMsg('Please enter a topic name or paste study material notes to generate questions.');
      return;
    }

    setIsGenerating(true);

    try {
      const options: GenerateMcqOptions = {
        source_type: activeTab === 'image' ? 'image' : topicName ? 'topic' : 'text',
        text: effectiveText,
        image_base64: imageBase64 || undefined,
        image_mime_type: imageMimeType,
        subject,
        difficulty,
        question_count: questionCount,
        provider,
      };

      const result = await generateMcqs(options);

      if (result.questions.length === 0) {
        throw new Error('No valid questions could be generated. Please ensure your material is clear.');
      }

      onQuestionsGenerated(result.questions, {
        subject,
        difficulty,
        sourceType: activeTab === 'image' ? 'image' : 'text',
        provider: result.provider,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl p-5 sm:p-7 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center font-bold">
            <Cpu className="w-5 h-5 text-brand" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <Heading as="h2" className="text-lg font-black text-slate-900 dark:text-white">
                AI MCQ Generator
              </Heading>
              <Badge variant="brand" size="sm">
                Vision & Text
              </Badge>
            </div>
            <p className="text-xs text-slate-500 font-sans">
              Convert study notes or book photographs into verified single-correct practice quizzes
            </p>
          </div>
        </div>

        {/* Provider Tag */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl font-mono">
          <span>AI Engine:</span>
          <span className="font-bold text-brand uppercase">{provider}</span>
        </div>
      </div>

      {/* Input Method Tabs */}
      <div className="flex gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/60 max-w-md">
        <button
          type="button"
          onClick={() => setActiveTab('text')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'text'
              ? 'bg-white dark:bg-slate-900 text-brand shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Text & Topic Input</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('image')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'image'
              ? 'bg-white dark:bg-slate-900 text-brand shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Book / Note Photo (Vision)</span>
        </button>
      </div>

      {/* Form Content */}
      <form onSubmit={handleGenerate} className="space-y-5">
        {/* TAB 1: Text / Topic Input */}
        {activeTab === 'text' && (
          <div className="space-y-4 animate-in fade-in">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                Enter Topic or Key Concepts:
              </label>
              <input
                type="text"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="e.g. Dijkstra Shortest Path, Binary Search Trees, Java Multithreading..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-brand font-sans"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Or Paste Study Notes / Article Text (Optional):</span>
                <span className="text-[11px] text-slate-400 font-normal">
                  {inputText.length} characters
                </span>
              </label>
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Paste code snippets, lecture notes, textbook paragraphs, or syllabus bullet points..."
                rows={4}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-brand font-sans resize-none"
              />
            </div>
          </div>
        )}

        {/* TAB 2: Image / Vision Upload */}
        {activeTab === 'image' && (
          <div className="space-y-3 animate-in fade-in">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-brand" />
              Upload Study Page / Textbook Photograph:
            </label>

            {!imagePreviewUrl ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleFileSelect(e.dataTransfer.files[0]);
                  }
                }}
                className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand rounded-2xl p-8 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-800/40 space-y-2 group"
              >
                <div className="w-12 h-12 rounded-full bg-brand/10 text-brand mx-auto flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
                  Click to upload or drag & drop textbook photograph
                </p>
                <p className="text-[11px] text-slate-500 font-sans">
                  Supported formats: JPEG, PNG, WebP (Max size: 5MB)
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-4">
                <img
                  src={imagePreviewUrl}
                  alt="Study Upload Preview"
                  className="w-24 h-24 object-cover rounded-xl border border-slate-200 dark:border-slate-600 shadow-xs"
                />
                <div className="flex-1 min-w-[200px] space-y-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {imageFile?.name}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Size: {((imageFile?.size || 0) / 1024).toFixed(1)} KB • Type: {imageFile?.type}
                  </p>
                  <Badge variant="success" size="sm">
                    Ready for Vision Analysis
                  </Badge>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearImage}
                  leftIcon={<X className="w-3.5 h-3.5 text-red-500" />}
                >
                  Remove
                </Button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileSelect(e.target.files[0]);
                }
              }}
              className="hidden"
            />
          </div>
        )}

        {/* Generation Settings Grid */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Subject */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
              Subject / Technology:
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 shadow-xs"
            >
              {SUBJECTS.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
              Difficulty Level:
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 shadow-xs"
            >
              <option value="Easy">Easy (Fundamentals)</option>
              <option value="Medium">Medium (Application & Logic)</option>
              <option value="Hard">Hard (Edge Cases & Tricky)</option>
            </select>
          </div>

          {/* Question Count */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
              Number of Questions:
            </label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 shadow-xs"
            >
              <option value={3}>3 Questions (Quick Quiz)</option>
              <option value={5}>5 Questions (Standard)</option>
              <option value={10}>10 Questions (Comprehensive)</option>
            </select>
          </div>

          {/* Provider */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
              AI Provider Engine:
            </label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as AiProviderType)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 shadow-xs"
            >
              <option value="gemini">Google Gemini 1.5 Flash (Free Tier)</option>
              <option value="openai">OpenAI GPT-4o-mini</option>
              <option value="claude">Anthropic Claude 3.5 Haiku</option>
            </select>
          </div>
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Action Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="text-xs text-slate-500 font-sans flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            Generates 4-option single-correct questions with detailed explanations
          </p>

          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={isGenerating}
            leftIcon={<Sparkles className="w-4 h-4" />}
            className="px-6 rounded-2xl shadow-brand"
          >
            {isGenerating ? 'Analyzing Material & Generating...' : `Generate ${questionCount} MCQs with AI`}
          </Button>
        </div>
      </form>
    </div>
  );
};
