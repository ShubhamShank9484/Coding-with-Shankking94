// ============================================================================
// MODULE 8: Online Compiler Integration Types
// Coding with Shankking94 Educational Platform
// ============================================================================

export type CompilerLanguageCategory =
  | 'popular'
  | 'general'
  | 'web'
  | 'database'
  | 'systems';

export interface CompilerLanguage {
  id: string; // OneCompiler embed identifier (e.g. 'java', 'python', 'cpp', 'javascript')
  name: string; // Human-friendly display name (e.g. 'Java', 'Python 3', 'C++')
  category: CompilerLanguageCategory;
  extension: string; // File extension (e.g. '.java', '.py', '.cpp')
  defaultFileName: string; // Default filename for execution (e.g. 'Main.java', 'main.py')
  starterCode: string; // Default boilerplate program
  highlightLang: string; // Syntax highlighting alias
  versionDisplay?: string; // Informational version tag (e.g. 'Java 17/21', 'Python 3.11')
  badgeColor?: string; // Optional custom color accent
}

export interface CompilerHandoffPayload {
  language: string;
  code: string;
  title?: string;
  fileName?: string;
  sourceUrl?: string;
  timestamp: number;
}

export interface CompilerWorkspaceState {
  language: string;
  codeByLanguage: Record<string, string>;
  lastUpdated: string;
}

export interface OneCompilerEmbedOptions {
  theme?: 'dark' | 'light';
  listenToEvents?: boolean;
  codeChangeEvent?: boolean;
  hideNew?: boolean;
  hideNewFileOption?: boolean;
  hideTitle?: boolean;
  hideLanguageSelection?: boolean;
  hideRun?: boolean;
  hideStdin?: boolean;
  hideResult?: boolean;
  fontSize?: number;
}

export interface OneCompilerPopulateMessage {
  eventType: 'populateCode';
  language: string;
  files: Array<{
    name: string;
    content: string;
  }>;
}

export interface OneCompilerTriggerRunMessage {
  eventType: 'triggerRun';
}

export type OneCompilerOutboundMessage =
  | OneCompilerPopulateMessage
  | OneCompilerTriggerRunMessage;
