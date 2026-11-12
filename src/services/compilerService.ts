// ============================================================================
// MODULE 8: Compiler & OneCompiler Communication Service
// Coding with Shankking94 Educational Platform
// ============================================================================

import {
  CompilerHandoffPayload,
  CompilerWorkspaceState,
  OneCompilerEmbedOptions,
  OneCompilerPopulateMessage,
  OneCompilerTriggerRunMessage,
} from '@/types/compiler';
import { normalizeLanguageId, getLanguageConfig } from '@/config/compilerLanguages';

export const ONECOMPILER_ORIGIN = 'https://onecompiler.com';
export const ONECOMPILER_BASE_URL = 'https://onecompiler.com/embed';

const HANDOFF_STORAGE_KEY = 'shankking94_compiler_handoff';
const WORKSPACE_STORAGE_KEY_PREFIX = 'shankking94_compiler_ws_';
const MAX_CODE_PAYLOAD_BYTES = 250 * 1024; // 250 KB max code payload

/**
 * Validates that an incoming postMessage event strictly originates from OneCompiler.
 */
export const isAllowedOneCompilerOrigin = (origin: string): boolean => {
  return origin === ONECOMPILER_ORIGIN;
};

/**
 * Builds the official OneCompiler embed URL with specified or default query options.
 */
export const buildOneCompilerEmbedUrl = (
  rawLanguage?: string | null,
  options: OneCompilerEmbedOptions = {}
): string => {
  const language = normalizeLanguageId(rawLanguage);
  const params = new URLSearchParams();

  // Theme setting
  params.set('theme', options.theme === 'light' ? 'light' : 'dark');

  // Event communication flags
  if (options.listenToEvents !== false) {
    params.set('listenToEvents', 'true');
  }
  if (options.codeChangeEvent !== false) {
    params.set('codeChangeEvent', 'true');
  }

  // Visual decluttering options (Keep Run, Stdin, Result fully accessible!)
  if (options.hideNew !== false) {
    params.set('hideNew', 'true');
  }
  if (options.hideNewFileOption !== false) {
    params.set('hideNewFileOption', 'true');
  }
  if (options.hideTitle !== false) {
    params.set('hideTitle', 'true');
  }
  if (options.hideLanguageSelection) {
    params.set('hideLanguageSelection', 'true');
  }
  if (options.fontSize) {
    params.set('fontSize', options.fontSize.toString());
  }

  return `${ONECOMPILER_BASE_URL}/${language}?${params.toString()}`;
};

/**
 * Sends a 'populateCode' message to the OneCompiler iframe using strict origin.
 */
export const postPopulateCode = (
  iframe: HTMLIFrameElement | null,
  rawLanguage: string,
  code: string,
  fileName?: string
): boolean => {
  if (!iframe || !iframe.contentWindow) return false;

  const langId = normalizeLanguageId(rawLanguage);
  const langConfig = getLanguageConfig(langId);
  const resolvedFileName = fileName || langConfig.defaultFileName;

  const payload: OneCompilerPopulateMessage = {
    eventType: 'populateCode',
    language: langId,
    files: [
      {
        name: resolvedFileName,
        content: code,
      },
    ],
  };

  try {
    iframe.contentWindow.postMessage(payload, ONECOMPILER_ORIGIN);
    return true;
  } catch (err) {
    console.warn('Failed to post populateCode to OneCompiler iframe:', err);
    return false;
  }
};

/**
 * Sends a 'triggerRun' message to the OneCompiler iframe using strict origin.
 */
export const postTriggerRun = (iframe: HTMLIFrameElement | null): boolean => {
  if (!iframe || !iframe.contentWindow) return false;

  const payload: OneCompilerTriggerRunMessage = {
    eventType: 'triggerRun',
  };

  try {
    iframe.contentWindow.postMessage(payload, ONECOMPILER_ORIGIN);
    return true;
  } catch (err) {
    console.warn('Failed to post triggerRun to OneCompiler iframe:', err);
    return false;
  }
};

/**
 * Stores a code handoff payload into sessionStorage for transfer between article & /compiler.
 */
export const storeCompilerHandoff = (payload: Omit<CompilerHandoffPayload, 'timestamp'>): boolean => {
  if (typeof window === 'undefined') return false;

  // Validate payload size
  if (payload.code.length > MAX_CODE_PAYLOAD_BYTES) {
    console.warn('Compiler handoff payload exceeded safe size threshold.');
    return false;
  }

  const validated: CompilerHandoffPayload = {
    language: normalizeLanguageId(payload.language),
    code: payload.code,
    title: payload.title?.slice(0, 120),
    fileName: payload.fileName?.slice(0, 80),
    sourceUrl: payload.sourceUrl?.slice(0, 200),
    timestamp: Date.now(),
  };

  try {
    sessionStorage.setItem(HANDOFF_STORAGE_KEY, JSON.stringify(validated));
    return true;
  } catch (err) {
    console.warn('Failed to save compiler handoff to sessionStorage:', err);
    return false;
  }
};

/**
 * Retrieves the pending compiler handoff payload and immediately removes it to avoid stale re-use.
 */
export const retrieveAndClearCompilerHandoff = (): CompilerHandoffPayload | null => {
  if (typeof window === 'undefined') return null;

  try {
    const raw = sessionStorage.getItem(HANDOFF_STORAGE_KEY);
    if (!raw) return null;

    sessionStorage.removeItem(HANDOFF_STORAGE_KEY);
    const parsed = JSON.parse(raw) as CompilerHandoffPayload;

    // Discard if older than 10 minutes
    if (Date.now() - parsed.timestamp > 10 * 60 * 1000) {
      return null;
    }

    return parsed;
  } catch (err) {
    return null;
  }
};

/**
 * Persists the user's temporary work in localStorage, isolated by user ID or 'guest'.
 */
export const saveUserWorkspace = (
  userId: string | undefined,
  language: string,
  code: string
): void => {
  if (typeof window === 'undefined') return;

  const key = `${WORKSPACE_STORAGE_KEY_PREFIX}${userId || 'guest'}`;
  try {
    const existing = getUserWorkspace(userId) || {
      language,
      codeByLanguage: {},
      lastUpdated: new Date().toISOString(),
    };

    existing.language = language;
    existing.codeByLanguage[language] = code;
    existing.lastUpdated = new Date().toISOString();

    localStorage.setItem(key, JSON.stringify(existing));
  } catch (err) {
    console.warn('Failed to save user workspace:', err);
  }
};

/**
 * Loads the user's temporary workspace state from localStorage.
 */
export const getUserWorkspace = (userId: string | undefined): CompilerWorkspaceState | null => {
  if (typeof window === 'undefined') return null;

  const key = `${WORKSPACE_STORAGE_KEY_PREFIX}${userId || 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as CompilerWorkspaceState;
  } catch {
    return null;
  }
};

/**
 * Clears the user's temporary workspace state.
 */
export const clearUserWorkspace = (userId: string | undefined): void => {
  if (typeof window === 'undefined') return;
  const key = `${WORKSPACE_STORAGE_KEY_PREFIX}${userId || 'guest'}`;
  try {
    localStorage.removeItem(key);
  } catch {}
};
