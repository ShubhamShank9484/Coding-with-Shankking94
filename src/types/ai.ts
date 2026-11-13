// ============================================================================
// MODULE 10: AI LEARNING ASSISTANT & MCQ GENERATOR TYPES
// Coding with Shankking94 Educational Platform
// ============================================================================

export type AiProviderType = 'gemini' | 'openai' | 'claude';

export type AiAssistantMode =
  | 'general'
  | 'explain_concept'
  | 'explain_code'
  | 'debug_code'
  | 'theory_notes';

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  isError?: boolean;
  mode?: AiAssistantMode;
  technology?: string;
  provider?: AiProviderType;
}

export interface McqOption {
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface McqQuestion {
  id: string;
  set_id?: string;
  question_text: string;
  code_snippet?: string | null;
  options: McqOption[];
  correct_answer: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  order_index?: number;
  user_selected_option?: 'A' | 'B' | 'C' | 'D' | null;
}

export type McqSetReviewStatus = 'pending' | 'in_review' | 'approved' | 'rejected';

export interface McqSetRecord {
  id: string;
  creator_id?: string | null;
  title: string;
  description?: string | null;
  subject: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  source_type: 'text' | 'image' | 'topic' | 'manual';
  total_questions: number;
  is_public: boolean;
  review_status: McqSetReviewStatus;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  questions?: McqQuestion[];
  creator?: {
    id: string;
    fullName?: string;
    email?: string;
  };
}

export interface GenerateMcqOptions {
  source_type: 'text' | 'image' | 'topic';
  text?: string;
  image_base64?: string;
  image_mime_type?: string;
  subject: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question_count: number;
  provider?: AiProviderType;
}

export interface AiGenerationResult {
  questions: McqQuestion[];
  total_count: number;
  provider: string;
  subject: string;
  difficulty: string;
}
