// ============================================================================
// MODULE 6: Blogger-Style Post Publishing Settings Panel
// Coding with Shankking94 Educational Platform
// ============================================================================

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  Calendar,
  Clock,
  Link as LinkIcon,
  Tag,
  Folder,
  Image as ImageIcon,
  Search,
  History,
  AlertCircle,
  CheckCircle,
  RotateCcw,
  Upload,
  Globe,
  Lock,
  ChevronDown,
  ChevronUp,
  FileCheck,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { PostRecord, PostRevision } from '@/types/post';
import {
  convertIstToUtc,
  convertUtcToIstInputString,
  formatIstDisplay,
  slugify,
  generateUniqueSlug,
  getPostRevisions,
  restoreRevision,
  uploadArticleImage,
} from '@/services/postService';

const AVAILABLE_CATEGORIES = [
  'Data Structures & Algorithms',
  'Java Core & Advanced',
  'Python Development',
  'Web Development & Frameworks',
  'Computer Science Theory',
  'System Design & Architecture',
  'Database Engineering',
  'Interview Preparation',
];

const SUGGESTED_TAGS = [
  'Java',
  'Python',
  'DSA',
  'Binary Search',
  'Dynamic Programming',
  'Arrays',
  'Strings',
  'Recursion',
  'OOP',
  'Spring Boot',
  'Concurrency',
  'SQL',
  'Interview',
  'GATE',
  'Placement',
];

interface PublishingSettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  post: Partial<PostRecord>;
  onPostChange: (updates: Partial<PostRecord>) => void;
  onSaveDraft: () => Promise<void>;
  onSavePrivate: () => Promise<void>;
  onSubmitForApproval: (notes?: string) => Promise<void>;
  onPublishNow: (customDateUtc?: string) => Promise<void>;
  onSchedule: (scheduledDateUtc: string) => Promise<void>;
  isAdmin: boolean;
  isSaving: boolean;
  currentPostId?: string;
  onRevisionRestored?: (restoredPost: PostRecord) => void;
}

