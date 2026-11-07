import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Layers,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Check,
  Eye,
  Settings,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Code2,
  Image as ImageIcon,
  FileText,
  Table as TableIcon,
  HelpCircle,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import {
  TemplateBlock,
  BlockType,
  TemplateCategory,
  ImagePosition,
} from '@/types/template';
import { saveCustomTemplate, getTemplateById } from '@/services/templateService';
import { useAuth } from '@/hooks/useAuth';

const AVAILABLE_BLOCK_TYPES: { type: BlockType; label: string; icon: any; defaultTitle: string }[] = [
  { type: 'intro', label: 'Introduction', icon: FileText, defaultTitle: 'Introduction' },
  { type: 'heading', label: 'Section Heading', icon: Layers, defaultTitle: 'Main Section' },
  { type: 'paragraph', label: 'Paragraph / Body', icon: FileText, defaultTitle: 'Detailed Explanation' },
  { type: 'code', label: 'Source Code Block', icon: Code2, defaultTitle: 'Source Code Implementation' },
  { type: 'image', label: 'Standalone Image', icon: ImageIcon, defaultTitle: 'Illustration / Diagram' },
  { type: 'image_text', label: 'Image with Text', icon: ImageIcon, defaultTitle: 'Architecture & Overview' },
  { type: 'example_io', label: 'Input / Output Example', icon: HelpCircle, defaultTitle: 'Example Input & Output' },
  { type: 'table', label: 'Data Table', icon: TableIcon, defaultTitle: 'Comparison Table' },
  { type: 'note', label: 'Key Note Callout', icon: FileText, defaultTitle: 'Important Principle' },
  { type: 'warning', label: 'Warning Callout', icon: AlertCircle, defaultTitle: 'Critical Warning' },
  { type: 'tip', label: 'Pro Tip Box', icon: Sparkles, defaultTitle: 'Interview Pro-Tip' },
  { type: 'list', label: 'Bullet / Numbered List', icon: Layers, defaultTitle: 'Summary Checklist' },
  { type: 'blockquote', label: 'Blockquote', icon: FileText, defaultTitle: 'Key Takeaway Quote' },
  { type: 'conclusion', label: 'Conclusion', icon: Check, defaultTitle: 'Conclusion & Next Steps' },
  { type: 'custom_html', label: 'Custom HTML Block', icon: Code2, defaultTitle: 'Custom Embed / Widget' },
];

