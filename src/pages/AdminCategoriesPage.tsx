// ============================================================================
// MODULE 7: Admin Category & Taxonomy Management Dashboard (/admin/categories)
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderTree,
  Plus,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertTriangle,
  FolderPlus,
  Check,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { Heading } from '@/components/common/Heading';
import {
  CategoryRecord,
  CategoryTreeItem,
  CategoryFormData,
  CategoryStats,
} from '@/types/category';
import {
  getCategoryTree,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  checkCategoryDeletionImpact,
  reorderCategories,
  getCategoryStats,
} from '@/services/categoryService';
import { CategoryIcon, AVAILABLE_CATEGORY_ICONS } from '@/components/learn/CategoryIcon';
import { CategoryCard } from '@/components/learn/CategoryCard';
import { useAuth } from '@/hooks/useAuth';

export const AdminCategoriesPage: React.FC = () => {
  const { user } = useAuth();

  // Categories Data
  const [tree, setTree] = useState<CategoryTreeItem[]>([]);
  const [allCategories, setAllCategories] = useState<CategoryRecord[]>([]);
  const [stats, setStats] = useState<CategoryStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [notification, setNotification] = useState<string | null>(null);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<'create_category' | 'create_subcategory' | 'edit'>('create_category');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<CategoryFormData>({
    name: '',
    slug: '',
    description: '',
    parent_id: null,
    icon: 'Code',
    cover_image_path: '',
    display_order: 1,
    is_active: true,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Delete Impact Modal State
  const [deleteTarget, setDeleteTarget] = useState<CategoryRecord | null>(null);
  const [deleteImpact, setDeleteImpact] = useState<{ linkedPostCount: number; subcategoryCount: number; categoryName: string } | null>(null);
  const [reassignCategoryId, setReassignCategoryId] = useState<string>('');
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [categoryTree, rawCats, categoryStats] = await Promise.all([
        getCategoryTree({ includeInactive: true }),
        getCategories({ includeInactive: true }),
        getCategoryStats(),
      ]);
      setTree(categoryTree);
      setAllCategories(rawCats);
      setStats(categoryStats);
    } catch (err) {
      console.error('Failed to load category data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Main categories (for parent dropdown selection)
  const mainCategoriesList = useMemo(() => {
    return allCategories.filter((c) => c.parent_id === null);
  }, [allCategories]);

  // Open Create Category Modal
  const handleOpenCreateCategory = () => {
    setModalMode('create_category');
    setEditingId(null);
    setFormData({
      name: '',
      slug: '',
      description: '',
      parent_id: null,
      icon: 'Code',
      cover_image_path: '',
      display_order: (tree.length || 0) + 1,
      is_active: true,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  // Open Create Subcategory Modal
  const handleOpenCreateSubcategory = (parentId?: string) => {
    setModalMode('create_subcategory');
    setEditingId(null);
    setFormData({
      name: '',
      slug: '',
      description: '',
      parent_id: parentId || mainCategoriesList[0]?.id || null,
      icon: 'BookOpen',
      cover_image_path: '',
      display_order: 1,
      is_active: true,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  // Open Edit Category Modal
  const handleOpenEdit = (cat: CategoryRecord) => {
    setModalMode('edit');
    setEditingId(cat.id);
    setFormData({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      parent_id: cat.parent_id,
      icon: cat.icon || 'BookOpen',
      cover_image_path: cat.cover_image_path || '',
      display_order: cat.display_order,
      is_active: cat.is_active,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  // Slug generator helper
  const handleNameChange = (name: string) => {
    const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    setFormData((prev) => ({
      ...prev,
      name,
      slug: prev.slug === '' || modalMode !== 'edit' ? slug : prev.slug,
    }));
  };

  // Save Category / Subcategory
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Category name is required.');
      return;
    }
    if (!formData.slug.trim()) {
      setFormError('URL slug is required.');
      return;
    }

    setIsSaving(true);
    setFormError(null);

    try {
      if (modalMode === 'edit' && editingId) {
        await updateCategory(editingId, formData);
        showToast(`Updated "${formData.name}".`);
      } else {
        await createCategory(formData, user?.id);
        showToast(`Created "${formData.name}".`);
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save category.');
    } finally {
      setIsSaving(false);
    }
  };

  // Open Delete Impact Assessment Modal
  const handleOpenDelete = async (cat: CategoryRecord) => {
    setDeleteTarget(cat);
    const impact = await checkCategoryDeletionImpact(cat.id);
    setDeleteImpact(impact);
    setReassignCategoryId('');
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteCategory(deleteTarget.id, reassignCategoryId || undefined);
      showToast(`Deleted category "${deleteTarget.name}".`);
      setDeleteTarget(null);
      setDeleteImpact(null);
      loadData();
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  // Move Category Up / Down
  const handleMoveOrder = async (cat: CategoryRecord, direction: 'up' | 'down') => {
    // If it's a main category:
    if (cat.parent_id === null) {
      const idx = tree.findIndex((c) => c.id === cat.id);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= tree.length) return;

      const currentItem = tree[idx];
      const targetItem = tree[targetIdx];

      await reorderCategories([
        { id: currentItem.id, display_order: targetItem.display_order },
        { id: targetItem.id, display_order: currentItem.display_order },
      ]);
      loadData();
    } else {
      // Subcategory reorder within same parent
      const parent = tree.find((c) => c.id === cat.parent_id);
      if (!parent) return;
      const idx = parent.subcategories.findIndex((s) => s.id === cat.id);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= parent.subcategories.length) return;

      const currentSub = parent.subcategories[idx];
      const targetSub = parent.subcategories[targetIdx];

      await reorderCategories([
        { id: currentSub.id, display_order: targetSub.display_order },
        { id: targetSub.id, display_order: currentSub.display_order },
      ]);
      loadData();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-20 right-6 z-50 p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4" />
          <span>{notification}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-brand/10 via-brand/5 to-transparent border border-brand/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant="brand" size="md">
              <FolderTree className="w-3.5 h-3.5" />
              <span>Taxonomy Architecture</span>
            </Badge>
            <span className="text-xs text-slate-500 font-mono">Module 7 Management</span>
          </div>

          <Heading as="h1" className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Learning Categories &amp; Subcategories
          </Heading>

          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
            Manage the complete hierarchical taxonomy for the Learning Hub without touching source code. Dynamic updates reflect instantly in the public hub.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link to="/learn" target="_blank">
            <Button variant="outline" size="sm" leftIcon={<ExternalLink className="w-3.5 h-3.5 text-brand" />}>
              Preview Hub
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleOpenCreateSubcategory()}
            leftIcon={<FolderPlus className="w-4 h-4 text-brand" />}
          >
            Add Subcategory
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenCreateCategory}
            leftIcon={<Plus className="w-4 h-4" />}
            className="shadow-brand font-bold"
          >
            Create Main Category
          </Button>
        </div>
      </div>

      {/* Real Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card variant="default" className="p-4 sm:p-5 space-y-1">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              Main Categories
            </span>
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {stats.totalCategories}
            </div>
            <span className="text-[10px] text-emerald-600 font-medium">
              {stats.activeCategories} Active
            </span>
          </Card>

          <Card variant="default" className="p-4 sm:p-5 space-y-1">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              Subcategories
            </span>
            <div className="text-2xl font-black text-brand font-mono">
              {stats.totalSubcategories}
            </div>
            <span className="text-[10px] text-slate-400">Hierarchical leaves</span>
          </Card>

          <Card variant="default" className="p-4 sm:p-5 space-y-1">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              Published Articles
            </span>
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {stats.totalPublishedArticles}
            </div>
            <span className="text-[10px] text-emerald-600 font-medium">Live on Platform</span>
          </Card>

          <Card variant="default" className="p-4 sm:p-5 space-y-1">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              Taxonomy Status
            </span>
            <div className="text-2xl font-black text-emerald-600 font-mono">
              Database Sync
            </div>
            <span className="text-[10px] text-slate-400">PostgreSQL RLS Active</span>
          </Card>
        </div>
      )}

      {/* Categories Tree Table */}
      <Card variant="default" className="p-0 overflow-hidden border-slate-200 dark:border-slate-800">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Category Taxonomy Tree
            </h2>
            <p className="text-xs text-slate-500">
              Two-level hierarchy: Main Subject Domain → Subcategory Curriculum.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 font-semibold">
            {tree.length} Domains Loaded
          </span>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-slate-400">Loading categories hierarchy...</div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {tree.map((cat, catIdx) => (
              <div key={cat.id} className="p-4 sm:p-5 space-y-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                {/* Main Category Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* Order Controls */}
                    <div className="flex flex-col gap-0.5">
                      <button
                        onClick={() => handleMoveOrder(cat, 'up')}
                        disabled={catIdx === 0}
                        className="p-1 rounded text-slate-400 hover:text-brand disabled:opacity-30 disabled:hover:text-slate-400"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMoveOrder(cat, 'down')}
                        disabled={catIdx === tree.length - 1}
                        className="p-1 rounded text-slate-400 hover:text-brand disabled:opacity-30 disabled:hover:text-slate-400"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Icon */}
                    <div className="w-9 h-9 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
                      <CategoryIcon name={cat.icon} className="w-4 h-4" />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {cat.name}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded">
                          /learn/categories/{cat.slug}
                        </span>
                        {cat.is_active ? (
                          <Badge variant="success" size="sm">Active</Badge>
                        ) : (
                          <Badge variant="outline" size="sm">Inactive</Badge>
                        )}
                      </div>
                      {cat.description && (
                        <p className="text-[11px] text-slate-500 max-w-xl truncate">
                          {cat.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions for Main Category */}
                  <div className="flex items-center gap-2 pl-12 sm:pl-0">
                    <span className="text-[11px] font-mono text-slate-400 font-semibold mr-2">
                      {cat.article_count || 0} articles
                    </span>
                    <button
                      onClick={() => handleOpenCreateSubcategory(cat.id)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-brand text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-brand flex items-center gap-1"
                      title="Add a subcategory inside this parent"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Subcategory</span>
                    </button>
                    <button
                      onClick={() => handleOpenEdit(cat)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-brand text-slate-500 hover:text-brand"
                      title="Edit Category"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleOpenDelete(cat)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-red-500 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                      title="Delete Category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Subcategories Nested List */}
                {cat.subcategories && cat.subcategories.length > 0 && (
                  <div className="pl-12 pt-2 space-y-1.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {cat.subcategories.map((sub, subIdx) => (
                        <div
                          key={sub.id}
                          className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 flex items-center justify-between gap-2 shadow-2xs group"
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            <div className="flex flex-col gap-0.5 shrink-0 opacity-50 group-hover:opacity-100">
                              <button
                                onClick={() => handleMoveOrder(sub, 'up')}
                                disabled={subIdx === 0}
                                className="text-slate-400 hover:text-brand disabled:opacity-20"
                              >
                                <ArrowUp className="w-2.5 h-2.5" />
                              </button>
                              <button
                                onClick={() => handleMoveOrder(sub, 'down')}
                                disabled={subIdx === cat.subcategories.length - 1}
                                className="text-slate-400 hover:text-brand disabled:opacity-20"
                              >
                                <ArrowDown className="w-2.5 h-2.5" />
                              </button>
                            </div>

                            <div className="overflow-hidden">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                                  {sub.name}
                                </span>
                                {!sub.is_active && (
                                  <span className="text-[9px] text-amber-500 font-bold">(Inactive)</span>
                                )}
                              </div>
                              <span className="text-[10px] font-mono text-slate-400 block truncate">
                                /{sub.slug} • {sub.article_count || 0} arts
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleOpenEdit(sub)}
                              className="p-1 text-slate-400 hover:text-brand"
                              title="Edit subcategory"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handleOpenDelete(sub)}
                              className="p-1 text-slate-400 hover:text-red-500"
                              title="Delete subcategory"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-brand" />
                {modalMode === 'edit'
                  ? 'Edit Category'
                  : modalMode === 'create_subcategory'
                  ? 'Create Subcategory'
                  : 'Create Main Category'}
              </span>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs text-red-700 dark:text-red-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              {/* Parent Category Selector (if subcategory or editing) */}
              {(modalMode === 'create_subcategory' || modalMode === 'edit') && (
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Parent Category (Leave empty for Main Domain):
                  </label>
                  <select
                    value={formData.parent_id || ''}
                    onChange={(e) => setFormData({ ...formData, parent_id: e.target.value || null })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="">None (Top-Level Main Category)</option>
                    {mainCategoriesList
                      .filter((c) => c.id !== editingId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {/* Name */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Category Name:
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Dynamic Programming or Cloud Computing"
                  required
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              {/* Slug */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  URL Slug (Unique path identifier):
                </label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="e.g. dynamic-programming"
                  required
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description:
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Summarize the scope and core topics covered in this curriculum..."
                  rows={3}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              {/* Icon Selector */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Select Lucide Icon:
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
                    <CategoryIcon name={formData.icon} className="w-5 h-5" />
                  </div>
                  <select
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                  >
                    {AVAILABLE_CATEGORY_ICONS.map((iconName) => (
                      <option key={iconName} value={iconName}>
                        {iconName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Display Order & Active Toggle */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Display Order:
                  </label>
                  <input
                    type="number"
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value, 10) || 0 })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex flex-col justify-center">
                  <label className="flex items-center gap-2 cursor-pointer mt-4">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                      className="rounded accent-brand w-4 h-4"
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Active (Visible to Public)
                    </span>
                  </label>
                </div>
              </div>

              {/* Live Preview Card */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Public Card Preview:
                </span>
                <div className="pointer-events-none max-w-sm mx-auto">
                  <CategoryCard
                    category={{
                      id: 'preview',
                      name: formData.name || 'Category Name',
                      slug: formData.slug || 'slug',
                      description: formData.description || 'Description of the category curriculum...',
                      parent_id: formData.parent_id,
                      icon: formData.icon,
                      display_order: formData.display_order,
                      is_active: formData.is_active,
                      created_at: new Date().toISOString(),
                      updated_at: new Date().toISOString(),
                      article_count: 5,
                    }}
                  />
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSaving}
                  leftIcon={<Check className="w-3.5 h-3.5" />}
                  className="font-bold shadow-brand"
                >
                  {modalMode === 'edit' ? 'Save Changes' : 'Create Category'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE IMPACT & REASSIGNMENT MODAL */}
      {deleteTarget && deleteImpact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-red-600">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Delete Category: {deleteTarget.name}
                </h3>
                <span className="text-xs text-red-600">Impact Assessment Verification</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Articles currently linked:</span>
                <strong className={deleteImpact.linkedPostCount > 0 ? 'text-amber-600' : 'text-slate-700 dark:text-slate-200'}>
                  {deleteImpact.linkedPostCount} articles
                </strong>
              </div>
              {deleteImpact.subcategoryCount > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Subcategories attached:</span>
                  <strong className="text-red-500">{deleteImpact.subcategoryCount} subcategories</strong>
                </div>
              )}
            </div>

            {deleteImpact.linkedPostCount > 0 && (
              <div className="space-y-1.5 text-xs">
                <label className="block font-semibold text-slate-700 dark:text-slate-300">
                  Reassign linked articles to another category (Recommended):
                </label>
                <select
                  value={reassignCategoryId}
                  onChange={(e) => setReassignCategoryId(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="">Do not reassign (Leave unassigned)</option>
                  {allCategories
                    .filter((c) => c.id !== deleteTarget.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
                <p className="text-[11px] text-slate-500">
                  Reassigning ensures published articles remain categorized and accessible.
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteImpact(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={isDeleting}
                onClick={handleConfirmDelete}
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              >
                Delete Category
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
