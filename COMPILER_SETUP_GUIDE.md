# Online Compiler Integration Guide (OneCompiler Free Embed)
## Coding with Shankking94 – Full-Stack Coding Knowledge & AI Learning Platform (Module 8)

This guide documents the architecture, configuration, security protocols, language mappings, and component integration for the **Online Compiler Subsystem** implemented in **Module 8**.

---

## 1. Architectural Overview

Module 8 integrates a real, multi-language online programming environment into **Coding with Shankking94** without introducing any paid compiler APIs, paid execution servers, or self-hosted container infrastructure.

The implementation provides dual-presence availability:
1. **Dedicated Online Compiler Workspace (`/compiler`)**: A full-featured development environment supporting 12+ popular programming languages, language switching, starter templates, temporary workspace persistence, fullscreen editing, and documentation.
2. **Inline Compiler Inside Published Articles**: Seamless integration with the Public Article Reader (`/learn/:slug`), allowing visitors to execute, test, and edit code snippets directly within educational articles without modifying the published content.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       Coding with Shankking94                               │
├──────────────────────────────────────┬──────────────────────────────────────┤
│    Dedicated Workspace (/compiler)   │   Inline Article Reader (/learn/:s)  │
│  - 12 Featured Languages             │  - CodeBlockWithCompiler Component   │
│  - Quick Language Switcher           │  - Language Badge & Filename         │
│  - Reset to Boilerplate              │  - "Copy Code" (Preserves Indent)    │
│  - Fullscreen Editor Mode            │  - "Run Code" (Expands Inline Embed) │
│  - Local Workspace Autosave          │  - "Open in Compiler" (Safe Handoff) │
└──────────────────┬───────────────────┴──────────────────┬───────────────────┘
                   │                                      │
                   ▼                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                 OneCompiler Official Free Embed Editor                      │