export const CustomTemplateBuilderPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<TemplateCategory>('coding');
  const [defaultImagePlacement, setDefaultImagePlacement] = useState<ImagePosition>('right');
  const [visibility, setVisibility] = useState<'global' | 'private'>('private');
  const [blocks, setBlocks] = useState<TemplateBlock[]>([
    { id: 'b-1', type: 'intro', title: 'Introduction', required: true, placeholder: 'Opening introduction...' },
    { id: 'b-2', type: 'paragraph', title: 'Problem & Concept', headingLevel: 2, placeholder: 'Concept details...' },
    { id: 'b-3', type: 'code', title: 'Algorithm Source Code', language: 'java', headingLevel: 2 },
    { id: 'b-4', type: 'conclusion', title: 'Conclusion', headingLevel: 2 },
  ]);

  const [previewModalOpen, setPreviewModalOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Load existing template if editing
  useEffect(() => {
    if (id) {
      const load = async () => {
        const existing = await getTemplateById(id, user?.id, isAdmin);
        if (existing) {
          setName(existing.name);
          setDescription(existing.description);
          setCategory(existing.category);
          setDefaultImagePlacement(existing.defaultImagePlacement);
          setVisibility(existing.visibility);
          if (existing.blocks && existing.blocks.length > 0) {
            setBlocks(existing.blocks);
          }
        }
      };
      load();
    }
  }, [id, user?.id, isAdmin]);

  // Block handlers
  const handleAddBlock = (type: BlockType, defaultTitle: string) => {
    const newBlock: TemplateBlock = {
      id: `block-${Date.now()}`,
      type,
      title: defaultTitle,
      headingLevel: 2,
      placeholder: `Enter content for ${defaultTitle}...`,
      language: type === 'code' ? 'java' : undefined,
    };
    setBlocks((prev) => [...prev, newBlock]);
  };

  const handleRemoveBlock = (blockId: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== blockId));
  };

  const handleDuplicateBlock = (block: TemplateBlock) => {
    const dup: TemplateBlock = {
      ...block,
      id: `block-${Date.now()}`,
      title: `${block.title} (Copy)`,
    };
    const idx = blocks.findIndex((b) => b.id === block.id);
    const newBlocks = [...blocks];
    newBlocks.splice(idx + 1, 0, dup);
    setBlocks(newBlocks);
  };

  const handleMoveBlock = (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === blocks.length - 1)) {
      return;
    }
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const newBlocks = [...blocks];
    const [moved] = newBlocks.splice(index, 1);
    newBlocks.splice(targetIndex, 0, moved);
    setBlocks(newBlocks);
  };

  const handleBlockChange = (blockId: string, updates: Partial<TemplateBlock>) => {
    setBlocks((prev) => prev.map((b) => (b.id === blockId ? { ...b, ...updates } : b)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Please enter a template name.');
      return;
    }

    if (blocks.length === 0) {
      alert('Please add at least one section block to your template.');
      return;
    }

    setIsSubmitting(true);
    try {
      const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const result = await saveCustomTemplate(
        {
          name: name.trim(),
          slug,
          description: description.trim(),
          category,
          icon: category === 'coding' ? 'Code2' : category === 'technology' ? 'Cpu' : 'Layers',
          defaultImagePlacement,
          visibility: isAdmin && visibility === 'global' ? 'global' : 'private',
          isSystem: false,
          blocks,
        },
        user?.id,
        isAdmin
      );

      setFeedback(result.isLocal ? 'Template saved to local storage!' : 'Template saved to your template library!');
      setTimeout(() => {
        navigate('/editor/templates');
      }, 1200);
    } catch (err: any) {
      console.error('Failed to save template:', err);
      alert('Failed to save template: ' + (err.message || 'Unknown error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-300">
      {/* Toast Feedback */}
      {feedback && (
        <div className="fixed top-20 right-6 z-50 p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <Link
            to="/editor/templates"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {id ? 'Edit Article Template' : 'Custom Template Builder'}
            </h1>
            <p className="text-xs text-slate-500">
              Drag, order, configure and save reusable educational section layouts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPreviewModalOpen(true)}
            leftIcon={<Eye className="w-3.5 h-3.5" />}
          >
            Preview Structure
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSave}
            isLoading={isSubmitting}
            leftIcon={<Check className="w-4 h-4" />}
          >
            Save Reusable Template
          </Button>
        </div>
      </div>

      {/* Main Builder Grid: Left Settings, Right Drag/Drop Blocks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Template Metadata & Settings (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <Settings className="w-4 h-4 text-brand" />
              <span>Template Settings</span>
            </h2>

            {/* Template Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Template Name <span className="text-brand">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dynamic Programming Master Template"
                className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain the purpose of this layout..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TemplateCategory)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand font-medium"
              >
                <option value="coding">Coding Solutions</option>
                <option value="technology">Technology Articles</option>
                <option value="theory">Theory & Notes</option>
                <option value="project">Project Ideas</option>
                <option value="tutorial">Tutorials</option>
                <option value="media">Image & Text Articles</option>
                <option value="interview">Q&A / Interviews</option>
                <option value="general">General / Blog</option>
                <option value="custom">Custom My Templates</option>
              </select>
            </div>

            {/* Default Image Positioning */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Default Image Placement
              </label>
              <select
                value={defaultImagePlacement}
                onChange={(e) => setDefaultImagePlacement(e.target.value as ImagePosition)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand font-medium"
              >
                <option value="right">Right (with fluid text wrapping)</option>
                <option value="left">Left (with fluid text wrapping)</option>
                <option value="top">Top (Banner)</option>
                <option value="center">Centered</option>
                <option value="full_width">Full Width</option>
              </select>
            </div>

            {/* Visibility (Admin only can make global) */}
            {isAdmin && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Access Visibility (Admin)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibility('private')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      visibility === 'private'
                        ? 'border-brand bg-brand/10 text-brand'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    Private (My Account)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility('global')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      visibility === 'global'
                        ? 'border-brand bg-brand/10 text-brand'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    Global (Shared)
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Add Block Palette */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Add Block Type</span>
              <span className="text-[10px] text-slate-400 font-mono">16 Available</span>
            </h3>
            <div className="grid grid-cols-1 gap-1.5 max-h-[320px] overflow-y-auto pr-1">
              {AVAILABLE_BLOCK_TYPES.map(({ type, label, icon: Icon, defaultTitle }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleAddBlock(type, defaultTitle)}
                  className="w-full flex items-center justify-between p-2 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-brand hover:bg-brand/5 text-xs text-left text-slate-700 dark:text-slate-300 font-medium transition-all group"
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 text-brand group-hover:scale-110 transition-transform" />
                    <span>{label}</span>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-brand" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Active Block Sequence (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Template Section Blocks ({blocks.length})
            </span>
            <span className="text-[11px] text-slate-400">
              Reorder, configure title, hierarchy, and required flags
            </span>
          </div>

          {blocks.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 space-y-2">
              <Layers className="w-10 h-10 mx-auto text-slate-400 opacity-60" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                No section blocks in this template yet.
              </p>
              <p className="text-[11px] text-slate-500">
                Click any block from the left palette to add sections to your custom layout.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {blocks.map((block, index) => (
                <div
                  key={block.id}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 group hover:border-brand/40 transition-colors"
                >
                  {/* Block Header & Reorder Controls */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div className="flex items-center gap-0.5 text-slate-400">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => handleMoveBlock(index, 'up')}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                          title="Move block up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === blocks.length - 1}
                          onClick={() => handleMoveBlock(index, 'down')}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                          title="Move block down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono text-xs flex items-center justify-center font-bold shrink-0">
                        {index + 1}
                      </span>

                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono uppercase font-bold shrink-0">
                        {block.type}
                      </span>

                      <input
                        type="text"
                        value={block.title}
                        onChange={(e) => handleBlockChange(block.id, { title: e.target.value })}
                        className="flex-1 min-w-0 px-2 py-1 text-xs font-bold rounded-lg border border-transparent hover:border-slate-300 dark:hover:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:border-brand"
                      />
                    </div>

                    {/* Actions: Duplicate, Required Toggle, Delete */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer pr-2">
                        <input
                          type="checkbox"
                          checked={block.required || false}
                          onChange={(e) => handleBlockChange(block.id, { required: e.target.checked })}
                          className="rounded text-brand focus:ring-brand"
                        />
                        <span>Req</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => handleDuplicateBlock(block)}
                        title="Duplicate section"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveBlock(block.id)}
                        title="Delete section"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Block Properties Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    {/* Placeholder input */}
                    <div>
                      <input
                        type="text"
                        placeholder="Guidance placeholder for authors..."
                        value={block.placeholder || ''}
                        onChange={(e) => handleBlockChange(block.id, { placeholder: e.target.value })}
                        className="w-full px-2.5 py-1 text-[11px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-brand"
                      />
                    </div>

                    {/* Type-specific property */}
                    {block.type === 'code' ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400">Language:</span>
                        <select
                          value={block.language || 'java'}
                          onChange={(e) => handleBlockChange(block.id, { language: e.target.value })}
                          className="flex-1 px-2 py-1 text-[11px] font-mono rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                        >
                          <option value="java">Java</option>
                          <option value="python">Python</option>
                          <option value="cpp">C++</option>
                          <option value="javascript">JavaScript</option>
                          <option value="bash">Bash</option>
                        </select>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400">Heading:</span>
                        <select
                          value={block.headingLevel || 2}
                          onChange={(e) => handleBlockChange(block.id, { headingLevel: Number(e.target.value) as 2 | 3 | 4 })}
                          className="px-2 py-1 text-[11px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                        >
                          <option value={2}>H2 Subheading</option>
                          <option value={3}>H3 Section</option>
                          <option value={4}>H4 Minor</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Preview Wireframe Modal */}
      {previewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-xl max-h-[85vh] overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Eye className="w-4 h-4 text-brand" />
                Template Wireframe Structure
              </span>
              <button
                type="button"
                onClick={() => setPreviewModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              <div className="p-3 rounded-xl bg-brand/10 border border-brand/20">
                <h3 className="text-sm font-bold text-brand">{name || 'Untitled Template'}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{description || 'No description provided.'}</p>
                <div className="mt-2 text-[10px] font-mono text-slate-500">
                  Category: {category} • Image Placement: {defaultImagePlacement}
                </div>
              </div>
              <div className="space-y-2 pt-2">
                {blocks.map((b, i) => (
                  <div
                    key={b.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-400">{i + 1}.</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{b.title}</span>
                      {b.required && <span className="text-[10px] text-brand font-semibold">Req</span>}
                    </div>
                    <span className="text-[10px] font-mono bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded text-slate-600 dark:text-slate-300">
                      {b.type}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setPreviewModalOpen(false)}>
                Done Inspecting
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
