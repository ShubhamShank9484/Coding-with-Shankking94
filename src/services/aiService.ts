// ============================================================================
// MODULE 10: AI LEARNING ASSISTANT & MCQ GENERATOR SERVICE
// Coding with Shankking94 Educational Platform
// Multi-Provider Architecture: Gemini (Free) | OpenAI | Claude
// ============================================================================

import { supabase, isSupabaseConfigured } from './supabase';
import {
  AiAssistantMode,
  AiProviderType,
  McqQuestion,
  McqSetRecord,
  GenerateMcqOptions,
  AiGenerationResult,
  McqSetReviewStatus,
} from '@/types/ai';

const LOCAL_MCQ_SETS_KEY = 'shankking94_saved_mcq_sets';

export const isAiTestMode = (): boolean => {
  return (
    typeof window !== 'undefined' &&
    (localStorage.getItem('shankking94_test_ai') === 'true' ||
      localStorage.getItem('shankking94_test_auth') === 'true')
  );
};

// ============================================================================
// 1. AI Learning Assistant (Chat & Code Explainer)
// ============================================================================

export interface ChatResponse {
  reply: string;
  provider: string;
  model: string;
  isSimulated?: boolean;
}

/**
 * Sends a conversation turn to the server-side AI engine Edge Function.
 */
export const chatWithAi = async (
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  mode: AiAssistantMode = 'general',
  technology: string = 'Java',
  provider: AiProviderType = 'gemini'
): Promise<ChatResponse> => {
  // If test mode is active (for automated tests or offline simulation), respond immediately
  if (isAiTestMode()) {
    const latestPrompt = messages[messages.length - 1]?.content || '';
    const simulatedReply = generateSimulatedChatResponse(latestPrompt, mode, technology);
    return {
      reply: simulatedReply,
      provider: 'gemini (simulated)',
      model: 'gemini-1.5-flash-test',
      isSimulated: true,
    };
  }

  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase is not configured. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to access the AI Learning Assistant.'
    );
  }

  try {
    const { data, error } = await supabase.functions.invoke('ai-engine', {
      body: {
        action: 'chat',
        messages,
        mode,
        technology,
        provider,
      },
    });

    if (error) {
      throw new Error(error.message || 'Failed to communicate with AI Engine.');
    }

    if (data?.error === 'NO_PROVIDER_CONFIGURED') {
      throw new Error(data.message);
    }

    if (data?.error) {
      throw new Error(data.message || data.error);
    }

    return {
      reply: data.reply || 'No response returned from model.',
      provider: data.provider || provider,
      model: data.model || 'ai-model',
    };
  } catch (err: any) {
    // If the edge function is unreachable or returns NO_PROVIDER_CONFIGURED, provide clear actionable message
    if (err.message && err.message.includes('NO_PROVIDER_CONFIGURED')) {
      throw err;
    }
    throw new Error(
      err.message ||
        'The AI service is currently unavailable. Please verify your Supabase Edge Function secrets.'
    );
  }
};

// ============================================================================
// 2. AI MCQ Generation (Text & Vision / Image)
// ============================================================================

/**
 * Generates MCQs from text, topic, or uploaded study image.
 */
