// ============================================================================
// MODULE 10: AI LEARNING ASSISTANT COMPONENT
// Coding with Shankking94 Educational Platform
// Public Chat, Code Explainer, Debugger & Theory Notes Generator
// ============================================================================

import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Trash2,
  Copy,
  Check,
  RotateCcw,
  Code2,
  Bug,
  BookOpen,
  HelpCircle,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { AiChatMessage, AiAssistantMode, AiProviderType } from '@/types/ai';
import { chatWithAi } from '@/services/aiService';

const TECHNOLOGIES = [
  'Java',
  'Python',
  'C++',
  'C',
  'JavaScript',
  'SQL',
  'Data Structures & Algorithms',
  'System Design',
];

const PROMPT_MODES: Array<{
  id: AiAssistantMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}> = [
  { id: 'general', label: 'Ask Question', icon: HelpCircle, description: 'General programming assistance' },
  { id: 'explain_concept', label: 'Explain Concept', icon: BookOpen, description: 'Beginner-friendly breakdown' },
  { id: 'explain_code', label: 'Explain Code', icon: Code2, description: 'Line-by-line code explanation' },
  { id: 'debug_code', label: 'Debug Code', icon: Bug, description: 'Identify bugs and suggest fixes' },
  { id: 'theory_notes', label: 'Theory Notes', icon: FileText, description: 'Concise interview & exam notes' },
];

