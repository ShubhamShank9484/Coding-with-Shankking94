import { useState, useEffect, useRef, useCallback } from 'react';
import { LocalDraft, EditorMode } from '@/types';

interface UseLocalDraftProps {
  userId: string | undefined;
  title: string;
  htmlContent: string;
  activeMode: EditorMode;
  originalSourceSnapshot?: string;
  preservedCss?: string;
  onRestore?: (draft: LocalDraft) => void;
}

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'cleared';

export const useLocalDraft = ({
  userId,
  title,
  htmlContent,
  activeMode,
  originalSourceSnapshot,
  preservedCss,
  onRestore,
}: UseLocalDraftProps) => {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [hasRestoredDraft, setHasRestoredDraft] = useState<boolean>(false);
  const isInitialMountRef = useRef<boolean>(true);
  const debounceTimerRef = useRef<number | null>(null);

  const storageKey = userId ? `shankking94_editor_draft_${userId}` : null;

  // Restore draft on initial load
  useEffect(() => {
    if (!storageKey) return;

    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed: LocalDraft = JSON.parse(raw);
        if (parsed.title || parsed.htmlContent) {
          if (onRestore) {
            onRestore(parsed);
          }
          if (parsed.lastSavedAt) {
            const timeStr = new Date(parsed.lastSavedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
            setLastSavedTime(timeStr);
          }
          setHasRestoredDraft(true);
        }
      }
    } catch (e) {
      console.warn('Failed to restore local draft from localStorage:', e);
    }
  }, [storageKey]);

  // Debounced autosave
  useEffect(() => {
    if (!storageKey) return;

    // Skip the very first render to prevent immediately overwriting an un-restored draft
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }

    setSaveStatus('unsaved');

    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = window.setTimeout(() => {
      setSaveStatus('saving');
      try {
        const now = new Date().toISOString();
        const draft: LocalDraft = {
          title,
          htmlContent,
          activeMode,
          lastSavedAt: now,
          originalSourceSnapshot,
          preservedCss,
        };
        localStorage.setItem(storageKey, JSON.stringify(draft));
        const timeStr = new Date(now).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setLastSavedTime(timeStr);
        setSaveStatus('saved');
      } catch (err) {
        console.error('Failed to autosave draft to localStorage:', err);
        setSaveStatus('unsaved');
      }
    }, 1200);

    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [storageKey, title, htmlContent, activeMode]);

  // Manual save
  const saveNow = useCallback(() => {
    if (!storageKey) return;
    try {
      setSaveStatus('saving');
      const now = new Date().toISOString();
      const draft: LocalDraft = {
        title,
        htmlContent,
        activeMode,
        lastSavedAt: now,
      };
      localStorage.setItem(storageKey, JSON.stringify(draft));
      const timeStr = new Date(now).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setLastSavedTime(timeStr);
      setSaveStatus('saved');
    } catch (err) {
      console.error('Failed to save draft:', err);
      setSaveStatus('unsaved');
    }
  }, [storageKey, title, htmlContent, activeMode]);

  // Clear local draft
  const clearDraft = useCallback(() => {
    if (!storageKey) return;
    try {
      localStorage.removeItem(storageKey);
      setSaveStatus('cleared');
      setLastSavedTime(null);
    } catch (err) {
      console.error('Failed to clear draft:', err);
    }
  }, [storageKey]);

  return {
    saveStatus,
    lastSavedTime,
    hasRestoredDraft,
    saveNow,
    clearDraft,
  };
};