│        (https://onecompiler.com/embed/<language>?theme=...&...)             │
│  - Isolated Execution Sandbox (scripts, forms, modals, popups)              │
│  - Strict Origin PostMessage Validation (https://onecompiler.com)           │
│  - Standard Input (STDIN) & Output (STDOUT/STDERR) Execution Panels         │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. OneCompiler Official Free Embed Specifications

### 2.1 Embed URL Structure
The official embed is mounted inside an `<iframe>` container pointing to:
```
https://onecompiler.com/embed/<language>?<query_parameters>
```

### 2.2 Supported Query Parameters

| Parameter | Type | Default | Purpose in Coding with Shankking94 |
| :--- | :--- | :--- | :--- |
| `theme` | string | `dark` / `light` | Synchronized with active Module 2 theme engine (`theme.isDarkMode`). |
| `listenToEvents` | boolean | `true` | Enables iframe to accept `postMessage` instructions from parent. |
| `codeChangeEvent` | boolean | `true` | Allows parent application to capture editor modifications. |
| `hideTitle` | boolean | `true` | Hides provider header in favor of Shankking94 UI styling. |
| `hideLanguageSelection` | boolean | `true` | Uses our custom interactive language selector with category filtering. |
| `hideNew` | boolean | `true` | Hides redundant new file creation buttons. |
| `hideNewFileOption` | boolean | `true` | Declutters file drawer for single-file educational snippets. |
| `fontSize` | number | `14` | Sets comfortable typography for code reading and editing. |

> [!NOTE]
> The parameters `hideRun`, `hideStdin`, and `hideResult` are intentionally left disabled (`false`). The Run execution button, standard input tab, and output terminal remain accessible at all times.

---

## 3. Central Language Mapping & Normalization

All user, article, and CSS language aliases are mapped to verified OneCompiler language slugs via `normalizeLanguageId`:

```typescript
// src/config/compilerLanguages.ts
export const normalizeLanguageId = (rawLang?: string | null): string => {
  // Normalizes 'java', 'JAVA', 'language-java' -> 'java'
  // Normalizes 'py', 'python3', 'Python' -> 'python'
  // Normalizes 'c++', 'cpp' -> 'cpp'
  // Normalizes 'js', 'javascript', 'node' -> 'javascript'
  // Normalizes 'ts', 'typescript' -> 'typescript'
  // Normalizes 'c#', 'csharp', 'cs' -> 'csharp'
  // Normalizes 'sql', 'mysql' -> 'mysql'
  // Normalizes 'sh', 'shell', 'bash' -> 'bash'
};
```

### 3.1 Featured Languages (Top 12)

| Language | Identifier | Default File | Version / Environment |
| :--- | :--- | :--- | :--- |
| **Java** | `java` | `Main.java` | Java 17 / 21 LTS |
| **Python** | `python` | `main.py` | Python 3.11 |
| **C** | `c` | `main.c` | GCC 11+ |
| **C++** | `cpp` | `main.cpp` | C++20 (GCC) |
| **JavaScript** | `javascript` | `index.js` | Node.js LTS |
| **TypeScript** | `typescript` | `index.ts` | TypeScript 5.x |
| **C#** | `csharp` | `Program.cs` | .NET 8 |
| **PHP** | `php` | `index.php` | PHP 8.2+ |
| **Go** | `go` | `main.go` | Go 1.21+ |
| **Rust** | `rust` | `main.rs` | Rust 1.75+ |
| **SQL** | `mysql` | `query.sql` | MySQL 8.0 |
| **HTML / CSS / JS** | `html` | `index.html` | Modern Web Sandbox |

Extended languages supported via the searchable dropdown include: `kotlin`, `swift`, `ruby`, `bash`, `postgresql`, `sqlite`, `r`, `scala`, and `dart`.

---

## 4. Cross-Frame Communication (`postMessage`) Protocol

### 4.1 Security & Origin Verification
Cross-frame communication adheres to zero-trust origin rules:
- **Target Origin**: Outbound messages strictly use `'https://onecompiler.com'`. Wildcard targets (`'*'`) are forbidden.
- **Inbound Message Validation**:
  ```typescript
  if (event.origin !== 'https://onecompiler.com') return;
  if (iframeRef.current && event.source !== iframeRef.current.contentWindow) return;
  ```

### 4.2 Programmatic Code Loading (`populateCode`)
To deliver source code from an article or starter template into the editor without requiring copy-pasting:
```typescript
iframe.contentWindow.postMessage({
  eventType: 'populateCode',
  language: 'java',
  files: [
    {
      name: 'BinarySearchDescending.java',
      content: sourceCodeString,
    }
  ]
}, 'https://onecompiler.com');
```

### 4.3 Programmatic Execution (`triggerRun`)
To trigger code compilation and execution:
```typescript
iframe.contentWindow.postMessage({
  eventType: 'triggerRun'
}, 'https://onecompiler.com');
```

---

## 5. Reusable Components

### 5.1 `OneCompilerEmbed` (`src/components/compiler/OneCompilerEmbed.tsx`)
A production-ready React component wrapping the OneCompiler iframe with:
- Automatic Dark/Light mode synchronization.
- Initial code delivery with staggered retries to ensure internal editor readiness.
- Connection loading spinner with fallback to external tab if network is blocked.
- Fullscreen viewport expansion.
- Sandboxed permissions: `sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"`.

### 5.2 `CodeBlockWithCompiler` (`src/components/compiler/CodeBlockWithCompiler.tsx`)
A standalone, modular component for code examples supporting:
- Language badge with custom colors and icon.
- **Copy Code** button: Preserves indentation and line breaks, omits line numbers, and displays a temporary checkmark confirmation.
- **Run Code** button: Expands an inline OneCompiler drawer pre-populated with the exact code snippet.
- **Open in Compiler** button: Transfers code into `/compiler` using safe sessionStorage handoff.
- Prepared for future **Module 13 MCQ** integration via `questionContext` and `isExecutable` props.

### 5.3 `ArticleContentWithCompiler` (`src/components/article/ArticleContentWithCompiler.tsx`)
Enhances standard educational articles by automatically intercepting `<pre><code class="language-...">` blocks and replacing them with interactive `CodeBlockWithCompiler` instances while preserving 100% of the surrounding Blogger HTML formatting, `<style>` definitions, and highlight classes (`.highlight`, `.highlight-green`, etc.).

---

## 6. Article-to-Compiler Safe Handoff

When a reader clicks **"Open in Compiler"** on an article:
1. The code snippet, language, and article title are encapsulated into `CompilerHandoffPayload`.
2. The payload is validated for maximum size (capped at 250 KB) and stored in `sessionStorage` under `shankking94_compiler_handoff`.
3. The user is navigated to `/compiler`.
4. The Dedicated Compiler retrieves the code, populates the editor, displays a dismissible informational banner, and **immediately deletes** the `sessionStorage` entry to protect user privacy on shared computers.
5. Edits performed in the compiler do not alter the published article.

---

## 7. 100% Free-Tier Guarantee

This subsystem is built strictly within free-tier offerings:
- **No Paid APIs**: Uses OneCompiler's free iframe embedding.
- **No API Keys or Secrets**: No secret keys are stored or exposed in the frontend.
- **No Registration Required**: Visitors can write and run code immediately without signing up for OneCompiler.
- **No Backend Compute**: Compilation and execution execute on OneCompiler's infrastructure.
