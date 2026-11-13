// ============================================================================
// SUPABASE EDGE FUNCTION: ai-engine
// Coding with Shankking94 – Full-Stack Coding Knowledge & AI Learning Platform
// Multi-Provider AI Architecture: Gemini (Free Tier) | OpenAI | Claude
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface ChatRequest {
  action: "chat";
  messages: Array<{ role: "user" | "assistant" | "system"; content: string }>;
  mode?: "general" | "explain_concept" | "explain_code" | "debug_code" | "theory_notes";
  technology?: string;
  provider?: "gemini" | "openai" | "claude";
}

interface GenerateMcqRequest {
  action: "generate_mcq";
  source_type: "text" | "image" | "topic";
  text?: string;
  image_base64?: string;
  image_mime_type?: string;
  subject?: string;
  difficulty?: "Easy" | "Medium" | "Hard";
  question_count?: number;
  provider?: "gemini" | "openai" | "claude";
}

type AiEngineRequest = ChatRequest | GenerateMcqRequest;

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const payload: AiEngineRequest = await req.json();

    // 1. Determine configured providers
    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    const claudeKey = Deno.env.get("ANTHROPIC_API_KEY");

    const configuredProviders: string[] = [];
    if (geminiKey) configuredProviders.push("gemini");
    if (openaiKey) configuredProviders.push("openai");
    if (claudeKey) configuredProviders.push("claude");

    // 2. Fallback check: if no provider keys are configured
    if (configuredProviders.length === 0) {
      return new Response(
        JSON.stringify({
          error: "NO_PROVIDER_CONFIGURED",
          message:
            "No AI provider API key is configured. Please configure GEMINI_API_KEY (recommended free tier from Google AI Studio), OPENAI_API_KEY, or ANTHROPIC_API_KEY in your Supabase Edge Function secrets. See EDGE_FUNCTIONS_SETUP.md for setup instructions.",
          configured_providers: [],
        }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Determine target provider (prefer user-requested if configured, else default to first available, preferring gemini)
    let selectedProvider = payload.provider || (geminiKey ? "gemini" : configuredProviders[0]);
    if (!configuredProviders.includes(selectedProvider)) {
      selectedProvider = configuredProviders[0] as "gemini" | "openai" | "claude";
    }

    // 3. Action Dispatcher
    if (payload.action === "chat") {
      return await handleChat(payload, selectedProvider, { geminiKey, openaiKey, claudeKey });
    } else if (payload.action === "generate_mcq") {
      return await handleGenerateMcq(payload, selectedProvider, { geminiKey, openaiKey, claudeKey });
    } else {
      return new Response(
        JSON.stringify({ error: "INVALID_ACTION", message: "Unsupported action." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: "INTERNAL_ERROR", message: err.message || "An unexpected error occurred." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// ============================================================================
// CHAT HANDLER
// ============================================================================
async function handleChat(
  req: ChatRequest,
  provider: string,
  keys: { geminiKey?: string; openaiKey?: string; claudeKey?: string }
) {
  const { messages, mode = "general", technology = "Computer Science" } = req;

  if (!messages || messages.length === 0) {
    return new Response(
      JSON.stringify({ error: "EMPTY_MESSAGES", message: "At least one message is required." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Build mode-specific system instructions
  let modeInstruction = "";
  switch (mode) {
    case "explain_concept":
      modeInstruction = `You are a beginner-friendly Computer Science tutor. Break down complex programming concepts in simple language using clear real-world analogies, step-by-step intuition, and short clean code examples.`;
      break;
    case "explain_code":
      modeInstruction = `You are an expert code analyst. Explain the provided code snippet line-by-line or block-by-block. Explain what each part does, how variables change state, and the overall time & space complexity.`;
      break;
    case "debug_code":
      modeInstruction = `You are a patient debugging specialist. Carefully identify syntax errors, runtime pitfalls, edge cases, and off-by-one errors in user code. Highlight why the bug happens and provide the corrected code snippet with best practices.`;
      break;
    case "theory_notes":
      modeInstruction = `You are an educational study notes author. Generate concise, exam-ready revision notes with bullet points, key definitions, important formulas, and quick interview takeaways.`;
      break;
    default:
      modeInstruction = `You are the Coding with Shankking94 AI Learning Assistant. You provide helpful, encouraging, and accurate programming guidance across Java, Python, C, C++, JavaScript, SQL, DSA, and modern software development.`;
  }

  const systemPrompt = `${modeInstruction}\nTarget Technology: ${technology}.\nFormat all code blocks using markdown syntax with the correct language tag (e.g., \`\`\`java, \`\`\`python). Keep responses clean and well-structured.`;

  if (provider === "gemini" && keys.geminiKey) {
    return await callGeminiChat(messages, systemPrompt, keys.geminiKey);
  } else if (provider === "openai" && keys.openaiKey) {
    return await callOpenAiChat(messages, systemPrompt, keys.openaiKey);
  } else if (provider === "claude" && keys.claudeKey) {
    return await callClaudeChat(messages, systemPrompt, keys.claudeKey);
  }

  throw new Error(`Provider ${provider} is not configured.`);
}

// ============================================================================
// MCQ GENERATION HANDLER
// ============================================================================
async function handleGenerateMcq(
  req: GenerateMcqRequest,
  provider: string,
  keys: { geminiKey?: string; openaiKey?: string; claudeKey?: string }
) {
  const {
    source_type,
    text,
    image_base64,
    image_mime_type = "image/jpeg",
    subject = "Computer Science",
    difficulty = "Medium",
    question_count = 5,
  } = req;

  const validCount = Math.min(Math.max(Number(question_count) || 5, 1), 10);

  if (source_type === "image" && !image_base64) {
    return new Response(
      JSON.stringify({ error: "MISSING_IMAGE", message: "Please provide an image for image-based MCQ generation." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  if ((source_type === "text" || source_type === "topic") && (!text || text.trim().length < 3)) {
    return new Response(
      JSON.stringify({ error: "MISSING_TEXT", message: "Please enter a topic or paste study notes to generate MCQs." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const instructionPrompt = `
You are an expert Computer Science educator. Generate exactly ${validCount} single-correct-answer Multiple Choice Questions (MCQs) for the subject "${subject}" at "${difficulty}" difficulty.
${source_type === "image" ? "Analyze the uploaded study material / textbook image carefully and generate MCQs based on its readable content." : `Generate MCQs based on this input material:\n"""\n${text}\n"""`}

STRICT REQUIREMENTS:
1. Generate EXACTLY ${validCount} questions.
2. Every question must have EXACTLY 4 distinct answer choices labeled 'A', 'B', 'C', and 'D'.
3. Exactly ONE option must be correct. 'correct_answer' must be one of 'A', 'B', 'C', or 'D'.
4. Include an in-depth explanation explaining WHY the correct option is right and why the other options are wrong.
5. If the question involves code, include a clean 'code_snippet' field (or null if purely conceptual).
6. Return ONLY valid JSON in the exact structure below. Do not include markdown code fence formatting like \`\`\`json or \`\`\`.

EXPECTED JSON SCHEMA:
[
  {
    "question_text": "What is the time complexity of searching an element in a balanced Binary Search Tree?",
    "code_snippet": null,
    "options": [
      { "label": "A", "text": "O(1)" },
      { "label": "B", "text": "O(log n)" },
      { "label": "C", "text": "O(n)" },
      { "label": "D", "text": "O(n log n)" }
    ],
    "correct_answer": "B",
    "explanation": "In a balanced BST, the height of the tree is O(log n). Each comparison halves the remaining search space, giving logarithmic time complexity.",
    "difficulty": "${difficulty}"
  }
]
`;

  let rawOutput = "";
  if (provider === "gemini" && keys.geminiKey) {
    rawOutput = await callGeminiMcq(instructionPrompt, source_type, image_base64, image_mime_type, keys.geminiKey);
  } else if (provider === "openai" && keys.openaiKey) {
    rawOutput = await callOpenAiMcq(instructionPrompt, source_type, image_base64, image_mime_type, keys.openaiKey);
  } else if (provider === "claude" && keys.claudeKey) {
    rawOutput = await callClaudeMcq(instructionPrompt, source_type, image_base64, image_mime_type, keys.claudeKey);
  }

  // Parse and validate questions
  const cleanJson = cleanJsonResponse(rawOutput);
  let parsedQuestions: any[];
  try {
    parsedQuestions = JSON.parse(cleanJson);
    if (!Array.isArray(parsedQuestions)) throw new Error("Parsed response is not an array");
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: "MALFORMED_AI_RESPONSE",
        message: "The AI model generated an unparseable response. Please try again with a clearer prompt.",
        raw_output: rawOutput.slice(0, 300),
      }),
      { status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Validate each question strictly
  const validatedQuestions = parsedQuestions
    .filter((q) => {
      const hasText = q.question_text && typeof q.question_text === "string" && q.question_text.trim().length > 5;
      const hasOptions = Array.isArray(q.options) && q.options.length === 4;
      const hasAnswer = ["A", "B", "C", "D"].includes(String(q.correct_answer).toUpperCase());
      const hasExplanation = q.explanation && typeof q.explanation === "string" && q.explanation.trim().length > 5;
      return hasText && hasOptions && hasAnswer && hasExplanation;
    })
    .map((q, idx) => ({
      id: `gen-q-${Date.now()}-${idx + 1}`,
      question_text: q.question_text.trim(),
      code_snippet: q.code_snippet ? q.code_snippet.trim() : null,
      options: q.options.map((opt: any, oIdx: number) => ({
        label: ["A", "B", "C", "D"][oIdx],
        text: typeof opt === "string" ? opt.trim() : String(opt.text || "").trim(),
      })),
      correct_answer: String(q.correct_answer).toUpperCase().trim(),
      explanation: q.explanation.trim(),
      difficulty: q.difficulty || difficulty,
    }));

  if (validatedQuestions.length === 0) {
    return new Response(
      JSON.stringify({
        error: "NO_VALID_QUESTIONS",
        message: "Could not extract valid MCQs from the provided material. Ensure the text or image is clear and readable.",
      }),
      { status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  return new Response(
    JSON.stringify({
      questions: validatedQuestions,
      total_count: validatedQuestions.length,
      provider,
      subject,
      difficulty,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// ============================================================================
// GEMINI ADAPTER (Google AI Studio Free Tier API)
// ============================================================================
async function callGeminiChat(messages: any[], systemPrompt: string, apiKey: string) {
  const contents = [
    { role: "user", parts: [{ text: `SYSTEM INSTRUCTIONS: ${systemPrompt}` }] },
    ...messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
  ];

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents }),
    }
  );

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Gemini API Error (${res.status}): ${errorText}`);
  }

  const data = await res.json();
  const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response received.";
  return new Response(JSON.stringify({ reply, provider: "gemini", model: "gemini-1.5-flash" }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function callGeminiMcq(
  prompt: string,
  sourceType: string,
  imageBase64: string | undefined,
  mimeType: string,
  apiKey: string
): Promise<string> {
  const parts: any[] = [{ text: prompt }];

  if (sourceType === "image" && imageBase64) {
    const cleanB64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, "");
    parts.unshift({
      inline_data: {
        mime_type: mimeType,
        data: cleanB64,
      },
    });
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { response_mime_type: "application/json" },
      }),
    }
  );

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Gemini MCQ Error (${res.status}): ${errorText}`);
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
}

// ============================================================================
// OPENAI ADAPTER
// ============================================================================
async function callOpenAiChat(messages: any[], systemPrompt: string, apiKey: string) {
  const formattedMessages = [{ role: "system", content: systemPrompt }, ...messages];
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: "gpt-4o-mini", messages: formattedMessages, temperature: 0.7 }),
  });
  if (!res.ok) throw new Error(`OpenAI Chat Error (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const reply = data.choices?.[0]?.message?.content || "No response received.";
  return new Response(JSON.stringify({ reply, provider: "openai", model: "gpt-4o-mini" }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function callOpenAiMcq(
  prompt: string,
  sourceType: string,
  imageBase64: string | undefined,
  mimeType: string,
  apiKey: string
): Promise<string> {
  let content: any = prompt;
  if (sourceType === "image" && imageBase64) {
    const cleanB64 = imageBase64.startsWith("data:") ? imageBase64 : `data:${mimeType};base64,${imageBase64}`;
    content = [
      { type: "text", text: prompt },
      { type: "image_url", image_url: { url: cleanB64 } },
    ];
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content }],
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) throw new Error(`OpenAI MCQ Error (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || "[]";
}

// ============================================================================
// CLAUDE ADAPTER
// ============================================================================
async function callClaudeChat(messages: any[], systemPrompt: string, apiKey: string) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-3-5-haiku-20241022",
      max_tokens: 1500,
      system: systemPrompt,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    }),
  });
  if (!res.ok) throw new Error(`Claude Chat Error (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const reply = data.content?.[0]?.text || "No response received.";
  return new Response(JSON.stringify({ reply, provider: "claude", model: "claude-3-5-haiku" }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function callClaudeMcq(
  prompt: string,
  sourceType: string,
  imageBase64: string | undefined,
  mimeType: string,
  apiKey: string
): Promise<string> {
  const content: any[] = [{ type: "text", text: prompt }];
  if (sourceType === "image" && imageBase64) {
    const cleanB64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, "");
    content.unshift({
      type: "image",
      source: {
        type: "base64",
        media_type: mimeType,
        data: cleanB64,
      },
    });
  }

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-3-5-haiku-20241022",
      max_tokens: 2500,
      messages: [{ role: "user", content }],
    }),
  });

  if (!res.ok) throw new Error(`Claude MCQ Error (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return data.content?.[0]?.text || "[]";
}

// Helper to strip markdown JSON fences
function cleanJsonResponse(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json/, "").replace(/```$/, "").trim();
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```/, "").replace(/```$/, "").trim();
  }
  // If response is wrapped in an outer object e.g. {"questions": [...]}
  if (cleaned.startsWith("{") && cleaned.includes('"questions"')) {
    try {
      const obj = JSON.parse(cleaned);
      if (Array.isArray(obj.questions)) return JSON.stringify(obj.questions);
    } catch {}
  }
  return cleaned;
}
