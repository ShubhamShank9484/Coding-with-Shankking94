# Developer & Local Setup Guide

> **Project:** Coding with Shankking94  
> **Target Environment:** Node.js v18+ (tested on v24), npm v9+

---

## 1. Prerequisites

- **Node.js**: Version 18.0.0 or later (check with `node -v`).
- **npm**: Version 9.0.0 or later (check with `npm -v`).
- **Git**: Installed and accessible on PATH.
- **Supabase Account (Free Tier)**: https://supabase.com/ (For database, authentication, and storage).
- **Google AI Studio Account (Free Tier)**: https://aistudio.google.com/ (For Google Gemini API free key).

---

## 2. Local Installation Steps

### Step 1: Clone or Navigate to the Workspace
```bash
cd "c:\Users\LENOVO\Downloads\Coding with Shankking94"
```

### Step 2: Install Node Dependencies
```bash
npm install
```

### Step 3: Configure Environment Variables
Copy the `.env.example` file to create `.env`:
```bash
cp .env.example .env
```
Populate `.env` with your free-tier keys:
- `VITE_SUPABASE_URL`: Your Supabase Project URL.
- `VITE_SUPABASE_ANON_KEY`: Your Supabase Project Public Anonymous Key.

> **Note:** Never add your Supabase `service_role` secret or Gemini private API key to the frontend `.env` file! AI keys are securely held in Supabase Edge Function environment secrets.

### Step 4: Run the Development Server
```bash
npm run dev
```
Open your browser at `http://localhost:5173` to explore the live application.

### Step 5: Verify the Production Build
```bash
npm run build
npm run preview
```

---

## 3. Directory Layout

```
Coding with Shankking94/
├── public/                 # Static brand assets, favicon, manifest
├── src/
│   ├── assets/             # Brand logos, illustrations
│   ├── components/         # Reusable modular UI components
│   │   ├── common/         # Button, Card, Badge, Modal, Input
│   │   ├── layout/         # Navbar, Footer, MobileNav, Layout
│   │   ├── home/           # Hero, Pillars, Categories, Features, Articles
│   │   ├── learning/       # ArticleReader, CodeBlock, DifficultyTag
│   │   ├── practice/       # MCQCard, Timer, ScoreBoard
│   │   ├── compiler/       # OneCompilerEmbed, LanguageSelector
│   │   └── admin/          # ModerationTable, PostManager
│   ├── config/             # Brand config, constants, menu routes
│   ├── context/            # ThemeContext, AuthContext, QuizContext
│   ├── hooks/              # Custom hooks (useTheme, useQuiz, useDebounce)
│   ├── pages/              # Routed view pages (Home, Learn, Practice, etc.)
│   ├── services/           # Supabase client, Free Gemini Edge client, LocalStore
│   ├── types/              # TypeScript interfaces and domain models
│   ├── utils/              # Text similarity, date formatting, sanitization
│   ├── App.tsx             # Root component with routing
│   ├── index.css           # Tailwind directives and CSS variables
│   └── main.tsx            # Entry point
├── index.html              # HTML shell with meta tags and Google fonts
├── package.json            # Dependencies and scripts
├── tailwind.config.js      # Custom brand palette, fonts, animation
├── tsconfig.json           # TypeScript configuration
└── vite.config.ts          # Vite configuration
```
