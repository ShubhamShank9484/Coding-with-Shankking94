import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Layers,
  Columns,
  Eye,
  Download,
  Edit3,
  Code2,
  Trash2,
  Plus,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  HardDrive,
  AlertCircle,
  FileCode,
  Image as ImageIcon,
  ChevronDown,
  X,
  Send,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import {
  ArticleTemplate,
  FormArticleData,
  TemplateBlock,
  ImageConfig,
  DifficultyLevel,
  BlockType,
  TableConfig,
  ExampleIO,
} from '@/types/template';
import { PostRecord } from '@/types/post';
import { getTemplateById, saveCustomTemplate } from '@/services/templateService';
import {
  getPostById,
  saveDraft,
  savePrivate,
  submitForApproval,
  approveAndPublish,
  approveAndSchedule,
} from '@/services/postService';
import { SYSTEM_TEMPLATES } from '@/data/systemTemplates';
import { generateArticleHtml } from '@/utils/articleHtmlGenerator';
import { EditorPreview } from '@/components/editor/EditorPreview';
import { ImageEditorModal } from '@/components/editor/image/ImageEditorModal';
import { PublishingSettingsPanel } from '@/components/editor/publishing/PublishingSettingsPanel';
import { useAuth } from '@/hooks/useAuth';

const PROGRAMMING_LANGUAGES = [
  'java',
  'python',
  'cpp',
  'c',
  'javascript',
  'typescript',
  'go',
  'rust',
  'sql',
  'bash',
  'html',
  'css',
];

const CATEGORIES = [
  'Data Structures & Algorithms',
  'Java Core & Advanced',
  'Python Development',
  'Web Development & Frameworks',
  'Computer Science Theory',
  'System Design & Architecture',
  'Database Engineering',
  'Interview Preparation',
];