export const generateMcqs = async (options: GenerateMcqOptions): Promise<AiGenerationResult> => {
  const {
    source_type,
    text,
    image_base64,
    image_mime_type,
    subject = 'Java',
    difficulty = 'Medium',
    question_count = 5,
    provider = 'gemini',
  } = options;

  // Validation
  if (source_type === 'image' && !image_base64) {
    throw new Error('Please select or drop an image file for image-based MCQ generation.');
  }

  if ((source_type === 'text' || source_type === 'topic') && (!text || text.trim().length < 3)) {
    throw new Error('Please enter a topic or paste study notes to generate MCQs.');
  }

  // If in test mode, return high quality verified questions matching subject and difficulty
  if (isAiTestMode()) {
    const simulatedQuestions = generateSimulatedMcqs(subject, difficulty, question_count, source_type, text);
    return {
      questions: simulatedQuestions,
      total_count: simulatedQuestions.length,
      provider: 'gemini (simulated)',
      subject,
      difficulty,
    };
  }

  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase is not configured. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to access AI MCQ generation.'
    );
  }

  try {
    const { data, error } = await supabase.functions.invoke('ai-engine', {
      body: {
        action: 'generate_mcq',
        source_type,
        text,
        image_base64,
        image_mime_type,
        subject,
        difficulty,
        question_count,
        provider,
      },
    });

    if (error) {
      throw new Error(error.message || 'Failed to generate MCQs from Edge Function.');
    }

    if (data?.error === 'NO_PROVIDER_CONFIGURED') {
      throw new Error(data.message);
    }

    if (data?.error) {
      throw new Error(data.message || data.error);
    }

    const validatedQuestions = validateAndSanitizeMcqs(data.questions || [], difficulty);
    return {
      questions: validatedQuestions,
      total_count: validatedQuestions.length,
      provider: data.provider || provider,
      subject: data.subject || subject,
      difficulty: data.difficulty || difficulty,
    };
  } catch (err: any) {
    if (err.message && err.message.includes('NO_PROVIDER_CONFIGURED')) {
      throw err;
    }
    throw new Error(
      err.message || 'MCQ generation failed. Please ensure the study material is clear and try again.'
    );
  }
};

