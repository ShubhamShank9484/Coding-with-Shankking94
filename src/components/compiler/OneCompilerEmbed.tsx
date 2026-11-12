// ============================================================================
// MODULE 8: OneCompiler Official Embedded Iframe Editor Component
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ExternalLink,
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/common/Button';
import {
  buildOneCompilerEmbedUrl,
  postPopulateCode,
  postTriggerRun,
  isAllowedOneCompilerOrigin,
  ONECOMPILER_BASE_URL,
} from '@/services/compilerService';
import { normalizeLanguageId, getLanguageConfig } from '@/config/compilerLanguages';

export interface OneCompilerEmbedProps {
  language: string;
  initialCode?: string;
  fileName?: string;
  height?: string | number;
  minHeight?: string | number;
  hideLanguageSelection?: boolean;
  hideTitle?: boolean;
  autoRun?: boolean;
  showToolbarActions?: boolean;
  showExternalButton?: boolean;
  showFullscreenButton?: boolean;
  showRunButton?: boolean;
  showResetButton?: boolean;
  onCodeChange?: (code: string) => void;
  onReset?: () => void;
  onLoad?: () => void;
  className?: string;
  containerId?: string;
}

export const OneCompilerEmbed: React.FC<OneCompilerEmbedProps> = ({
  language: rawLanguage,
  initialCode,
  fileName,
  height = '600px',
  minHeight = '420px',
  hideLanguageSelection = true,
  hideTitle = true,
  autoRun = false,
  showToolbarActions = false,
  showExternalButton = true,
  showFullscreenButton = false,
  showRunButton = false,
  showResetButton = false,
  onCodeChange,
  onReset,
  onLoad,
  className = '',
  containerId,
}) => {
  const { theme } = useTheme();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const normalizedLanguage = normalizeLanguageId(rawLanguage);
  const langConfig = getLanguageConfig(normalizedLanguage);
  const activeFileName = fileName || langConfig.defaultFileName;

  // Build embed URL based on active theme
  const embedUrl = buildOneCompilerEmbedUrl(normalizedLanguage, {
    theme: theme.isDarkMode ? 'dark' : 'light',
    listenToEvents: true,
    codeChangeEvent: true,
    hideTitle,
    hideLanguageSelection,
    hideNew: true,
    hideNewFileOption: true,
    fontSize: 14,
  });

  // Populate code into iframe
  const deliverCodeToIframe = useCallback(() => {
    if (!iframeRef.current || !initialCode) return;
    postPopulateCode(
      iframeRef.current,
      normalizedLanguage,
      initialCode,
      activeFileName
    );
  }, [normalizedLanguage, initialCode, activeFileName]);

  // Handle iframe load event
  const handleIFrameLoad = () => {
    setIsLoading(false);
    setHasError(false);

    // Initial code delivery with staggered retries for internal editor readiness
    deliverCodeToIframe();
    const t1 = setTimeout(deliverCodeToIframe, 300);
    const t2 = setTimeout(deliverCodeToIframe, 800);
    const t3 = setTimeout(deliverCodeToIframe, 1500);

    if (autoRun) {
      setTimeout(() => {
        if (iframeRef.current) postTriggerRun(iframeRef.current);
      }, 1000);
    }

    if (onLoad) onLoad();

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  };

  // Synchronize when initialCode or language changes
  useEffect(() => {
    if (!isLoading && initialCode) {
      deliverCodeToIframe();
      const t = setTimeout(deliverCodeToIframe, 300);
      return () => clearTimeout(t);
    }
  }, [initialCode, normalizedLanguage, isLoading, deliverCodeToIframe]);

  // Listen to incoming messages from OneCompiler editor iframe
  useEffect(() => {
    const handleWindowMessage = (event: MessageEvent) => {
      // 1. Strict origin validation
      if (!isAllowedOneCompilerOrigin(event.origin)) return;

      // 2. Strict source verification
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) return;

      // 3. Process event payload safely
      try {
        const data = event.data;
        if (data && typeof data === 'object') {
          // If OneCompiler broadcasts updated files or code
          if (Array.isArray(data.files) && data.files.length > 0) {
            const primaryFile = data.files[0];
            if (primaryFile && typeof primaryFile.content === 'string') {
              if (onCodeChange) onCodeChange(primaryFile.content);
            }
          }
        }
      } catch (err) {
        // Suppress cross-frame errors
      }
    };

    window.addEventListener('message', handleWindowMessage);
    return () => {
      window.removeEventListener('message', handleWindowMessage);
    };
  }, [onCodeChange]);

  // Manual Trigger Run
  const handleTriggerRun = () => {
    if (iframeRef.current) {
      postTriggerRun(iframeRef.current);
    }
  };

  // External OneCompiler fallback link
  const externalCompilerUrl = `${ONECOMPILER_BASE_URL}/${normalizedLanguage}`;

  const toggleFullscreen = () => {
    setIsFullscreen((prev) => !prev);
  };

  return (
    <div
      id={containerId}
      className={`relative flex flex-col rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 transition-all ${
        isFullscreen
          ? 'fixed inset-0 z-50 rounded-none border-none h-screen w-screen p-4 bg-slate-900/95 backdrop-blur-md'
          : className
      }`}
      style={{ minHeight: isFullscreen ? '100vh' : minHeight }}
    >
      {/* Optional Top Integrated Toolbar */}
      {showToolbarActions && (
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-100/90 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              OneCompiler: {langConfig.name}
            </span>
            <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">
              ({activeFileName})
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {showRunButton && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleTriggerRun}
                leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
                className="font-bold shadow-xs py-1 px-3 text-xs"
              >
                Run Code
              </Button>
            )}

            {showResetButton && onReset && (
              <Button
                variant="outline"
                size="sm"
                onClick={onReset}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                className="py-1 px-2.5 text-xs"
                title="Reset to starter code"
              >
                Reset
              </Button>
            )}

            {showFullscreenButton && (
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Editor'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            )}

            {showExternalButton && (
              <a
                href={externalCompilerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg text-slate-500 hover:text-brand hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors flex items-center"
                title="Open in official OneCompiler tab"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {isLoading && !hasError && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur-xs gap-3">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md">
            <Loader2 className="w-4 h-4 text-brand animate-spin" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Loading {langConfig.name} Online Compiler...
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            Powered by OneCompiler Free Embed
          </span>
        </div>
      )}

      {/* Network Failure Fallback Card */}
      {hasError && (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              Embedded Compiler Failed to Connect
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Network conditions or third-party iframe blocking prevented OneCompiler from loading in-page.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setHasError(false);
                setIsLoading(true);
                if (iframeRef.current) {
                  iframeRef.current.src = embedUrl;
                }
              }}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              Retry Load
            </Button>
            <a
              href={externalCompilerUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button
                variant="primary"
                size="sm"
                leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
              >
                Open in OneCompiler Tab
              </Button>
            </a>
          </div>
        </div>
      )}

      {/* Official Sandboxed Iframe */}
      <iframe
        ref={iframeRef}
        key={`${normalizedLanguage}-${theme.isDarkMode ? 'dark' : 'light'}`}
        src={embedUrl}
        title={`OneCompiler ${langConfig.name} Editor`}
        onLoad={handleIFrameLoad}
        onError={() => {
          setIsLoading(false);
          setHasError(true);
        }}
        className="w-full flex-1 border-0 bg-transparent transition-opacity duration-300"
        style={{
          height: isFullscreen ? 'calc(100vh - 50px)' : height,
          opacity: isLoading ? 0.3 : 1,
        }}
        sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
        allow="clipboard-write; clipboard-read"
      />
    </div>
  );
};
