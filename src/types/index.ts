export type UserRole = 'admin' | 'student' | 'guest';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: 'admin' | 'student';
  themePreferences?: Partial<ThemeConfig> | null;
  createdAt: string;
  updatedAt: string;
}

export type PostStatus =
  | 'draft'
  | 'private'
  | 'pending_approval'
  | 'changes_requested'
  | 'rejected'
  | 'scheduled'
  | 'published'
  | 'trashed';
export type PostEditorType = 'html' | 'form';
export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard' | 'Expert';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconName: string;
  articleCount?: number;
}

export interface Subcategory {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description?: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  editorType: PostEditorType;
  status: PostStatus;
  category: string;
  subcategory?: string;
  difficulty?: DifficultyLevel;
  tags: string[];
  summary: string;
  content?: string;
  authorName: string;
  viewCount: number;
  publishedAt: string;
  readingTimeMinutes?: number;
}

export type QuestionType =
  | 'conceptual_mcq'
  | 'coding_mcq'
  | 'code_output_mcq'
  | 'find_error_mcq'
  | 'time_complexity_mcq'
  | 'programming_logic_mcq'
  | 'short_answer'
  | 'long_answer'
  | 'important_notes';

export interface QuestionOption {
  id: string;
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
  isCorrect?: boolean;
}

export interface Question {
  id: string;
  type: QuestionType;
  subject: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  examTag?: string; // 'GATE' | 'MCA' | 'Placements'
  questionText: string;
  codeSnippet?: string;
  options?: QuestionOption[];
  explanation: string;
  isAiGenerated?: boolean;
  aiModel?: string;
}

export interface NavItem {
  label: string;
  href: string;
  badge?: string;
  icon?: string;
}

export type AccentColor =
  | 'orange'
  | 'yellow'
  | 'pink'
  | 'red'
  | 'blue'
  | 'green'
  | 'purple';

export type HeadingStyle = 'modern' | 'minimal' | 'editorial';
export type ButtonStyle = 'rounded' | 'square' | 'pill' | 'outline';
export type CardStyle = 'elevated' | 'bordered' | 'flat';
export type CodeBlockStyle = 'dark-editor' | 'light-editor' | 'terminal';

export interface ThemeConfig {
  accentColor: AccentColor;
  headingStyle: HeadingStyle;
  buttonStyle: ButtonStyle;
  cardStyle: CardStyle;
  codeBlockStyle: CodeBlockStyle;
  isDarkMode: boolean;
}

export type EditorMode = 'html' | 'compose';
export type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

export interface LocalDraft {
  title: string;
  htmlContent: string;
  activeMode: EditorMode;
  lastSavedAt: string;
  originalSourceSnapshot?: string;
  preservedCss?: string;
}

export * from './template';
export * from './post';
export * from './category';
export * from './compiler';
export * from './moderation';
export * from './ai';