// Helper: Convert File to base64
export const fileToBase64 = (file: File): Promise<{ base64: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Image size exceeds 5MB limit. Please upload a smaller photograph or crop it.'));
      return;
    }

    // Validate type
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      reject(new Error('Unsupported file type. Please upload a JPEG, PNG, or WebP photograph.'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64Data = result.split(',')[1];
      resolve({ base64: base64Data, mimeType: file.type });
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
};

// ============================================================================
// 3. Strict MCQ Validation & Sanitization
// ============================================================================

export const validateAndSanitizeMcqs = (
  rawQuestions: any[],
  fallbackDifficulty: 'Easy' | 'Medium' | 'Hard' = 'Medium'
): McqQuestion[] => {
  if (!Array.isArray(rawQuestions)) return [];

  return rawQuestions
    .filter((q) => {
      if (!q || typeof q !== 'object') return false;
      const hasText = typeof q.question_text === 'string' && q.question_text.trim().length >= 5;
      const hasOptions = Array.isArray(q.options) && q.options.length === 4;
      const hasAnswer = ['A', 'B', 'C', 'D'].includes(String(q.correct_answer).toUpperCase().trim());
      const hasExplanation = typeof q.explanation === 'string' && q.explanation.trim().length >= 5;
      return hasText && hasOptions && hasAnswer && hasExplanation;
    })
    .map((q, idx) => {
      const options = q.options.map((opt: any, oIdx: number) => ({
        label: (['A', 'B', 'C', 'D'][oIdx] || 'A') as 'A' | 'B' | 'C' | 'D',
        text: typeof opt === 'string' ? opt.trim() : String(opt.text || '').trim(),
      }));

      const normalizedAnswer = String(q.correct_answer).toUpperCase().trim() as 'A' | 'B' | 'C' | 'D';

      return {
        id: q.id || `mcq-${Date.now()}-${idx + 1}`,
        question_text: q.question_text.trim(),
        code_snippet: q.code_snippet && q.code_snippet.trim() ? q.code_snippet.trim() : null,
        options,
        correct_answer: normalizedAnswer,
        explanation: q.explanation.trim(),
        difficulty: ['Easy', 'Medium', 'Hard'].includes(q.difficulty) ? q.difficulty : fallbackDifficulty,
        order_index: idx,
        user_selected_option: null,
      };
    });
};

// ============================================================================
// 4. Persistence: Saved MCQ Sets & Question Collections
// ============================================================================

export const getLocalSavedMcqSets = (): McqSetRecord[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_MCQ_SETS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const saveLocalMcqSets = (sets: McqSetRecord[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_MCQ_SETS_KEY, JSON.stringify(sets));
  } catch {}
};

/**
 * Saves an MCQ set and its questions to Supabase or local store.
 */
export const saveMcqSet = async (
  setData: {
    title: string;
    description?: string;
    subject: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    source_type: 'text' | 'image' | 'topic' | 'manual';
    creator_id?: string | null;
    is_public?: boolean;
  },
  questions: McqQuestion[],
  creatorEmail?: string
): Promise<McqSetRecord> => {
  const now = new Date().toISOString();
  const setId = `set-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  const sanitizedQuestions = validateAndSanitizeMcqs(questions, setData.difficulty).map((q, idx) => ({
    ...q,
    set_id: setId,
    order_index: idx,
  }));

  const newSet: McqSetRecord = {
    id: setId,
    creator_id: setData.creator_id || null,
    title: setData.title.trim() || `${setData.subject} Practice Set (${setData.difficulty})`,
    description: setData.description || `Generated ${setData.difficulty} MCQs for ${setData.subject}`,
    subject: setData.subject,
    difficulty: setData.difficulty,
    source_type: setData.source_type,
    total_questions: sanitizedQuestions.length,
    is_public: setData.is_public || false,
    review_status: 'pending',
    created_at: now,
    updated_at: now,
    questions: sanitizedQuestions,
    creator: {
      id: setData.creator_id || 'guest',
      email: creatorEmail || 'student@shankking94.com',
    },
  };

  // 1. Always save in local storage for offline resilience & immediate UI updates
  const localSets = getLocalSavedMcqSets();
  localSets.unshift(newSet);
  saveLocalMcqSets(localSets);

  // 2. Persist to Supabase if configured and user is authenticated
  if (isSupabaseConfigured() && setData.creator_id && !isAiTestMode()) {
    try {
      const { data: insertedSet, error: setError } = await supabase
        .from('mcq_sets')
        .insert({
          id: setId,
          creator_id: setData.creator_id,
          title: newSet.title,
          description: newSet.description,
          subject: newSet.subject,
          difficulty: newSet.difficulty,
          source_type: newSet.source_type,
          total_questions: newSet.total_questions,
          is_public: newSet.is_public,
          review_status: newSet.review_status,
          created_at: now,
          updated_at: now,
        })
        .select()
        .single();

      if (!setError && insertedSet) {
        // Insert questions
        const dbQuestions = sanitizedQuestions.map((q) => ({
          id: q.id,
          set_id: setId,
          question_text: q.question_text,
          code_snippet: q.code_snippet,
          options: q.options,
          correct_answer: q.correct_answer,
          explanation: q.explanation,
          difficulty: q.difficulty,
          order_index: q.order_index,
          created_at: now,
        }));
        await supabase.from('mcq_questions').insert(dbQuestions);
      }
    } catch (dbErr) {
      console.warn('Database save failed, retained in local storage:', dbErr);
    }
  }

  return newSet;
};

/**
 * Retrieves saved sets for a student.
 */
export const getStudentSavedSets = async (studentId?: string): Promise<McqSetRecord[]> => {
  if (isSupabaseConfigured() && studentId && !isAiTestMode()) {
    try {
      const { data, error } = await supabase
        .from('mcq_sets')
        .select('*, questions:mcq_questions(*)')
        .eq('creator_id', studentId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        return data as McqSetRecord[];
      }
    } catch {}
  }

  const local = getLocalSavedMcqSets();
  if (studentId) {
    return local.filter((s) => s.creator_id === studentId || s.creator_id === 'guest');
  }
  return local;
};

/**
 * Retrieves public approved sets for community practice.
 */
export const getPublicMcqSets = async (): Promise<McqSetRecord[]> => {
  if (isSupabaseConfigured() && !isAiTestMode()) {
    try {
      const { data, error } = await supabase
        .from('mcq_sets')
        .select('*, questions:mcq_questions(*)')
        .eq('is_public', true)
        .eq('review_status', 'approved')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        return data as McqSetRecord[];
      }
    } catch {}
  }

  return getLocalSavedMcqSets().filter((s) => s.is_public && s.review_status === 'approved');
};

/**
 * Admin action: reviews, approves, and toggles public status for an MCQ set.
 */
export const updateMcqSetPublication = async (
  setId: string,
  isPublic: boolean,
  reviewStatus: McqSetReviewStatus = 'approved',
  _adminEmail?: string
): Promise<McqSetRecord> => {
  const localSets = getLocalSavedMcqSets();
  const idx = localSets.findIndex((s) => s.id === setId);
  if (idx === -1) {
    throw new Error('MCQ set not found.');
  }

  const now = new Date().toISOString();
  const updatedSet: McqSetRecord = {
    ...localSets[idx],
    is_public: isPublic,
    review_status: reviewStatus,
    updated_at: now,
  };
  localSets[idx] = updatedSet;
  saveLocalMcqSets(localSets);

  if (isSupabaseConfigured() && !isAiTestMode()) {
    try {
      await supabase
        .from('mcq_sets')
        .update({
          is_public: isPublic,
          review_status: reviewStatus,
          updated_at: now,
        })
        .eq('id', setId);
    } catch {}
  }

  return updatedSet;
};

// ============================================================================
// 5. Educational Simulation Generator (For Tests & Offline Dev)
// ============================================================================

function generateSimulatedChatResponse(prompt: string, mode: AiAssistantMode, technology: string): string {
  const p = prompt.toLowerCase();

  if (mode === 'debug_code' || p.includes('error') || p.includes('bug')) {
    return `### Debugging Analysis for ${technology} Code

**Potential Bug Identified:**
The logic encounters a boundary issue with loop termination or pointer bounds.

\`\`\`${technology.toLowerCase()}
// Corrected Implementation
public class Solution {
    public static void main(String[] args) {
        int[] arr = {10, 20, 30, 40, 50};
        for (int i = 0; i < arr.length; i++) { // Fixed boundary check (< instead of <=)
            System.out.println("Element: " + arr[i]);
        }
    }
}
\`\`\`

**Why This Fix Works:**
Array indices in Java and modern languages are zero-based ranging from \`0\` to \`length - 1\`. Accessing \`arr[length]\` throws an \`ArrayIndexOutOfBoundsException\`.`;
  }

  if (mode === 'explain_code' || p.includes('explain') && p.includes('code')) {
    return `### Code Explanation: ${technology}

1. **Initialization:** The function initializes data structures and pre-allocates memory for optimal space complexity.
2. **Iteration:** Uses a two-pointer or binary search pattern to reduce search time from $O(n)$ to $O(\\log n)$.
3. **Termination:** Exits gracefully when the base case condition is satisfied.

**Complexity Analysis:**
- **Time Complexity:** $O(n \\log n)$
- **Space Complexity:** $O(1)$ auxiliary space.`;
  }

  if (mode === 'theory_notes' || p.includes('notes') || p.includes('summary')) {
    return `### Comprehensive Theory Notes: ${technology}

- **Core Concept:** ${technology} relies on robust type systems, garbage collection, and modular architecture.
- **Key Principles:**
  - Encapsulation & Data Hiding
  - Polymorphism & Dynamic Method Dispatch
  - Abstract Data Types (Stack, Queue, Tree, Graph)
- **GATE / Placement Tip:** Always verify edge cases: empty input, single element, negative integers, and integer overflow.`;
  }

  return `Hello! I am your **Coding with Shankking94 AI Learning Assistant**.

I am ready to help you learn **${technology}**, algorithms, data structures, and computer science concepts.

You can ask me to:
- Explain complex programming concepts with simple analogies.
- Break down any code snippet step-by-step.
- Debug compiler errors or logical bugs in your code.
- Summarize revision notes for exams and technical interviews.

What would you like to explore today?`;
}

