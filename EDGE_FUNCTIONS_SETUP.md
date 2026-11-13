# Supabase Edge Functions Configuration Guide

## Module 10: Multi-Provider AI Engine Setup

The AI Learning Assistant and MCQ Generator use server-side Supabase Edge Functions (`ai-engine`) to interact securely with AI providers without exposing API keys to the browser.

---

### 1. Recommended Free Provider: Google Gemini

Google AI Studio provides a free tier for Gemini 1.5 Flash (including multimodal vision support for studying uploaded textbook photos).

1. Obtain a free API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Set the secret in your Supabase project:
   ```bash
   supabase secrets set GEMINI_API_KEY="your-gemini-api-key"
   ```

---

### 2. Optional Secondary Providers

If you also wish to support OpenAI or Anthropic:

- **OpenAI (GPT-4o-mini)**:
  ```bash
  supabase secrets set OPENAI_API_KEY="sk-..."
  ```
- **Anthropic Claude (Claude 3.5 Haiku)**:
  ```bash
  supabase secrets set ANTHROPIC_API_KEY="sk-ant-..."
  ```

---

### 3. Deploying the Edge Function

Deploy the function to your connected Supabase project:

```bash
supabase functions deploy ai-engine --no-verify-jwt
```

> **Note:** `--no-verify-jwt` allows public/guest visitors to consult the AI assistant and generate practice MCQs without needing an authenticated account. Authenticated students' JWTs are still passed in the `Authorization` header when signed in.

---

### 4. Local Development & Testing

During local testing or when no external API key is configured, the application renders a configuration notice or can operate in educational test mode (`shankking94_test_ai`) for automated verification.
