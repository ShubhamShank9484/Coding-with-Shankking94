import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { Layout } from '@/components/layout/Layout';
import { HomePage } from '@/pages/HomePage';
import { SettingsPage } from '@/pages/SettingsPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { BookOpen, Sparkles, CheckSquare, Terminal, FolderGit2 } from 'lucide-react';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/learn"
            element={
              <PlaceholderPage
                title="Dynamic Learning Hub"
                moduleNumber={7}
                description="Browse articles, study notes, and programming problems across Java, Python, C++, DSA, and Computer Science theory."
                icon={<BookOpen className="w-8 h-8" />}
              />
            }
          />
          <Route
            path="/learn/:slug"
            element={
              <PlaceholderPage
                title="Article & Coding Solution Display"
                moduleNumber={8}
                description="Syntax-highlighted code blocks, multi-language solutions, step-by-step approaches, time/space complexities, and interview points."
                icon={<BookOpen className="w-8 h-8" />}
              />
            }
          />
          <Route
            path="/practice"
            element={
              <PlaceholderPage
                title="MCQ Practice Arena"
                moduleNumber={13}
                description="Timed and untimed MCQ quizzes with GATE, MCA, and Placement filters, instant scoring, explanations, and 90/10 smart revision."
                icon={<CheckSquare className="w-8 h-8" />}
              />
            }
          />
          <Route
            path="/ai-generator"
            element={
              <PlaceholderPage
                title="Shankking AI Learning Agent"
                moduleNumber={11}
                description="Upload study photos, paste notes, or submit article URLs to generate verified MCQs, code-output challenges, and Q&A using free online AI."
                icon={<Sparkles className="w-8 h-8" />}
              />
            }
          />
          <Route
            path="/compiler"
            element={
              <PlaceholderPage
                title="Online Compiler Subsystem"
                moduleNumber={18}
                description="Interactive, sandboxed multi-language code execution for Java, Python, C, C++, and JavaScript powered by OneCompiler embed."
                icon={<Terminal className="w-8 h-8" />}
              />
            }
          />
          <Route
            path="/projects"
            element={
              <PlaceholderPage
                title="Project Ideas Library"
                moduleNumber={17}
                description="Curated real-world project specifications, architectures, and implementation blueprints organized from beginner to advanced."
                icon={<FolderGit2 className="w-8 h-8" />}
              />
            }
          />
          <Route path="/settings" element={<SettingsPage />} />
          <Route
            path="*"
            element={
              <PlaceholderPage
                title="Page Under Construction"
                moduleNumber={1}
                description="This route is part of our modular rollout. Please return to the homepage to explore currently implemented features."
                icon={<BookOpen className="w-8 h-8" />}
              />
            }
          />
        </Routes>
      </Layout>
    </ThemeProvider>
  );
};

export default App;
