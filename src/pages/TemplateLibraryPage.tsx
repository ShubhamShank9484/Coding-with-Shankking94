import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Star,
  Layers,
  Code2,
  Cpu,
  BookOpen,
  FolderGit2,
  ListOrdered,
  Image as ImageIcon,
  FileText,
  HelpCircle,
  Eye,
  ArrowRight,
  Sparkles,
  X,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { ArticleTemplate } from '@/types/template';
import { SYSTEM_TEMPLATES } from '@/data/systemTemplates';
import {
  getAllTemplates,
  getLocalCustomTemplates,
  getFavoriteTemplateIds,
  toggleFavoriteTemplate,
  getRecentTemplateIds,
  recordRecentTemplate,
  deleteCustomTemplate,
} from '@/services/templateService';
import { useAuth } from '@/hooks/useAuth';

// Icon map for dynamic template category icons
const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Code2,
  Cpu,
  BookOpen,
  FolderGit2,
  ListOrdered,
  Image: ImageIcon,
  FileText,
  HelpCircle,
  Layers,
};

const CATEGORIES: { key: string; label: string }[] = [
  { key: 'all', label: 'All Templates' },
  { key: 'coding', label: 'Coding Solutions' },
  { key: 'technology', label: 'Technology' },
  { key: 'theory', label: 'Theory & Notes' },
  { key: 'project', label: 'Project Ideas' },
  { key: 'tutorial', label: 'Tutorials' },
  { key: 'media', label: 'Image & Text' },
  { key: 'interview', label: 'Q&A / Interview' },
  { key: 'general', label: 'General / Blog' },
];