function generateSimulatedMcqs(
  _subject: string,
  difficulty: 'Easy' | 'Medium' | 'Hard',
  count: number,
  _sourceType: string,
  _inputSnippet?: string
): McqQuestion[] {
  const pool: Array<Omit<McqQuestion, 'id' | 'order_index'>> = [
    {
      question_text: `What is the time complexity of searching an element in a balanced Binary Search Tree (AVL or Red-Black Tree)?`,
      code_snippet: `// Balanced BST Search\nNode search(Node root, int key) {\n    if (root == null || root.key == key) return root;\n    return (root.key > key) ? search(root.left, key) : search(root.right, key);\n}`,
      options: [
        { label: 'A', text: 'O(1)' },
        { label: 'B', text: 'O(log n)' },
        { label: 'C', text: 'O(n)' },
        { label: 'D', text: 'O(n log n)' },
      ],
      correct_answer: 'B',
      explanation:
        'In a balanced binary search tree, the maximum height is logarithmic O(log n). Each step down the tree halves the search space.',
      difficulty: 'Easy',
    },
    {
      question_text: `In Java, which collection class is thread-safe and allows concurrent reads without blocking other readers?`,
      code_snippet: `ConcurrentMap<String, Integer> map = new ConcurrentHashMap<>();`,
      options: [
        { label: 'A', text: 'HashMap' },
        { label: 'B', text: 'ConcurrentHashMap' },
        { label: 'C', text: 'TreeMap' },
        { label: 'D', text: 'ArrayList' },
      ],
      correct_answer: 'B',
      explanation:
        'ConcurrentHashMap provides thread safety using bucket-level striping and compare-and-swap (CAS) without locking the entire map.',
      difficulty: 'Medium',
    },
    {
      question_text: `What is the worst-case time complexity of QuickSort when the pivot is always chosen as the first element on an already sorted array?`,
      code_snippet: null,
      options: [
        { label: 'A', text: 'O(n)' },
        { label: 'B', text: 'O(n log n)' },
        { label: 'C', text: 'O(n^2)' },
        { label: 'D', text: 'O(log n)' },
      ],
      correct_answer: 'C',
      explanation:
        'When the array is already sorted and the pivot is the first element, partitions become completely unbalanced (0 and n-1 elements), resulting in O(n^2) worst-case time.',
      difficulty: 'Hard',
    },
    {
      question_text: `Which SQL clause is used to filter records based on aggregated grouped values?`,
      code_snippet: `SELECT department, COUNT(*) FROM employees GROUP BY department HAVING COUNT(*) > 5;`,
      options: [
        { label: 'A', text: 'WHERE' },
        { label: 'B', text: 'HAVING' },
        { label: 'C', text: 'ORDER BY' },
        { label: 'D', text: 'FILTER' },
      ],
      correct_answer: 'B',
      explanation:
        'The HAVING clause filters groups created by the GROUP BY clause, whereas WHERE filters individual rows before aggregation occurs.',
      difficulty: 'Medium',
    },
    {
      question_text: `In Python, what is the output of the expression: type(lambda x: x + 1)?`,
      code_snippet: `f = lambda x: x + 1\nprint(type(f))`,
      options: [
        { label: 'A', text: '<class "lambda">' },
        { label: 'B', text: '<class "function">' },
        { label: 'C', text: '<class "method">' },
        { label: 'D', text: '<class "object">' },
      ],
      correct_answer: 'B',
      explanation:
        'Anonymous functions defined using the lambda keyword are instances of the standard built-in function type in Python.',
      difficulty: 'Easy',
    },
  ];

  const targetCount = Math.min(Math.max(count, 1), pool.length);
  return pool.slice(0, targetCount).map((item, idx) => ({
    ...item,
    id: `sim-q-${Date.now()}-${idx + 1}`,
    difficulty,
    order_index: idx,
    user_selected_option: null,
  }));
}
