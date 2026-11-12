// ============================================================================
// MODULE 8: Dedicated Online Compiler Page (/compiler)
// Coding with Shankking94 Educational Platform
// Provider: OneCompiler Official Free Embed Editor
// ============================================================================

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Terminal,
  RotateCcw,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  HelpCircle,
  Trash2,
  Sparkles,
  ExternalLink,
  Search,
  Code2,
  ChevronDown,
  CheckCircle2,
  BookOpen,
  X,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { useAuth } from '@/hooks/useAuth';
import { OneCompilerEmbed } from '@/components/compiler/OneCompilerEmbed';
import {
  FEATURED_LANGUAGES,
  ALL_COMPILER_LANGUAGES,
  getLanguageConfig,
  normalizeLanguageId,
} from '@/config/compilerLanguages';
import {
  retrieveAndClearCompilerHandoff,
  saveUserWorkspace,
  getUserWorkspace,
  clearUserWorkspace,
  ONECOMPILER_BASE_URL,
} from '@/services/compilerService';
import { CompilerHandoffPayload } from '@/types/compiler';

export const CompilerPage: React.FC = () => {
  const { user } = useAuth();

  // Active language state
  const [selectedLanguage, setSelectedLanguage] = useState<string>('java');
  const [activeCode, setActiveCode] = useState<string>('');
  const [loadedFromHandoff, setLoadedFromHandoff] = useState<CompilerHandoffPayload | null>(null);

  // UI States
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState<boolean>(false);
  const [languageSearchQuery, setLanguageSearchQuery] = useState<string>('');
  const [isHelpModalOpen, setIsHelpModalOpen] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const activeLangConfig = useMemo(
    () => getLanguageConfig(selectedLanguage),
    [selectedLanguage]
  );

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  // 1. Initial Load: Check for Article Handoff or Saved Local Workspace
  useEffect(() => {
    // Check if handed off from an article (sessionStorage)
    const handoff = retrieveAndClearCompilerHandoff();
    if (handoff && handoff.code) {
      const normalized = normalizeLanguageId(handoff.language);
      setSelectedLanguage(normalized);
      setActiveCode(handoff.code);
      setLoadedFromHandoff(handoff);
      showToast(`Loaded "${handoff.title || normalized}" from article.`);
      return;
    }

    // Otherwise load previous local workspace for user/guest
    const savedWs = getUserWorkspace(user?.id);
    if (savedWs) {
      const savedLang = normalizeLanguageId(savedWs.language);
      setSelectedLanguage(savedLang);
      const codeForLang = savedWs.codeByLanguage[savedLang];
      if (codeForLang) {
        setActiveCode(codeForLang);
        return;
      }
    }

    // Fallback to default starter code
    const initialConfig = getLanguageConfig('java');
    setActiveCode(initialConfig.starterCode);
  }, [user?.id]);

  // 2. Handle Language Switching
  const handleSelectLanguage = (langId: string) => {
    const normalized = normalizeLanguageId(langId);
    if (normalized === selectedLanguage) {
      setIsLanguageDropdownOpen(false);
      return;
    }

    setSelectedLanguage(normalized);
    setIsLanguageDropdownOpen(false);
    setLoadedFromHandoff(null);

    // Check if user had previous work for this language in workspace
    const savedWs = getUserWorkspace(user?.id);
    const existingCode = savedWs?.codeByLanguage[normalized];

    if (existingCode) {
      setActiveCode(existingCode);
      showToast(`Switched to ${getLanguageConfig(normalized).name} (Restored session).`);
    } else {
      const newConfig = getLanguageConfig(normalized);
      setActiveCode(newConfig.starterCode);
      showToast(`Switched to ${newConfig.name}.`);
    }
  };

  // 3. Reset Editor to official boilerplate
  const handleResetEditor = () => {
    const confirmed = window.confirm(
      `Reset ${activeLangConfig.name} editor to the original starter template? Any unsaved edits will be discarded.`
    );
    if (confirmed) {
      setActiveCode(activeLangConfig.starterCode);
      saveUserWorkspace(user?.id, selectedLanguage, activeLangConfig.starterCode);
      showToast(`Reset ${activeLangConfig.name} to starter boilerplate.`);
    }
  };

  // 4. Copy Code
  const handleCopyCode = async () => {
    try {
      const codeToCopy = activeCode || activeLangConfig.starterCode;
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(codeToCopy);
      } else {
        const ta = document.createElement('textarea');
        ta.value = codeToCopy;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
      showToast('Source code copied to clipboard!');
    } catch {
      showToast('Failed to copy code.');
    }
  };

  // 5. Clear Workspace
  const handleClearWorkspace = () => {
    const confirmed = window.confirm(
      'Clear all temporary saved compiler workspace files from this browser? This does not delete any published articles.'
    );
    if (confirmed) {
      clearUserWorkspace(user?.id);
      setActiveCode(activeLangConfig.starterCode);
      showToast('Local compiler workspace cleared.');
    }
  };

  // 6. Autosave when code changes
  const handleCodeChange = useCallback(
    (newCode: string) => {
      setActiveCode(newCode);
      saveUserWorkspace(user?.id, selectedLanguage, newCode);
    },
    [user?.id, selectedLanguage]
  );

  // Filter languages for dropdown search
  const filteredLanguages = useMemo(() => {
    const q = languageSearchQuery.toLowerCase().trim();
    if (!q) return ALL_COMPILER_LANGUAGES;
    return ALL_COMPILER_LANGUAGES.filter(
      (l) => l.name.toLowerCase().includes(q) || l.id.toLowerCase().includes(q)
    );
  }, [languageSearchQuery]);

  return (
    <div
      className={`min-h-[calc(100vh-4rem)] space-y-6 pb-12 transition-all ${
        isFullscreen ? 'fixed inset-0 z-50 bg-slate-900 overflow-y-auto p-4' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6'
      }`}
    >
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-20 right-6 z-50 p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* HEADER SECTION (as explicitly specified in Module 8 Prompt) */}
      {!isFullscreen && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-brand/10 via-brand/5 to-transparent border border-brand/20">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="brand" size="md">
                <Terminal className="w-3.5 h-3.5 mr-1" />
                <span>Online Compiler</span>
              </Badge>
              <span className="text-xs text-slate-500 font-mono hidden sm:inline">
                OneCompiler Free Embed Integration
              </span>
            </div>

            <Heading as="h1" className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Online Code Compiler
            </Heading>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Write, run and test your programs directly in your browser. Multi-language sandbox supporting algorithms, web development and databases.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsHelpModalOpen(true)}
              leftIcon={<HelpCircle className="w-4 h-4 text-brand" />}
            >
              Help &amp; Shortcuts
            </Button>
            <a
              href={`${ONECOMPILER_BASE_URL}/${selectedLanguage}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ExternalLink className="w-4 h-4" />}
                title="Open official OneCompiler in a new tab"
              >
                External Tab
              </Button>
            </a>
          </div>
        </div>
      )}

      {/* ARTICLE HANDOFF BANNER (if navigated from an article) */}
      {loadedFromHandoff && !isFullscreen && (
        <div className="p-4 rounded-xl bg-brand/10 border border-brand/30 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5 text-slate-900 dark:text-white font-medium">
            <Sparkles className="w-4 h-4 text-brand shrink-0" />
            <span>
              <strong>Code Loaded from Article:</strong>{' '}
              <span className="text-brand font-semibold">{loadedFromHandoff.title}</span>. You can now edit and run this solution without modifying the original published post.
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {loadedFromHandoff.sourceUrl && (
              <Link to={loadedFromHandoff.sourceUrl}>
                <Button size="sm" variant="ghost" leftIcon={<BookOpen className="w-3.5 h-3.5" />}>
                  Back to Article
                </Button>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setLoadedFromHandoff(null)}
              className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* WORKSPACE TOOLBAR & LANGUAGE SELECTOR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        {/* Left: Interactive Language Selector */}
        <div className="relative">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:inline">
              Language:
            </span>

            <button
              type="button"
              onClick={() => setIsLanguageDropdownOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-bold shadow-xs hover:border-brand transition-colors"
            >
              <div className="w-2.5 h-2.5 rounded-full bg-brand" />
              <span>{activeLangConfig.name}</span>
              {activeLangConfig.versionDisplay && (
                <span className="text-[10px] text-slate-400 font-mono hidden md:inline">
                  ({activeLangConfig.versionDisplay})
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
            </button>

            {/* Quick 4 popular chips for desktop */}
            <div className="hidden xl:flex items-center gap-1.5 ml-2">
              {['java', 'python', 'cpp', 'javascript'].map((langId) => {
                const conf = getLanguageConfig(langId);
                const isActive = selectedLanguage === langId;
                return (
                  <button
                    key={langId}
                    type="button"
                    onClick={() => handleSelectLanguage(langId)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-brand text-white shadow-xs'
                        : 'bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {conf.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expanded Language Picker Dropdown */}
          {isLanguageDropdownOpen && (
            <div className="absolute left-0 top-full mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-4 z-50 space-y-3 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Code2 className="w-4 h-4 text-brand" />
                  Select Programming Language
                </span>
                <button
                  type="button"
                  onClick={() => setIsLanguageDropdownOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Language Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search languages (e.g. Python, Rust, SQL)..."
                  value={languageSearchQuery}
                  onChange={(e) => setLanguageSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-brand"
                  autoFocus
                />
              </div>

              {/* Featured 12 Languages Grid */}
              {!languageSearchQuery && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Featured Languages
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 max-h-48 overflow-y-auto pr-1">
                    {FEATURED_LANGUAGES.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => handleSelectLanguage(l.id)}
                        className={`p-2 rounded-lg text-left text-xs font-medium transition-all flex flex-col justify-between ${
                          selectedLanguage === l.id
                            ? 'bg-brand text-white font-bold'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        <span className="truncate">{l.name}</span>
                        <span className="text-[9px] opacity-70 font-mono">{l.extension}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* All / Filtered Results */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  {languageSearchQuery ? 'Matching Languages' : 'Additional Environments'}
                </span>
                <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                  {filteredLanguages.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => handleSelectLanguage(l.id)}
                      className={`w-full px-3 py-1.5 rounded-lg text-left text-xs transition-colors flex items-center justify-between ${
                        selectedLanguage === l.id
                          ? 'bg-brand/20 text-brand font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{l.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{l.id}</span>
                    </button>
                  ))}
                  {filteredLanguages.length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-3">
                      No matching language found.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Actions Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Copy Code */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyCode}
            leftIcon={copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          >
            {copiedCode ? 'Copied!' : 'Copy Code'}
          </Button>

          {/* Reset Editor */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetEditor}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            title="Reset to starter boilerplate"
          >
            Reset
          </Button>

          {/* Clear Workspace */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleClearWorkspace}
            leftIcon={<Trash2 className="w-3.5 h-3.5 text-red-500" />}
            title="Clear local temporary files"
          >
            Clear
          </Button>

          {/* Fullscreen Toggle */}
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsFullscreen((prev) => !prev)}
            leftIcon={isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            className="shadow-brand font-bold"
          >
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </Button>
        </div>
      </div>

      {/* MAIN ONECOMPILER EMBED WORKSPACE */}
      <div className="space-y-2">
        <OneCompilerEmbed
          containerId="onecompiler-main-editor"
          language={selectedLanguage}
          initialCode={activeCode}
          height={isFullscreen ? 'calc(100vh - 120px)' : 'calc(100vh - 300px)'}
          minHeight={isFullscreen ? '100vh' : '580px'}
          hideLanguageSelection={true}
          hideTitle={true}
          showToolbarActions={false}
          showFullscreenButton={false}
          onCodeChange={handleCodeChange}
          className="shadow-xl"
        />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
            <span>
              Execution Environment: <strong>OneCompiler Sandbox</strong> • Instant compilation
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span>Standard Input (STDIN) is supported in the input tab</span>
            <span>•</span>
            <button
              type="button"
              onClick={() => setIsHelpModalOpen(true)}
              className="text-brand hover:underline font-medium"
            >
              Shortcuts &amp; Notes
            </button>
          </div>
        </div>
      </div>

      {/* HELP & SHORTCUTS MODAL */}
      {isHelpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center">
                  <Terminal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    OneCompiler Workspace Guide
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Coding with Shankking94 • Module 8
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsHelpModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                <strong className="text-slate-900 dark:text-white block font-semibold">
                  How Code Execution Works
                </strong>
                <p>
                  Programs run securely in an external sandboxed container hosted by OneCompiler. No local server infrastructure or compiler installation is required.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                <strong className="text-slate-900 dark:text-white block font-semibold">
                  Standard Input (STDIN)
                </strong>
                <p>
                  If your program reads input from <code>Scanner</code>, <code>input()</code>, or <code>scanf</code>, open the <strong>Stdin</strong> tab inside the editor and enter your test cases before clicking <strong>Run</strong>.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                <strong className="text-slate-900 dark:text-white block font-semibold">
                  Article Handoff &amp; Local Privacy
                </strong>
                <p>
                  Clicking <strong>"Open in Compiler"</strong> inside a published coding article transfers the solution into this workspace. Your edits are saved to your browser session and never overwrite the published post.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsHelpModalOpen(false)}
              >
                Got it
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