export const TemplateLibraryPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [templates, setTemplates] = useState<ArticleTemplate[]>(() => [
    ...SYSTEM_TEMPLATES,
    ...getLocalCustomTemplates(),
  ]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'all' | 'system' | 'custom' | 'favorites' | 'recents'>('all');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [previewTemplate, setPreviewTemplate] = useState<ArticleTemplate | null>(null);

  // Load templates and user favorites/recents
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await getAllTemplates(user?.id, isAdmin);
        setTemplates(data);
        setFavoriteIds(getFavoriteTemplateIds());
        setRecentIds(getRecentTemplateIds());
      } catch (err) {
        console.error('Failed to load templates:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.id, isAdmin]);

  const handleToggleFavorite = (e: React.MouseEvent, templateId: string) => {
    e.stopPropagation();
    toggleFavoriteTemplate(templateId);
    setFavoriteIds(getFavoriteTemplateIds());
  };

  const handleSelectTemplate = (template: ArticleTemplate) => {
    recordRecentTemplate(template.id);
    navigate(`/editor/form?template=${template.slug || template.id}`);
  };

  const handleDeleteTemplate = async (e: React.MouseEvent, templateId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this custom template? This action cannot be undone.')) return;

    await deleteCustomTemplate(templateId, user?.id, isAdmin);
    const updated = await getAllTemplates(user?.id, isAdmin);
    setTemplates(updated);
  };

  // Filtered templates calculation
  const filteredTemplates = useMemo(() => {
    return templates.filter((template) => {
      // Search filter
      const matchesSearch =
        template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        template.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        template.category.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      // Category filter
      if (selectedCategory !== 'all' && template.category !== selectedCategory) {
        return false;
      }

      // Tab filter
      if (activeTab === 'system') return template.isSystem;
      if (activeTab === 'custom') return !template.isSystem;
      if (activeTab === 'favorites') return favoriteIds.includes(template.id);
      if (activeTab === 'recents') return recentIds.includes(template.id);

      return true;
    });
  }, [templates, searchQuery, selectedCategory, activeTab, favoriteIds, recentIds]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-brand/10 text-brand text-xs font-bold uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Module 5 Content System</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Article Template Library
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Choose from ready-made educational layouts or build custom reusable templates with automated code blocks, diagrams, and section ordering.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Link to="/editor/form">
            <Button variant="outline" size="sm">
              Blank Form Editor
            </Button>
          </Link>
          <Link to="/editor/templates/create">
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              Create Custom Template
            </Button>
          </Link>
        </div>
      </div>

      {/* Search, Category Chips & View Tabs */}
      <div className="space-y-4">
        {/* Top Controls Bar: Search & Tabs */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search templates by title, keywords or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Collection Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                activeTab === 'all'
                  ? 'bg-white dark:bg-slate-900 text-brand shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All ({templates.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('system')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                activeTab === 'system'
                  ? 'bg-white dark:bg-slate-900 text-brand shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              System (8)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('custom')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                activeTab === 'custom'
                  ? 'bg-white dark:bg-slate-900 text-brand shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              My Templates ({templates.filter((t) => !t.isSystem).length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('favorites')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 transition-all ${
                activeTab === 'favorites'
                  ? 'bg-white dark:bg-slate-900 text-brand shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Favorites ({favoriteIds.length})</span>
            </button>
          </div>
        </div>

        {/* Category Horizontal Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
          {CATEGORIES.map(({ key, label }) => {
            const isSelected = selectedCategory === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedCategory(key)}
                className={`px-3 py-1.5 rounded-lg font-semibold shrink-0 transition-all ${
                  isSelected
                    ? 'bg-brand text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Template Cards Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 border-4 border-slate-200 dark:border-slate-800 border-t-brand rounded-full animate-spin" />
          <span className="text-xs font-semibold text-slate-500">Loading educational templates...</span>
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-8 space-y-3">
          <Layers className="w-12 h-12 mx-auto text-slate-400 opacity-60" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No matching templates found</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Try adjusting your search query, selecting a different category, or create a new custom template.
          </p>
          <div className="pt-2">
            <Link to="/editor/templates/create">
              <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                Build Custom Template
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredTemplates.map((template) => {
            const Icon = ICON_MAP[template.icon] || Layers;
            const isFav = favoriteIds.includes(template.id);
            const isRecent = recentIds.includes(template.id);

            return (
              <div
                key={template.id}
                className="group flex flex-col justify-between rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs hover:shadow-md hover:border-brand/40 transition-all duration-200 relative overflow-hidden"
              >
                {/* Top Row: Icon, Category Pill, Favorite Star */}
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isRecent && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 text-[10px] font-bold">
                          Recent
                        </span>
                      )}
                      {template.isSystem ? (
                        <Badge variant="outline" size="sm" className="text-[10px]">
                          System
                        </Badge>
                      ) : (
                        <Badge variant="brand" size="sm" className="text-[10px]">
                          Custom
                        </Badge>
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleToggleFavorite(e, template.id)}
                        title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        className={`p-1 rounded-md transition-colors ${
                          isFav ? 'text-amber-500 fill-amber-500' : 'text-slate-300 hover:text-slate-500 dark:hover:text-slate-400'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-brand transition-colors line-clamp-1">
                    {template.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {template.description}
                  </p>

                  {/* Mini-Wireframe Visual Structure Preview */}
                  <div className="my-4 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between text-slate-400 text-[10px] font-mono uppercase tracking-wider">
                      <span>{template.blocks.length} Sections</span>
                      <span>Pos: {template.defaultImagePlacement}</span>
                    </div>
                    <div className="space-y-1">
                      {template.blocks.slice(0, 3).map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
                          <span className="truncate">{b.title}</span>
                        </div>
                      ))}
                      {template.blocks.length > 3 && (
                        <span className="text-[10px] font-semibold text-slate-400 pl-3">
                          + {template.blocks.length - 3} more sections
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(template)}
                    className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-brand flex items-center gap-1 py-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {!template.isSystem && (template.ownerId === user?.id || isAdmin) && (
                      <button
                        type="button"
                        onClick={(e) => handleDeleteTemplate(e, template.id)}
                        title="Delete custom template"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleSelectTemplate(template)}
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      Use Template
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Template Full Details Modal */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{previewTemplate.name}</h3>
                  <span className="text-[11px] text-slate-500 uppercase tracking-wider font-mono">
                    Category: {previewTemplate.category} • Default Image: {previewTemplate.defaultImagePlacement}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Block Structure Inspection */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {previewTemplate.description}
              </p>

              <div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
                  Predefined Article Sections ({previewTemplate.blocks.length})
                </h4>
                <div className="space-y-2">
                  {previewTemplate.blocks.map((block, idx) => (
                    <div
                      key={block.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 flex items-start gap-3"
                    >
                      <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{block.title}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-mono">
                            {block.type}
                          </span>
                          {block.required && (
                            <span className="text-[10px] text-brand font-semibold">Required</span>
                          )}
                        </div>
                        {block.description && (
                          <p className="text-[11px] text-slate-500 mt-0.5">{block.description}</p>
                        )}
                        {block.placeholder && (
                          <p className="text-[11px] text-slate-400 font-mono mt-1 bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-800 truncate">
                            {block.placeholder}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <Button variant="outline" size="sm" onClick={() => setPreviewTemplate(null)}>
                Close Preview
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  handleSelectTemplate(previewTemplate);
                  setPreviewTemplate(null);
                }}
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              >
                Use This Template in Form Editor
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
