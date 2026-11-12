import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { Layout } from '@/components/layout/Layout';
import { HomePage } from '@/pages/HomePage';
import { SettingsPage } from '@/pages/SettingsPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { UnauthorizedPage } from '@/pages/UnauthorizedPage';
import { HtmlEditorPage } from '@/pages/HtmlEditorPage';
import { TemplateLibraryPage } from '@/pages/TemplateLibraryPage';
import { FormEditorPage } from '@/pages/FormEditorPage';
import { CustomTemplateBuilderPage } from '@/pages/CustomTemplateBuilderPage';
import { PublicArticlePage } from '@/pages/PublicArticlePage';
import { LearningHubPage } from '@/pages/LearningHubPage';
import { CategoryDetailPage } from '@/pages/CategoryDetailPage';
import { LearningSearchPage } from '@/pages/LearningSearchPage';
import { TagArticlesPage } from '@/pages/TagArticlesPage';
import { AdminCategoriesPage } from '@/pages/AdminCategoriesPage';
import { CompilerPage } from '@/pages/CompilerPage';
import { StudentPostsPage } from '@/pages/StudentPostsPage';
import { AdminPostsPage } from '@/pages/AdminPostsPage';
import { AdminApprovalsPage } from '@/pages/AdminApprovalsPage';
import { AdminModerationDashboardPage } from '@/pages/AdminModerationDashboardPage';
import { AdminArticleReviewPage } from '@/pages/AdminArticleReviewPage';
import { StudentSubmissionsDashboardPage } from '@/pages/StudentSubmissionsDashboardPage';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AdminRoute } from '@/components/auth/AdminRoute';
import { BookOpen, Sparkles, CheckSquare, FolderGit2, Bookmark } from 'lucide-react';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Layout>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/learn" element={<LearningHubPage />} />
            <Route path="/learn/search" element={<LearningSearchPage />} />
            <Route path="/learn/tags/:tagSlug" element={<TagArticlesPage />} />
            <Route path="/learn/categories/:categorySlug" element={<CategoryDetailPage />} />
            <Route path="/learn/categories/:categorySlug/:subcategorySlug" element={<CategoryDetailPage />} />
            <Route path="/learn/:slug" element={<PublicArticlePage />} />
            <Route path="/learn/:category/:slug" element={<PublicArticlePage />} />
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
            <Route path="/compiler" element={<CompilerPage />} />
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

            {/* Auth Public Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Protected Student Routes */}
            <Route
              path="/editor/templates"
              element={
                <ProtectedRoute>
                  <TemplateLibraryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/editor/form"
              element={
                <ProtectedRoute>
                  <FormEditorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/editor/templates/create"
              element={
                <ProtectedRoute>
                  <CustomTemplateBuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/editor/templates/edit/:id"
              element={
                <ProtectedRoute>
                  <CustomTemplateBuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/editor/html"
              element={
                <ProtectedRoute>
                  <HtmlEditorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/my-posts"
              element={
                <ProtectedRoute>
                  <StudentPostsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/submissions"
              element={
                <ProtectedRoute>
                  <StudentSubmissionsDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/submissions/:postId"
              element={
                <ProtectedRoute>
                  <StudentSubmissionsDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-saved-questions"
              element={
                <ProtectedRoute>
                  <PlaceholderPage
                    title="My Saved Questions"
                    moduleNumber={14}
                    description="Personal bookmark repository for MCQs, coding challenges, and study notes with custom folders."
                    icon={<Bookmark className="w-8 h-8" />}
                  />
                </ProtectedRoute>
              }
            />

            {/* Protected Admin Routes */}
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/posts"
              element={
                <AdminRoute>
                  <AdminPostsPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/moderation"
              element={
                <AdminRoute>
                  <AdminModerationDashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/moderation/reports"
              element={
                <AdminRoute>
                  <AdminModerationDashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/moderation/:postId"
              element={
                <AdminRoute>
                  <AdminArticleReviewPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/categories"
              element={
                <AdminRoute>
                  <AdminCategoriesPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/approvals"
              element={
                <AdminRoute>
                  <AdminApprovalsPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />

            {/* Catch-all 404 Route */}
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
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
