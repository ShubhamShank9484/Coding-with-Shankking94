# API Configuration & Free-Tier Limits Guide

> **Project:** Coding with Shankking94  
> **Rule:** Only genuinely free API tiers are integrated. Never introduce paid fallbacks.

---

## 1. Google Gemini API (Free Tier)

### Free Quota Overview
- **Model:** `gemini-1.5-flash` / `gemini-2.0-flash`
- **Rate Limits (Official Free Tier):**
  - 15 RPM (Requests Per Minute)
  - 1,000,000 TPM (Tokens Per Minute)
  - 1,500 RPD (Requests Per Day)
- **Cost:** \$0.00 / month forever under free tier limits.
- **Acquiring Free Key:**
  1. Visit [Google AI Studio](https://aistudio.google.com/).
  2. Click **Get API key**.
  3. Create key in a new free project.
  4. Store key exclusively inside Supabase Edge Function environment variable: `GEMINI_API_KEY`.

### Quota Exhaustion Handling
When the 15 RPM or daily cap is approached:
- The backend returns HTTP `429 Too Many Requests` with a human-readable message:  
  *"The free daily AI generation quota has been temporarily reached. Please retry in a few moments, or explore our curated question bank and saved questions."*
- Never switch to paid OpenAI or Claude APIs.
- Existing saved questions, coding solutions, and compiler practice remain 100% available.

---

## 2. OneCompiler Free Iframe Integration

### Free Tier Details
- **Provider:** OneCompiler (https://onecompiler.com/)
- **Integration Mode:** Responsive iframe embed with URL parameters (`?listenToEvents=true&hideNew=true&hideTitle=true&codeChangeEvent=true`).
- **Supported Languages:** Java, Python, C, C++, JavaScript, SQL.
- **Cost:** 100% free embed widget.
- **Policy:** Third-party execution is sandboxed inside OneCompiler's embedded iframe. No paid Judge0 or paid cloud execution workers are used.

---

## 3. Supabase Free Plan Limits

| Resource | Free Tier Allowance | Our Utilization Strategy |
|---|---|---|
| **Database Size** | 500 MB | Clean relational data, text, JSON; binary images stored in Supabase Storage or external CDNs. |
| **Auth MAU** | 50,000 Active Users | Plenty for educational community and student accounts. |
| **Storage** | 1 GB Free | Optimized compressed image uploads for study notes and diagrams. |
| **Edge Function Invocations** | 500,000 / month | Efficient caching and client rate limiting ensure usage remains well within limits. |
| **Egress Bandwidth** | 5 GB / month | Optimized asset payloads, static hosting via Vercel CDN. |