export const FormEditorPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const templateParam = searchParams.get('template') || 'coding-solution';

  const [activeTemplate, setActiveTemplate] = useState<ArticleTemplate | null>(null);
  const [title, setTitle] = useState<string>('Binary Search in Descending Array');
  const [shortDescription, setShortDescription] = useState<string>(
    'Optimal O(log N) algorithm and complete Java implementation for searching sorted descending arrays.'
  );
  const [category, setCategory] = useState<string>('Data Structures & Algorithms');
  const [subcategory, setSubcategory] = useState<string>('Searching Algorithms');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Medium');
  const [language, setLanguage] = useState<string>('java');
  const [tagInput, setTagInput] = useState<string>('DSA, Binary Search, Java, Interview');

  // Form values keyed by block id
  const [blockValues, setBlockValues] = useState<Record<string, string>>({});
  const [blockImages, setBlockImages] = useState<Record<string, ImageConfig>>({});
  const [blockTables, setBlockTables] = useState<Record<string, TableConfig>>({});
  const [blockExamples, setBlockExamples] = useState<Record<string, ExampleIO>>({});
  const [blockLists, setBlockLists] = useState<Record<string, string[]>>({});
  const [customBlocks, setCustomBlocks] = useState<TemplateBlock[]>([]);

  // UI state
  const [splitPreview, setSplitPreview] = useState<boolean>(true);
  const [isFullscreenPreviewOpen, setIsFullscreenPreviewOpen] = useState<boolean>(false);
  const [activeEditingImageBlockId, setActiveEditingImageBlockId] = useState<string | null>(null);
  const [isAddBlockModalOpen, setIsAddBlockModalOpen] = useState<boolean>(false);
  const [isSaveTemplateModalOpen, setIsSaveTemplateModalOpen] = useState<boolean>(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState<boolean>(false);
  const [saveTemplateName, setSaveTemplateName] = useState<string>('');
  const [saveTemplateCategory, setSaveTemplateCategory] = useState<string>('custom');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Module 6: Publishing & Post State
  const queryPostId = searchParams.get('id');
  const [isPublishingPanelOpen, setIsPublishingPanelOpen] = useState<boolean>(false);
  const [isPublishSaving, setIsPublishSaving] = useState<boolean>(false);
  const [currentPost, setCurrentPost] = useState<Partial<PostRecord>>({
    title: 'Binary Search in Descending Array',
    slug: 'binary-search-descending-array',
    category: 'Data Structures & Algorithms',
    tags: ['DSA', 'Binary Search', 'Java'],
    status: 'draft',
    editor_type: 'form',
  });

  const debounceTimerRef = useRef<number | null>(null);

  // Storage key for local autosave
  const effectiveUserId = user?.id || (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true' ? 'test_student_uuid' : 'guest');
  const storageKey = `shankking94_form_draft_${effectiveUserId}`;

  // 1. Load active template
  useEffect(() => {
    const loadTemplate = async () => {
      const t = (await getTemplateById(templateParam, user?.id, isAdmin)) || SYSTEM_TEMPLATES[0];
      setActiveTemplate(t);

      // Populate default block values if empty
      const initialValues: Record<string, string> = {};
      const initialImages: Record<string, ImageConfig> = {};
      const initialTables: Record<string, TableConfig> = {};
      const initialExamples: Record<string, ExampleIO> = {};
      const initialLists: Record<string, string[]> = {};

      t.blocks.forEach((b) => {
        if (b.placeholder) initialValues[b.id] = b.placeholder;
        if (b.defaultImageConfig?.url) {
          initialImages[b.id] = {
            url: b.defaultImageConfig.url,
            caption: b.defaultImageConfig.caption,
            altText: b.defaultImageConfig.altText,
            position: b.defaultImageConfig.position || 'right',
            shape: b.defaultImageConfig.shape || 'rounded',
            size: b.defaultImageConfig.size || 'medium',
            textWrap: b.defaultImageConfig.textWrap ?? true,
          };
        }
        if (b.tableConfig) initialTables[b.id] = b.tableConfig;
        if (b.exampleIo) initialExamples[b.id] = b.exampleIo;
        if (b.placeholder && b.type === 'list') {
          initialLists[b.id] = b.placeholder.split('\n');
        }
      });

      // Try restoring local draft first
      try {
        const rawDraft = localStorage.getItem(storageKey);
        if (rawDraft) {
          const parsed: FormArticleData = JSON.parse(rawDraft);
          if (parsed.templateId === t.id || parsed.templateId === t.slug) {
            if (parsed.title) setTitle(parsed.title);
            if (parsed.shortDescription) setShortDescription(parsed.shortDescription);
            if (parsed.category) setCategory(parsed.category);
            if (parsed.subcategory) setSubcategory(parsed.subcategory);
            if (parsed.difficulty) setDifficulty(parsed.difficulty);
            if (parsed.language) setLanguage(parsed.language);
            if (parsed.tags) setTagInput(parsed.tags.join(', '));
            if (parsed.blockValues) setBlockValues(parsed.blockValues);
            if (parsed.blockImages) setBlockImages(parsed.blockImages);
            if (parsed.blockTables) setBlockTables(parsed.blockTables);
            if (parsed.blockExamples) setBlockExamples(parsed.blockExamples);
            if (parsed.blockLists) setBlockLists(parsed.blockLists);
            if (parsed.customBlocks) setCustomBlocks(parsed.customBlocks);
            return;
          }
        }
      } catch (err) {
        console.warn('Failed to restore form draft:', err);
      }

      setBlockValues(initialValues);
      setBlockImages(initialImages);
      setBlockTables(initialTables);
      setBlockExamples(initialExamples);
      setBlockLists(initialLists);
    };

    loadTemplate();
  }, [templateParam, user?.id, isAdmin, storageKey]);

  // Load existing post if id query param exists
  useEffect(() => {
    if (queryPostId) {
      getPostById(queryPostId).then((found) => {
        if (found) {
          setCurrentPost(found);
          if (found.title) setTitle(found.title);
          if (found.category) setCategory(found.category);
          if (found.subcategory) setSubcategory(found.subcategory);
          if (found.tags) setTagInput(found.tags.join(', '));
          if (found.form_data) {
            const fd = found.form_data;
            if (fd.shortDescription) setShortDescription(fd.shortDescription);
            if (fd.difficulty) setDifficulty(fd.difficulty);
            if (fd.language) setLanguage(fd.language);
            if (fd.blockValues) setBlockValues(fd.blockValues);
            if (fd.blockImages) setBlockImages(fd.blockImages);
            if (fd.blockTables) setBlockTables(fd.blockTables);
            if (fd.blockExamples) setBlockExamples(fd.blockExamples);
            if (fd.blockLists) setBlockLists(fd.blockLists);
            if (fd.customBlocks) setCustomBlocks(fd.customBlocks);
          }
          setStatusFeedback(`Loaded post: "${found.title}"`);
          setTimeout(() => setStatusFeedback(null), 3500);
        }
      });
    }
  }, [queryPostId]);

  // 2. Debounced Local Autosave
  useEffect(() => {
    setSaveStatus('unsaved');
    if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);

    debounceTimerRef.current = window.setTimeout(() => {
      setSaveStatus('saving');
      try {
        const now = new Date().toISOString();
        const data: FormArticleData = {
          templateId: activeTemplate?.id || templateParam,
          title,
          shortDescription,
          category,
          subcategory,
          difficulty,
          language,
          tags: tagInput.split(',').map((t) => t.trim()).filter(Boolean),
          blockValues,
          blockImages,
          blockTables,
          blockExamples,
          blockLists,
          customBlocks,
          lastSavedAt: now,
        };
        localStorage.setItem(storageKey, JSON.stringify(data));
        const timeStr = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastSavedTime(timeStr);
        setSaveStatus('saved');
      } catch (err) {
        console.error('Failed to autosave form draft:', err);
        setSaveStatus('unsaved');
      }
    }, 1200);

    return () => {
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    };
  }, [
    title,
    shortDescription,
    category,
    subcategory,
    difficulty,
    language,
    tagInput,
    blockValues,
    blockImages,
    blockTables,
    blockExamples,
    blockLists,
    customBlocks,
    activeTemplate,
    templateParam,
    storageKey,
  ]);

  // Current Form Article Data bundle
  const currentFormData: FormArticleData = {
    templateId: activeTemplate?.id || templateParam,
    title,
    shortDescription,
    category,
    subcategory,
    difficulty,
    language,
    tags: tagInput.split(',').map((t) => t.trim()).filter(Boolean),
    blockValues,
    blockImages,
    blockTables,
    blockExamples,
    blockLists,
    customBlocks,
  };

  // Generate live HTML
  const generatedHtml = generateArticleHtml(currentFormData, activeTemplate || undefined);

  // Field change handler
  const handleBlockValueChange = (blockId: string, value: string) => {
    setBlockValues((prev) => ({ ...prev, [blockId]: value }));
  };

  // Delete a block from form
  const handleDeleteBlock = (blockId: string) => {
    setCustomBlocks((prev) => prev.filter((b) => b.id !== blockId));
    setBlockValues((prev) => {
      const copy = { ...prev };
      delete copy[blockId];
      return copy;
    });
  };

  // Add custom block
  const handleAddBlock = (type: BlockType, blockTitle: string) => {
    const newBlock: TemplateBlock = {
      id: `custom-block-${Date.now()}`,
      type,
      title: blockTitle.trim() || 'New Section',
      headingLevel: 2,
      placeholder: 'Enter content for this section...',
    };
    setCustomBlocks((prev) => [...prev, newBlock]);
    setIsAddBlockModalOpen(false);
  };

  // Transfer to Module 4 Editor (Compose View or HTML View)
  const handleHandoffToModule4 = (targetMode: 'compose' | 'html') => {
    navigate('/editor/html', {
      state: {
        incomingHtml: generatedHtml,
        incomingTitle: title,
        targetMode,
      },
    });
  };

  // Export HTML download
  const handleDownloadHtml = () => {
    try {
      const blob = new Blob([generatedHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const filename = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'article'}.html`;
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setStatusFeedback(`Exported "${filename}" successfully!`);
      setTimeout(() => setStatusFeedback(null), 3000);
    } catch (err) {
      alert('Failed to download HTML.');
    }
  };

  // Save current form layout as custom template (Section 10)
  const handleSaveAsTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveTemplateName.trim()) return;

    const allBlocks = [...(activeTemplate?.blocks || []), ...customBlocks];
    const newTemplate = {
      name: saveTemplateName.trim(),
      slug: saveTemplateName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      description: `Custom template generated from "${title}"`,
      category: (saveTemplateCategory as any) || 'custom',
      icon: 'Layers',
      isSystem: false,
      visibility: 'private' as const,
      blocks: allBlocks,
      defaultImagePlacement: 'right' as const,
    };

    const result = await saveCustomTemplate(newTemplate, user?.id, isAdmin);
    setIsSaveTemplateModalOpen(false);
    setStatusFeedback(
      result.isLocal
        ? 'Template saved locally!'
        : 'Template saved to your cloud library!'
    );
    setTimeout(() => setStatusFeedback(null), 3500);
  };

  // Clear form
  const handleClearForm = () => {
    localStorage.removeItem(storageKey);
    setTitle('');
    setShortDescription('');
    setBlockValues({});
    setBlockImages({});
    setCustomBlocks([]);
    setIsClearModalOpen(false);
    setStatusFeedback('Form fields cleared.');
    setTimeout(() => setStatusFeedback(null), 3000);
  };

  const allBlocksToDisplay = [...(activeTemplate?.blocks || []), ...customBlocks];

  // Module 6: Publishing Workflow Handlers
  const getEffectiveAuthor = () => {
    const testId = typeof window !== 'undefined' && localStorage.getItem('shankking94_test_auth') === 'true'
      ? 'test_student_uuid'
      : 'f49368ee-0000-0000-0000-000000000000';
    return {
      id: user?.id || testId,
      email: user?.email || (testId === 'test_student_uuid' ? 'student@example.com' : 'shankking94@example.com'),
      fullName: user?.user_metadata?.full_name || (isAdmin ? 'Admin' : 'Student Author'),
    };
  };

  const handleSaveDraft = async () => {
    setIsPublishSaving(true);
    try {
      const author = getEffectiveAuthor();
      const saved = await saveDraft(
        {
          ...currentPost,
          title,
          category,
          subcategory,
          tags: tagInput.split(',').map((t) => t.trim()).filter(Boolean),
          content_html: generatedHtml,
          excerpt: shortDescription,
          editor_type: 'form',
          form_data: currentFormData,
        },
        author.id,
        author
      );
      setCurrentPost(saved);
      setStatusFeedback('Draft saved successfully!');
      setTimeout(() => setStatusFeedback(null), 3500);
    } catch (err: any) {
      alert(`Failed to save draft: ${err.message}`);
    } finally {
      setIsPublishSaving(false);
    }
  };

  const handleSavePrivate = async () => {
    setIsPublishSaving(true);
    try {
      const author = getEffectiveAuthor();
      const saved = await savePrivate(
        {
          ...currentPost,
          title,
          category,
          subcategory,
          tags: tagInput.split(',').map((t) => t.trim()).filter(Boolean),
          content_html: generatedHtml,
          excerpt: shortDescription,
          editor_type: 'form',
          form_data: currentFormData,
        },
        author.id,
        author
      );
      setCurrentPost(saved);
      setStatusFeedback('Saved as private article!');
      setTimeout(() => setStatusFeedback(null), 3500);
    } catch (err: any) {
      alert(`Failed to save private post: ${err.message}`);
    } finally {
      setIsPublishSaving(false);
    }
  };

  const handleSubmitForApproval = async (notes?: string) => {
    setIsPublishSaving(true);
    try {
      const author = getEffectiveAuthor();
      let postToSubmit = currentPost;
      const payload: Partial<PostRecord> = {
        ...currentPost,
        title,
        category,
        subcategory,
        tags: tagInput.split(',').map((t) => t.trim()).filter(Boolean),
        content_html: generatedHtml,
        excerpt: shortDescription,
        editor_type: 'form',
        form_data: currentFormData,
      };
      if (!postToSubmit.id) {
        postToSubmit = await saveDraft(payload, author.id, author);
      } else {
        postToSubmit = await saveDraft({ ...payload, id: postToSubmit.id }, author.id, author);
      }
      const submitted = await submitForApproval(postToSubmit.id!, author.email, notes);
      setCurrentPost(submitted);
      setStatusFeedback('Submitted for admin review!');
      setTimeout(() => setStatusFeedback(null), 4000);
    } catch (err: any) {
      alert(`Failed to submit for approval: ${err.message}`);
    } finally {
      setIsPublishSaving(false);
    }
  };

  const handlePublishNow = async (customDateUtc?: string) => {
    if (!isAdmin) {
      alert('Only administrators can publish articles.');
      return;
    }
    setIsPublishSaving(true);
    try {
      const author = getEffectiveAuthor();
      let targetPost = currentPost;
      const payload: Partial<PostRecord> = {
        ...currentPost,
        title,
        category,
        subcategory,
        tags: tagInput.split(',').map((t) => t.trim()).filter(Boolean),
        content_html: generatedHtml,
        excerpt: shortDescription,
        editor_type: 'form',
        form_data: currentFormData,
      };
      if (!targetPost.id) {
        targetPost = await saveDraft(payload, author.id, author);
      }
      const published = await approveAndPublish(targetPost.id!, author.id, author.email, customDateUtc);
      setCurrentPost(published);
      setStatusFeedback('Article published live to the platform!');
      setTimeout(() => setStatusFeedback(null), 4000);
    } catch (err: any) {
      alert(`Failed to publish: ${err.message}`);
    } finally {
      setIsPublishSaving(false);
    }
  };

  const handleSchedule = async (scheduledDateUtc: string) => {
    if (!isAdmin) {
      alert('Only administrators can schedule articles.');
      return;
    }
    setIsPublishSaving(true);
    try {
      const author = getEffectiveAuthor();
      let targetPost = currentPost;
      const payload: Partial<PostRecord> = {
        ...currentPost,
        title,
        category,
        subcategory,
        tags: tagInput.split(',').map((t) => t.trim()).filter(Boolean),
        content_html: generatedHtml,
        excerpt: shortDescription,
        editor_type: 'form',
        form_data: currentFormData,
      };
      if (!targetPost.id) {
        targetPost = await saveDraft(payload, author.id, author);
      }
      const scheduled = await approveAndSchedule(targetPost.id!, author.id, author.email, scheduledDateUtc);
      setCurrentPost(scheduled);
      setStatusFeedback('Article scheduled successfully!');
      setTimeout(() => setStatusFeedback(null), 4000);
    } catch (err: any) {
      alert(`Failed to schedule article: ${err.message}`);
    } finally {
      setIsPublishSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Toast Feedback */}
      {statusFeedback && (
        <div className="fixed top-20 right-6 z-50 p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4" />
          <span>{statusFeedback}</span>
        </div>
      )}

      {/* Editor Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        {/* Left: Active Template Badge & Autosave */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/editor/templates"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-brand transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-brand" />
            <span>Template: {activeTemplate?.name || 'Custom'}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </Link>

          {/* Autosave Status Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-500">
            {saveStatus === 'saving' ? (
              <>
                <Clock className="w-3 h-3 text-amber-500 animate-spin" />
                <span className="text-amber-600 dark:text-amber-400 font-semibold">Autosaving...</span>
              </>
            ) : saveStatus === 'saved' && lastSavedTime ? (
              <>
                <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                <span>Form saved locally at {lastSavedTime}</span>
              </>
            ) : (
              <>
                <HardDrive className="w-3 h-3 text-slate-400" />
                <span>Local Form Active</span>
              </>
            )}
          </div>
        </div>

        {/* Right Actions: Previews, Handoffs, Clear */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Toggle Split Preview */}
          <Button
            variant={splitPreview ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setSplitPreview(!splitPreview)}
            leftIcon={<Columns className="w-3.5 h-3.5" />}
            className="hidden lg:inline-flex"
          >
            Split Preview
          </Button>

          {/* Fullscreen Preview */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsFullscreenPreviewOpen(true)}
            leftIcon={<Eye className="w-3.5 h-3.5" />}
          >
            Preview
          </Button>

          {/* Publish / Settings Button (Module 6) */}
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsPublishingPanelOpen(true)}
            leftIcon={<Send className="w-3.5 h-3.5" />}
            className="shadow-brand font-bold"
            title="Open Blogger-Style Publishing Settings Panel"
          >
            Publish / Settings
          </Button>

          {/* Save as Template */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSaveTemplateName(`${title} Template`);
              setIsSaveTemplateModalOpen(true);
            }}
            leftIcon={<BookmarkPlus className="w-3.5 h-3.5 text-brand" />}
            title="Save this structured layout as a reusable template"
          >
            Save as Template
          </Button>

          {/* Handoff to Module 4: Compose View */}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleHandoffToModule4('compose')}
            leftIcon={<Edit3 className="w-3.5 h-3.5 text-brand" />}
            title="Open generated article in Module 4 Visual Compose Editor"
          >
            Edit in Compose
          </Button>

          {/* Handoff to Module 4: HTML View */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleHandoffToModule4('html')}
            leftIcon={<Code2 className="w-3.5 h-3.5" />}
            title="Open generated article in Module 4 CodeMirror HTML Editor"
          >
            &lt;HTML&gt; View
          </Button>

          {/* Download HTML */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadHtml}
            leftIcon={<Download className="w-3.5 h-3.5" />}
            title="Download clean article .html file"
          >
            Export
          </Button>

          {/* Clear Form */}
          <button
            type="button"
            onClick={() => setIsClearModalOpen(true)}
            title="Clear all form fields"
            className="p-2 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Workspace: Left Form Fields, Right Live Preview */}
      <div className={`grid gap-6 ${splitPreview ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}>
        {/* Left Column: Structured Form Fields (7 cols if split, 12 if single) */}
        <div className={`${splitPreview ? 'lg:col-span-7' : 'w-full'} space-y-6`}>
          {/* General Information Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <FileCode className="w-4 h-4 text-brand" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                1. General Article Metadata
              </h2>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Post Title <span className="text-brand">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Binary Search in a Descending Sorted Array..."
                className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                maxLength={150}
              />
            </div>

            {/* Short Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Short Description / Summary
              </label>
              <textarea
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Brief summary explaining what students will learn in this article..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>

            {/* Category & Subcategory */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Subcategory (Optional)
                </label>
                <input
                  type="text"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  placeholder="e.g. Arrays, Pointers, Memory"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
            </div>

            {/* Difficulty, Language & Tags */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Difficulty Level
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand font-medium"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                  <option value="Expert">Expert</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Language / Stack
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand font-mono font-medium"
                >
                  {PROGRAMMING_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Keywords / Tags
                </label>
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="DSA, Binary Search, Java"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
            </div>
          </div>

          {/* Predefined & Custom Content Blocks */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Article Content Sections ({allBlocksToDisplay.length})
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAddBlockModalOpen(true)}
                leftIcon={<Plus className="w-3.5 h-3.5 text-brand" />}
              >
                Add Extra Section
              </Button>
            </div>

            {allBlocksToDisplay.map((block, idx) => {
              const currentVal = blockValues[block.id] ?? '';
              const imageConfig = blockImages[block.id] || block.defaultImageConfig;

              return (
                <div
                  key={block.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 transition-colors"
                >
                  {/* Block Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono text-xs flex items-center justify-center font-bold">
                        {idx + 1}
                      </span>
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{block.title}</span>
                          {block.required && <span className="text-brand">*</span>}
                        </span>
                        {block.description && (
                          <p className="text-[11px] text-slate-500">{block.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Image Action for this block */}
                      <button
                        type="button"
                        onClick={() => setActiveEditingImageBlockId(block.id)}
                        title="Configure section image"
                        className={`p-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 transition-colors ${
                          imageConfig?.url
                            ? 'border-brand bg-brand/10 text-brand'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white'
                        }`}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline text-[11px]">
                          {imageConfig?.url ? 'Edit Image' : '+ Image'}
                        </span>
                      </button>

                      {/* Delete button (for custom or non-required blocks) */}
                      {!block.required && (
                        <button
                          type="button"
                          onClick={() => handleDeleteBlock(block.id)}
                          title="Remove this optional section"
                          className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Active Image Thumbnail Pill if present */}
                  {imageConfig?.url && (
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <img
                          src={imageConfig.url}
                          alt="Thumbnail"
                          className="w-10 h-10 rounded-lg object-cover border border-slate-300 dark:border-slate-600 shrink-0"
                        />
                        <div className="truncate">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate block">
                            {imageConfig.caption || 'Section Illustration'}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            Pos: {imageConfig.position} • Size: {imageConfig.size} • Shape: {imageConfig.shape}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = { ...blockImages };
                          delete updated[block.id];
                          setBlockImages(updated);
                        }}
                        className="text-[11px] text-red-500 hover:underline shrink-0 font-medium"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  {/* Block Content Input depending on BlockType */}
                  {block.type === 'code' ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <span>Language: {block.language || language}</span>
                        <span>Multi-line code snippet</span>
                      </div>
                      <textarea
                        rows={7}
                        value={currentVal}
                        onChange={(e) => handleBlockValueChange(block.id, e.target.value)}
                        placeholder={block.placeholder || '// Enter code implementation...'}
                        className="w-full p-3 font-mono text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-900 text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand"
                      />
                    </div>
                  ) : block.type === 'example_io' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                          Example Input
                        </label>
                        <input
                          type="text"
                          value={blockExamples[block.id]?.input || ''}
                          onChange={(e) =>
                            setBlockExamples((prev) => ({
                              ...prev,
                              [block.id]: {
                                input: e.target.value,
                                output: prev[block.id]?.output || '',
                                explanation: prev[block.id]?.explanation || '',
                              },
                            }))
                          }
                          placeholder="nums = [1, 2, 3], target = 2"
                          className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                          Example Output
                        </label>
                        <input
                          type="text"
                          value={blockExamples[block.id]?.output || ''}
                          onChange={(e) =>
                            setBlockExamples((prev) => ({
                              ...prev,
                              [block.id]: {
                                input: prev[block.id]?.input || '',
                                output: e.target.value,
                                explanation: prev[block.id]?.explanation || '',
                              },
                            }))
                          }
                          placeholder="1"
                          className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  ) : block.type === 'table' ? (
                    <div className="space-y-2">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden">
                          <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
                            <tr>
                              {(blockTables[block.id]?.headers || ['Metric', 'Complexity', 'Justification']).map(
                                (header, hIdx) => (
                                  <th key={hIdx} className="px-3 py-2 border border-slate-200 dark:border-slate-700 text-left">
                                    {header}
                                  </th>
                                )
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {(
                              blockTables[block.id]?.rows || [
                                ['Time Complexity', 'O(log N)', 'Binary halving.'],
                                ['Space Complexity', 'O(1)', 'Constant memory.'],
                              ]
                            ).map((row, rIdx) => (
                              <tr key={rIdx}>
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="px-3 py-2 border border-slate-200 dark:border-slate-700">
                                    <input
                                      type="text"
                                      value={cell}
                                      onChange={(e) => {
                                        const currentTable = blockTables[block.id] || block.tableConfig || {
                                          headers: ['Metric', 'Complexity', 'Justification'],
                                          rows: [],
                                        };
                                        const newRows = currentTable.rows.map((r, ri) =>
                                          ri === rIdx ? r.map((c, ci) => (ci === cIdx ? e.target.value : c)) : r
                                        );
                                        setBlockTables((prev) => ({
                                          ...prev,
                                          [block.id]: { ...currentTable, rows: newRows },
                                        }));
                                      }}
                                      className="w-full bg-transparent text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
                                    />
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <textarea
                      rows={block.type === 'intro' ? 3 : block.type === 'note' || block.type === 'tip' ? 2 : 4}
                      value={currentVal}
                      onChange={(e) => handleBlockValueChange(block.id, e.target.value)}
                      placeholder={block.placeholder || 'Write section content here...'}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand leading-relaxed"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Live Article Sandboxed Preview (5 cols if split) */}
        {splitPreview && (
          <div className="lg:col-span-5 hidden lg:flex flex-col min-h-[650px] sticky top-24">
            <EditorPreview title={title} htmlContent={generatedHtml} />
          </div>
        )}
      </div>

      {/* Fullscreen Preview Modal */}
      {isFullscreenPreviewOpen && (
        <div className="fixed inset-0 z-50 p-4 sm:p-8 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center">
          <div className="w-full max-w-5xl h-[90vh]">
            <EditorPreview
              title={title}
              htmlContent={generatedHtml}
              isModal
              onClose={() => setIsFullscreenPreviewOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Image Editor & Crop Modal for a specific block */}
      {activeEditingImageBlockId && (
        <ImageEditorModal
          isOpen={true}
          initialConfig={blockImages[activeEditingImageBlockId]}
          onClose={() => setActiveEditingImageBlockId(null)}
          onSave={(config) => {
            setBlockImages((prev) => ({
              ...prev,
              [activeEditingImageBlockId]: config,
            }));
            setActiveEditingImageBlockId(null);
          }}
          onDelete={() => {
            setBlockImages((prev) => {
              const copy = { ...prev };
              delete copy[activeEditingImageBlockId];
              return copy;
            });
            setActiveEditingImageBlockId(null);
          }}
        />
      )}

      {/* Add Block Modal */}
      {isAddBlockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-brand" />
                Add Extra Content Block
              </span>
              <button
                type="button"
                onClick={() => setIsAddBlockModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { type: 'paragraph', label: 'Paragraph / Body' },
                { type: 'code', label: 'Source Code Block' },
                { type: 'image_text', label: 'Image with Text' },
                { type: 'table', label: 'Data Table' },
                { type: 'note', label: 'Important Note' },
                { type: 'warning', label: 'Warning Callout' },
                { type: 'tip', label: 'Pro Tip Box' },
                { type: 'list', label: 'Bullet / Numbered List' },
                { type: 'conclusion', label: 'Conclusion Block' },
                { type: 'custom_html', label: 'Custom HTML Block' },
              ].map(({ type, label }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleAddBlock(type as BlockType, label)}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand hover:bg-brand/5 text-left font-semibold text-slate-700 dark:text-slate-300 transition-colors"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Save Current Layout as Template Modal (Section 10) */}
      {isSaveTemplateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <BookmarkPlus className="w-4 h-4 text-brand" />
                Save Layout as Template
              </span>
              <button
                type="button"
                onClick={() => setIsSaveTemplateModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAsTemplate} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Template Name
                </label>
                <input
                  type="text"
                  required
                  value={saveTemplateName}
                  onChange={(e) => setSaveTemplateName(e.target.value)}
                  placeholder="e.g. My Binary Search Template"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Category
                </label>
                <select
                  value={saveTemplateCategory}
                  onChange={(e) => setSaveTemplateCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <option value="coding">Coding Solutions</option>
                  <option value="technology">Technology Articles</option>
                  <option value="theory">Theory & Notes</option>
                  <option value="tutorial">Tutorials</option>
                  <option value="custom">Custom My Templates</option>
                </select>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                This extracts the current section outline ({allBlocksToDisplay.length} blocks) into a reusable template without copying private article text.
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setIsSaveTemplateModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Template
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Clear Confirmation Modal */}
      {isClearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-red-600 font-bold text-sm">
              <AlertCircle className="w-5 h-5" />
              <span>Clear Working Form?</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              This will clear the current title and all block values from your local draft. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setIsClearModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="danger" size="sm" onClick={handleClearForm}>
                Clear All Fields
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Blogger-Style Publishing Settings Slide-over Panel (Module 6) */}
      <PublishingSettingsPanel
        isOpen={isPublishingPanelOpen}
        onClose={() => setIsPublishingPanelOpen(false)}
        post={{
          ...currentPost,
          title,
          category,
          subcategory,
          tags: tagInput.split(',').map((t) => t.trim()).filter(Boolean),
          content_html: generatedHtml,
          excerpt: shortDescription,
        }}
        onPostChange={(updates) => setCurrentPost((prev) => ({ ...prev, ...updates }))}
        onSaveDraft={handleSaveDraft}
        onSavePrivate={handleSavePrivate}
        onSubmitForApproval={handleSubmitForApproval}
        onPublishNow={handlePublishNow}
        onSchedule={handleSchedule}
        isAdmin={isAdmin}
        isSaving={isPublishSaving}
        currentPostId={currentPost.id}
      />
    </div>
  );
};