export const PublishingSettingsPanel: React.FC<PublishingSettingsPanelProps> = ({
  isOpen,
  onClose,
  post,
  onPostChange,
  onSaveDraft,
  onSavePrivate,
  onSubmitForApproval,
  onPublishNow,
  onSchedule,
  isAdmin,
  isSaving,
  currentPostId,
  onRevisionRestored,
}) => {
  // Collapsible section state (Blogger-style accordions)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    actions: true,
    timing: true,
    permalink: true,
    labels: true,
    taxonomy: false,
    featuredImage: false,
    seo: false,
    revisions: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  // Form field states
  const [timingMode, setTimingMode] = useState<'automatic' | 'custom'>(
    post.scheduled_at ? 'custom' : post.published_at ? 'custom' : 'automatic'
  );
  const [istDateTime, setIstDateTime] = useState<string>(() => {
    if (post.scheduled_at) return convertUtcToIstInputString(post.scheduled_at);
    if (post.published_at) return convertUtcToIstInputString(post.published_at);
    return convertUtcToIstInputString();
  });

  const [customSlug, setCustomSlug] = useState<string>(post.slug || '');
  const [tagInput, setTagInput] = useState<string>('');
  const [submissionNotes, setSubmissionNotes] = useState<string>('');
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Revisions state
  const [revisions, setRevisions] = useState<PostRevision[]>([]);
  const [isLoadingRevisions, setIsLoadingRevisions] = useState<boolean>(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Keep internal state synchronized with incoming post prop
  useEffect(() => {
    if (post.slug && post.slug !== customSlug) {
      setCustomSlug(post.slug);
    }
  }, [post.slug]);

  // Load revisions when panel opens and post exists
  useEffect(() => {
    if (isOpen && currentPostId) {
      setIsLoadingRevisions(true);
      getPostRevisions(currentPostId)
        .then((revs) => setRevisions(revs))
        .finally(() => setIsLoadingRevisions(false));
    }
  }, [isOpen, currentPostId]);

  if (!isOpen) return null;

  // Handle Slug Changes
  const handleSlugBlur = async () => {
    const cleaned = slugify(customSlug);
    if (!cleaned) {
      const generated = await generateUniqueSlug(post.title || 'untitled', currentPostId);
      setCustomSlug(generated);
      onPostChange({ slug: generated });
    } else {
      setCustomSlug(cleaned);
      onPostChange({ slug: cleaned });
    }
  };

  const handleRegenerateSlug = async () => {
    const generated = await generateUniqueSlug(post.title || 'untitled', currentPostId);
    setCustomSlug(generated);
    onPostChange({ slug: generated });
  };

  // Tags handlers
  const handleAddTag = (rawTag: string) => {
    const cleaned = rawTag.trim().replace(/^#/, '');
    if (!cleaned) return;
    const currentTags = post.tags || [];
    if (!currentTags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      onPostChange({ tags: [...currentTags, cleaned] });
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const currentTags = post.tags || [];
    onPostChange({ tags: currentTags.filter((t) => t !== tagToRemove) });
  };

  // Image Upload Handler
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsUploadingImage(true);

    try {
      const isPublic = post.status === 'published';
      const uploadedUrl = await uploadArticleImage(file, isPublic, post.author_id);
      onPostChange({
        featured_image_url: uploadedUrl,
        og_image_url: uploadedUrl,
      });
    } catch (err: any) {
      setUploadError(err.message || 'Image upload failed.');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Revision rollback
  const handleRestoreRevision = async (revId: string) => {
    if (!currentPostId) return;
    if (
      !window.confirm('Are you sure you want to restore this revision? Current unsaved edits will be replaced.')
    ) {
      return;
    }
    try {
      const restored = await restoreRevision(currentPostId, revId);
      setActionSuccessMsg('Revision restored successfully!');
      if (onRevisionRestored) {
        onRevisionRestored(restored);
      }
      setTimeout(() => setActionSuccessMsg(null), 3500);
    } catch (err: any) {
      alert(`Failed to restore revision: ${err.message}`);
    }
  };

  const currentStatus = post.status || 'draft';

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[440px] bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col transform transition-transform duration-200 ease-in-out">
      {/* Panel Header */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-800/40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold">
            <FileCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Publishing Settings
            </h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] text-slate-500">Status:</span>
              <Badge
                variant={
                  currentStatus === 'published'
                    ? 'success'
                    : currentStatus === 'pending_approval'
                    ? 'warning'
                    : currentStatus === 'rejected'
                    ? 'danger'
                    : currentStatus === 'scheduled'
                    ? 'brand'
                    : 'outline'
                }
                size="sm"
              >
                {currentStatus.toUpperCase()}
              </Badge>
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Success Notification Banner */}
      {actionSuccessMsg && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* Rejection Notification if Rejected */}
      {currentStatus === 'rejected' && post.rejection_reason && (
        <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border-b border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-300 space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>Admin Reviewer Feedback:</span>
          </div>
          <p className="leading-relaxed bg-white/60 dark:bg-slate-900/60 p-2 rounded border border-red-200/50 dark:border-red-800/50">
            {post.rejection_reason}
          </p>
          <p className="text-[11px] text-red-600 dark:text-red-400">
            Make the required improvements, then click <strong>"Submit for Review"</strong> below to resubmit.
          </p>
        </div>
      )}

      {/* Scrollable Accordion Content */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {/* SECTION 1: Status & Publishing Actions */}
        <div className="p-4 space-y-3">
          <div
            className="flex items-center justify-between cursor-pointer font-bold text-slate-800 dark:text-slate-200"
            onClick={() => toggleSection('actions')}
          >
            <span className="flex items-center gap-2">
              <Send className="w-4 h-4 text-brand" />
              Publishing Actions
            </span>
            {openSections.actions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>

          {openSections.actions && (
            <div className="space-y-3 pt-1">
              {isAdmin ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={isSaving}
                      onClick={() => {
                        const dateUtc = timingMode === 'custom' ? convertIstToUtc(istDateTime) || undefined : undefined;
                        onPublishNow(dateUtc);
                      }}
                      className="w-full justify-center"
                      leftIcon={<Globe className="w-3.5 h-3.5" />}
                    >
                      Publish Now
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isSaving}
                      onClick={() => {
                        const dateUtc = convertIstToUtc(istDateTime);
                        if (!dateUtc) {
                          alert('Please select a valid future date and time in IST for scheduling.');
                          return;
                        }
                        if (new Date(dateUtc).getTime() <= Date.now()) {
                          alert('Scheduled time must be in the future. For immediate publication, click "Publish Now".');
                          return;
                        }
                        onSchedule(dateUtc);
                      }}
                      className="w-full justify-center border-brand text-brand hover:bg-brand/10"
                      leftIcon={<Calendar className="w-3.5 h-3.5" />}
                    >
                      Schedule
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isSaving}
                      onClick={onSaveDraft}
                      className="w-full justify-center"
                    >
                      Save Draft
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isSaving}
                      onClick={onSavePrivate}
                      className="w-full justify-center"
                      leftIcon={<Lock className="w-3.5 h-3.5 text-slate-400" />}
                    >
                      Save Private
                    </Button>
                  </div>
                </>
              ) : (
                /* Student Role Actions */
                <div className="space-y-2">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={isSaving}
                    onClick={() => onSubmitForApproval(submissionNotes)}
                    className="w-full justify-center shadow-brand"
                    leftIcon={<Send className="w-3.5 h-3.5" />}
                  >
                    {currentStatus === 'rejected' ? 'Resubmit for Admin Review' : 'Submit for Review'}
                  </Button>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isSaving}
                      onClick={onSaveDraft}
                      className="w-full justify-center"
                    >
                      Save Draft
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isSaving}
                      onClick={onSavePrivate}
                      className="w-full justify-center"
                      leftIcon={<Lock className="w-3.5 h-3.5 text-slate-400" />}
                    >
                      Save Private
                    </Button>
                  </div>

                  {/* Submission note option */}
                  <div className="pt-2">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Notes for Admin Reviewer (Optional):
                    </label>
                    <textarea
                      value={submissionNotes}
                      onChange={(e) => setSubmissionNotes(e.target.value)}
                      placeholder="e.g. Added time complexity proofs and tested Java 21 sample."
                      rows={2}
                      className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SECTION 2: Published On / Schedule (Asia/Kolkata IST) */}
        <div className="p-4 space-y-3">
          <div
            className="flex items-center justify-between cursor-pointer font-bold text-slate-800 dark:text-slate-200"
            onClick={() => toggleSection('timing')}
          >
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-brand" />
              Published on (Asia/Kolkata IST)
            </span>
            {openSections.timing ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>

          {openSections.timing && (
            <div className="space-y-3 pt-1">
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="timingMode"
                    value="automatic"
                    checked={timingMode === 'automatic'}
                    onChange={() => setTimingMode('automatic')}
                    className="accent-brand"
                  />
                  <span className="text-slate-700 dark:text-slate-300 font-medium">Automatic</span>
                </label>
                <p className="text-[11px] text-slate-500 pl-5">
                  Publishes with the current timestamp when approved.
                </p>

                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="radio"
                    name="timingMode"
                    value="custom"
                    checked={timingMode === 'custom'}
                    onChange={() => setTimingMode('custom')}
                    className="accent-brand"
                  />
                  <span className="text-slate-700 dark:text-slate-300 font-medium">Set date and time (IST)</span>
                </label>
              </div>

              {timingMode === 'custom' && (
                <div className="pl-5 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-brand" />
                    <span>IST (Indian Standard Time, UTC+05:30)</span>
                  </div>
                  <input
                    type="datetime-local"
                    value={istDateTime}
                    onChange={(e) => {
                      setIstDateTime(e.target.value);
                      const utcIso = convertIstToUtc(e.target.value);
                      if (utcIso) {
                        onPostChange({
                          published_at: utcIso,
                          scheduled_at: utcIso,
                        });
                      }
                    }}
                    className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <p className="text-[11px] text-slate-500">
                    Formatted: <strong>{formatIstDisplay(convertIstToUtc(istDateTime))}</strong>
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SECTION 3: Permalink / URL Slug */}
        <div className="p-4 space-y-3">
          <div
            className="flex items-center justify-between cursor-pointer font-bold text-slate-800 dark:text-slate-200"
            onClick={() => toggleSection('permalink')}
          >
            <span className="flex items-center gap-2">
              <LinkIcon className="w-4 h-4 text-brand" />
              Permalink / Slug
            </span>
            {openSections.permalink ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>

          {openSections.permalink && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customSlug}
                  onChange={(e) => setCustomSlug(e.target.value)}
                  onBlur={handleSlugBlur}
                  placeholder="post-url-slug"
                  className="flex-1 p-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRegenerateSlug}
                  title="Regenerate slug from title"
                  leftIcon={<RotateCcw className="w-3 h-3" />}
                >
                  Regen
                </Button>
              </div>

              {/* URL Preview */}
              <div className="p-2 rounded bg-slate-100 dark:bg-slate-800/80 font-mono text-[11px] text-slate-600 dark:text-slate-400 break-all">
                /learn/{customSlug || 'your-slug'}
              </div>
            </div>
          )}
        </div>

        {/* SECTION 4: Labels / Tags */}
        <div className="p-4 space-y-3">
          <div
            className="flex items-center justify-between cursor-pointer font-bold text-slate-800 dark:text-slate-200"
            onClick={() => toggleSection('labels')}
          >
            <span className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-brand" />
              Labels &amp; Tags
            </span>
            {openSections.labels ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>

          {openSections.labels && (
            <div className="space-y-3 pt-1">
              {/* Tag Input */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddTag(tagInput);
                    }
                  }}
                  placeholder="Type a tag and press Enter..."
                  className="flex-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <Button variant="secondary" size="sm" onClick={() => handleAddTag(tagInput)}>
                  Add
                </Button>
              </div>

              {/* Active Tags */}
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {(post.tags || []).map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand/10 text-brand text-[11px] font-semibold"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(t)}
                      className="hover:text-red-500 focus:outline-none"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {(post.tags || []).length === 0 && (
                  <span className="text-[11px] text-slate-400 italic">No labels added yet.</span>
                )}
              </div>

              {/* Suggestions */}
              <div className="space-y-1 pt-1">
                <span className="text-[10px] uppercase font-bold text-slate-400">Popular Suggestions:</span>
                <div className="flex flex-wrap gap-1">
                  {SUGGESTED_TAGS.filter((t) => !(post.tags || []).includes(t))
                    .slice(0, 8)
                    .map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleAddTag(s)}
                        className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300 hover:bg-brand/10 hover:text-brand"
                      >
                        +{s}
                      </button>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SECTION 5: Category & Taxonomy */}
        <div className="p-4 space-y-3">
          <div
            className="flex items-center justify-between cursor-pointer font-bold text-slate-800 dark:text-slate-200"
            onClick={() => toggleSection('taxonomy')}
          >
            <span className="flex items-center gap-2">
              <Folder className="w-4 h-4 text-brand" />
              Category &amp; Topic
            </span>
            {openSections.taxonomy ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>

          {openSections.taxonomy && (
            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Primary Category
                </label>
                <select
                  value={post.category || AVAILABLE_CATEGORIES[0]}
                  onChange={(e) => onPostChange({ category: e.target.value })}
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {AVAILABLE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Subcategory / Topic
                </label>
                <input
                  type="text"
                  value={post.subcategory || ''}
                  onChange={(e) => onPostChange({ subcategory: e.target.value })}
                  placeholder="e.g. Binary Search, Arrays, Memory Management"
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* SECTION 6: Featured Image */}
        <div className="p-4 space-y-3">
          <div
            className="flex items-center justify-between cursor-pointer font-bold text-slate-800 dark:text-slate-200"
            onClick={() => toggleSection('featuredImage')}
          >
            <span className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-brand" />
              Featured Image
            </span>
            {openSections.featuredImage ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>

          {openSections.featuredImage && (
            <div className="space-y-3 pt-1">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                className="hidden"
              />

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingImage}
                  className="w-full justify-center"
                  leftIcon={<Upload className="w-3.5 h-3.5 text-brand" />}
                >
                  {isUploadingImage ? 'Uploading (<5MB)...' : 'Upload Image (<5MB)'}
                </Button>
              </div>

              {uploadError && (
                <div className="p-2 rounded bg-red-50 text-red-700 text-[11px]">
                  {uploadError}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Or Paste Image URL:
                </label>
                <input
                  type="url"
                  value={post.featured_image_url || ''}
                  onChange={(e) =>
                    onPostChange({
                      featured_image_url: e.target.value,
                      og_image_url: e.target.value,
                    })
                  }
                  placeholder="https://example.com/cover.png"
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              {post.featured_image_url && (
                <div className="space-y-2">
                  <div className="relative aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100">
                    <img
                      src={post.featured_image_url}
                      alt={post.featured_image_alt || 'Cover thumbnail'}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onPostChange({ featured_image_url: null, og_image_url: null })}
                      className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/70 text-white hover:bg-red-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
                      Alt Text (SEO &amp; Accessibility)
                    </label>
                    <input
                      type="text"
                      value={post.featured_image_alt || ''}
                      onChange={(e) => onPostChange({ featured_image_alt: e.target.value })}
                      placeholder="e.g. Binary Search execution trace diagram"
                      className="w-full p-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SECTION 7: Search Description / SEO */}
        <div className="p-4 space-y-3">
          <div
            className="flex items-center justify-between cursor-pointer font-bold text-slate-800 dark:text-slate-200"
            onClick={() => toggleSection('seo')}
          >
            <span className="flex items-center gap-2">
              <Search className="w-4 h-4 text-brand" />
              SEO &amp; Search Description
            </span>
            {openSections.seo ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>

          {openSections.seo && (
            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Custom SEO Title (Optional)
                </label>
                <input
                  type="text"
                  value={post.seo_title || ''}
                  onChange={(e) => onPostChange({ seo_title: e.target.value })}
                  placeholder={post.title || 'Binary Search in Descending Array'}
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Search Description (Meta Snippet)
                  </label>
                  <span
                    className={`text-[10px] font-mono ${
                      (post.seo_description?.length || 0) > 160
                        ? 'text-red-500 font-bold'
                        : 'text-slate-400'
                    }`}
                  >
                    {post.seo_description?.length || 0}/160
                  </span>
                </div>
                <textarea
                  value={post.seo_description || ''}
                  onChange={(e) => onPostChange({ seo_description: e.target.value })}
                  placeholder="Summarize the core takeaways in under 160 characters for Google and social previews..."
                  rows={3}
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* SECTION 8: Revision History */}
        <div className="p-4 space-y-3">
          <div
            className="flex items-center justify-between cursor-pointer font-bold text-slate-800 dark:text-slate-200"
            onClick={() => toggleSection('revisions')}
          >
            <span className="flex items-center gap-2">
              <History className="w-4 h-4 text-brand" />
              Post Revisions ({revisions.length})
            </span>
            {openSections.revisions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>

          {openSections.revisions && (
            <div className="space-y-2 pt-1">
              {isLoadingRevisions ? (
                <div className="text-center py-3 text-slate-400">Loading revision logs...</div>
              ) : revisions.length === 0 ? (
                <div className="text-center py-3 text-slate-400 text-[11px]">
                  No previous revisions saved yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {revisions.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            Rev #{rev.revision_number}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {formatIstDisplay(rev.created_at)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                          {rev.summary || rev.title}
                        </p>
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRestoreRevision(rev.id)}
                        leftIcon={<RotateCcw className="w-3 h-3 text-amber-500" />}
                        title="Restore this revision snapshot"
                      >
                        Restore
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