export const AiChatAssistant: React.FC = () => {
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hello! I am your **Coding with Shankking94 AI Learning Assistant**.

I am ready to help you with **Java, Python, C++, DSA, SQL**, and computer science fundamentals.

Ask me any concept, paste code to explain or debug, or select a quick topic below!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [activeMode, setActiveMode] = useState<AiAssistantMode>('general');
  const [selectedTech, setSelectedTech] = useState<string>('Java');
  const [provider, setProvider] = useState<AiProviderType>('gemini');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = (customPrompt || inputPrompt).trim();
    if (!textToSend || isLoading) return;

    setErrorMessage(null);
    const userMessage: AiChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mode: activeMode,
      technology: selectedTech,
    };

    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    setInputPrompt('');
    setIsLoading(true);

    try {
      // Build conversation turns for AI
      const apiMessages = newHistory
        .filter((m) => m.id !== 'welcome' && !m.isError)
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        }));

      const res = await chatWithAi(apiMessages, activeMode, selectedTech, provider);

      const aiReplyMessage: AiChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mode: activeMode,
        technology: selectedTech,
        provider,
      };

      setMessages((prev) => [...prev, aiReplyMessage]);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to get response from AI assistant.');
      const errMessage: AiChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ **Error:** ${err.message || 'Service temporarily unavailable. Please try again or check provider setup.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true,
      };
      setMessages((prev) => [...prev, errMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = () => {
    if (confirm('Clear message history for this session?')) {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: 'Session cleared. What programming topic or code would you like to explore next?',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setErrorMessage(null);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRetry = () => {
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUserMessage) {
      handleSendMessage(lastUserMessage.content);
    }
  };

  return (
    <div className="flex flex-col h-[750px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
      {/* Top Header & Settings Strip */}
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center font-bold">
            <Sparkles className="w-5 h-5 text-brand" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                AI Learning Assistant
              </h2>
              <Badge variant="brand" size="sm">
                Public Lab
              </Badge>
            </div>
            <p className="text-xs text-slate-500 font-sans">
              Free conversational coding mentor for Java, Python, C++, DSA & SQL
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Technology dropdown */}
          <select
            value={selectedTech}
            onChange={(e) => setSelectedTech(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 shadow-xs focus:ring-2 focus:ring-brand"
            aria-label="Select Target Technology"
          >
            {TECHNOLOGIES.map((tech) => (
              <option key={tech} value={tech}>
                {tech}
              </option>
            ))}
          </select>

          {/* Provider selector */}
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as AiProviderType)}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 shadow-xs focus:ring-2 focus:ring-brand"
            aria-label="Select AI Provider"
          >
            <option value="gemini">Google Gemini (Free Tier)</option>
            <option value="openai">OpenAI (GPT-4o-mini)</option>
            <option value="claude">Anthropic Claude</option>
          </select>

          {/* Clear Session */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearChat}
            leftIcon={<Trash2 className="w-3.5 h-3.5 text-slate-400" />}
            title="Clear Chat Session"
          >
            Clear
          </Button>
        </div>
      </div>

      {/* Mode Action Shortcuts */}
      <div className="px-4 py-2.5 bg-slate-100/60 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800 flex overflow-x-auto gap-1.5 text-xs">
        {PROMPT_MODES.map((mode) => {
          const Icon = mode.icon;
          const isActive = activeMode === mode.id;
          return (
            <button
              key={mode.id}
              onClick={() => setActiveMode(mode.id)}
              className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-brand text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:border-brand border border-slate-200 dark:border-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{mode.label}</span>
            </button>
          );
        })}
      </div>

      {/* Chat Messages Log */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 font-sans text-sm">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isUser
                    ? 'bg-brand text-white'
                    : msg.isError
                    ? 'bg-red-100 text-red-600 dark:bg-red-950/50'
                    : 'bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`p-4 rounded-2xl space-y-2 relative group max-w-full ${
                  isUser
                    ? 'bg-brand text-white rounded-tr-none'
                    : msg.isError
                    ? 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50 rounded-tl-none'
                    : 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 rounded-tl-none border border-slate-200/80 dark:border-slate-700/80'
                }`}
              >
                {/* Meta details */}
                <div className="flex items-center justify-between gap-4 text-[11px] opacity-70">
                  <span className="font-semibold">
                    {isUser ? 'You' : `Shankking AI (${msg.technology || selectedTech})`}
                  </span>
                  <span>{msg.timestamp}</span>
                </div>

                {/* Message Content Render */}
                <div className="whitespace-pre-wrap leading-relaxed prose prose-sm dark:prose-invert max-w-none">
                  {msg.content}
                </div>

                {/* Message Action bar */}
                {!isUser && !msg.isError && (
                  <div className="pt-2 flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3.5 h-3.5 text-green-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex gap-3 mr-auto max-w-md animate-in fade-in">
            <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 rounded-tl-none border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <div className="flex gap-1.5 items-center">
                <span className="w-2 h-2 rounded-full bg-brand animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-brand animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-brand animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-xs text-slate-500 font-sans ml-1">
                Thinking in {selectedTech}...
              </span>
            </div>
          </div>
        )}

        {/* Error Retry Strip */}
        {errorMessage && !isLoading && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetry}
              leftIcon={<RotateCcw className="w-3 h-3 text-brand" />}
            >
              Retry
            </Button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Box Footer */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
        <div className="space-y-2">
          {/* Quick topic suggestion pills */}
          <div className="flex overflow-x-auto gap-2 pb-1 text-xs">
            {[
              'Explain Dijkstra Algorithm',
              'Difference between equals() and == in Java',
              'How does Python GIL work?',
              'Explain SQL Indexes & B-Trees',
              'Debug: ArrayIndexOutOfBoundsException',
            ].map((quick) => (
              <button
                key={quick}
                onClick={() => handleSendMessage(quick)}
                className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-brand hover:text-brand whitespace-nowrap transition-colors"
              >
                {quick}
              </button>
            ))}
          </div>

          <div className="relative flex items-end gap-2">
            <textarea
              ref={textareaRef}
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Ask a question or paste code in ${selectedTech} (${PROMPT_MODES.find((m) => m.id === activeMode)?.label} mode)... [Shift+Enter for newline]`}
              rows={2}
              className="flex-1 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand resize-none text-xs sm:text-sm font-sans"
              disabled={isLoading}
            />
            <Button
              variant="primary"
              size="md"
              onClick={() => handleSendMessage()}
              disabled={!inputPrompt.trim() || isLoading}
              className="h-[46px] px-5 rounded-2xl"
              leftIcon={<Send className="w-4 h-4" />}
            >
              Send
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
