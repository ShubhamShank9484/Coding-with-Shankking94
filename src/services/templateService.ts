import { ArticleTemplate, TemplateCategory } from '@/types/template';
import { SYSTEM_TEMPLATES, getSystemTemplateById } from '@/data/systemTemplates';
import { supabase, isSupabaseConfigured } from './supabase';

const LOCAL_STORAGE_TEMPLATES_KEY = 'shankking94_custom_templates';
const LOCAL_STORAGE_FAVORITES_KEY = 'shankking94_favorite_templates';
const LOCAL_STORAGE_RECENTS_KEY = 'shankking94_recent_templates';

/**
 * Helper to prevent network queries from hanging when Supabase tables are pending migration.
 */
const withTimeout = <T>(promise: PromiseLike<T>, ms: number = 2500): Promise<T> => {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Supabase query timed out')), ms)),
  ]);
};

/**
 * Loads custom templates from local storage (offline fallback or unconfigured state).
 */
export const getLocalCustomTemplates = (): ArticleTemplate[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_TEMPLATES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.warn('Failed to parse local templates:', err);
    return [];
  }
};

/**
 * Saves custom templates to local storage.
 */
export const saveLocalCustomTemplates = (templates: ArticleTemplate[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_TEMPLATES_KEY, JSON.stringify(templates));
  } catch (err) {
    console.error('Failed to save templates to local storage:', err);
  }
};

/**
 * Fetches all available templates: 8 built-in system templates + accessible custom templates.
 */
export const getAllTemplates = async (userId?: string, isAdmin: boolean = false): Promise<ArticleTemplate[]> => {
  const system = [...SYSTEM_TEMPLATES];
  let custom: ArticleTemplate[] = [];

  if (isSupabaseConfigured()) {
    try {
      const response = await withTimeout(
        supabase
          .from('article_templates')
          .select('*')
          .order('created_at', { ascending: false })
      );
      const { data, error } = response as any;

      if (error) {
        console.warn('Supabase template query error, falling back to local:', error.message);
        custom = getLocalCustomTemplates();
      } else if (data) {
        custom = data.map((row: any) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          description: row.description || '',
          category: row.category as TemplateCategory,
          icon: row.icon || 'Layers',
          isSystem: row.is_system || false,
          ownerId: row.owner_id,
          visibility: row.visibility || 'private',
          blocks: row.template_schema?.blocks || [],
          defaultImagePlacement: row.default_image_placement || 'top',
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }));
      }
    } catch (err) {
      console.warn('Error fetching templates from Supabase, using local:', err);
      custom = getLocalCustomTemplates();
    }
  } else {
    custom = getLocalCustomTemplates();
  }

  // Filter custom templates based on permissions if userId provided
  const accessibleCustom = custom.filter((t) => {
    if (t.visibility === 'global') return true;
    if (isAdmin) return true;
    if (userId && t.ownerId === userId) return true;
    return false;
  });

  return [...system, ...accessibleCustom];
};

/**
 * Finds a template by its ID or slug across system and custom collections.
 */
export const getTemplateById = async (
  idOrSlug: string,
  userId?: string,
  isAdmin: boolean = false
): Promise<ArticleTemplate | undefined> => {
  // Check system templates first
  const sys = getSystemTemplateById(idOrSlug);
  if (sys) return sys;

  const all = await getAllTemplates(userId, isAdmin);
  return all.find((t) => t.id === idOrSlug || t.slug === idOrSlug);
};

/**
 * Saves or creates a new custom template.
 */
export const saveCustomTemplate = async (
  template: Omit<ArticleTemplate, 'id' | 'createdAt' | 'updatedAt'>,
  userId?: string,
  isAdmin: boolean = false
): Promise<{ data: ArticleTemplate | null; error: Error | null; isLocal: boolean }> => {
  const now = new Date().toISOString();
  const id = `template-${Date.now()}`;

  // SECURITY: Students can only create 'private' templates!
  const visibility = isAdmin && template.visibility === 'global' ? 'global' : 'private';

  const newTemplate: ArticleTemplate = {
    ...template,
    id,
    ownerId: userId || null,
    visibility,
    isSystem: false,
    createdAt: now,
    updatedAt: now,
  };

  if (isSupabaseConfigured() && userId) {
    try {
      const response = await withTimeout(
        supabase
          .from('article_templates')
          .insert({
            name: newTemplate.name,
            slug: newTemplate.slug,
            description: newTemplate.description,
            category: newTemplate.category,
            icon: newTemplate.icon,
            template_schema: { blocks: newTemplate.blocks },
            default_image_placement: newTemplate.defaultImagePlacement,
            visibility: newTemplate.visibility,
            is_system: false,
            owner_id: userId,
          })
          .select()
          .single()
      );
      const { data, error } = response as any;

      if (error) {
        console.warn('Supabase insert failed, saving locally:', error.message);
        // Fallback to local
        const local = getLocalCustomTemplates();
        saveLocalCustomTemplates([newTemplate, ...local]);
        return { data: newTemplate, error: null, isLocal: true };
      }

      const created: ArticleTemplate = {
        id: data.id,
        name: data.name,
        slug: data.slug,
        description: data.description,
        category: data.category as TemplateCategory,
        icon: data.icon,
        isSystem: data.is_system,
        ownerId: data.owner_id,
        visibility: data.visibility,
        blocks: data.template_schema?.blocks || [],
        defaultImagePlacement: data.default_image_placement,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };

      return { data: created, error: null, isLocal: false };
    } catch (err: any) {
      console.warn('Supabase exception, saving locally:', err);
      const local = getLocalCustomTemplates();
      saveLocalCustomTemplates([newTemplate, ...local]);
      return { data: newTemplate, error: null, isLocal: true };
    }
  }

  // Local storage save
  const local = getLocalCustomTemplates();
  saveLocalCustomTemplates([newTemplate, ...local]);
  return { data: newTemplate, error: null, isLocal: true };
};

/**
 * Deletes a custom template.
 */
export const deleteCustomTemplate = async (
  templateId: string,
  userId?: string,
  isAdmin: boolean = false
): Promise<{ success: boolean; error: Error | null }> => {
  // Prevent deleting system templates
  if (SYSTEM_TEMPLATES.some((t) => t.id === templateId)) {
    return { success: false, error: new Error('System built-in templates cannot be deleted.') };
  }

  if (isSupabaseConfigured() && userId) {
    try {
      let query = supabase.from('article_templates').delete().eq('id', templateId);
      // Non-admins can only delete their own
      if (!isAdmin) {
        query = query.eq('owner_id', userId);
      }
      const { error } = await query;
      if (error) {
        console.warn('Supabase delete error:', error.message);
      }
    } catch (err) {
      console.warn('Supabase delete error:', err);
    }
  }

  // Remove from local storage as well
  const local = getLocalCustomTemplates();
  const filtered = local.filter((t) => t.id !== templateId);
  saveLocalCustomTemplates(filtered);

  return { success: true, error: null };
};

/**
 * Favorite templates helpers
 */
export const getFavoriteTemplateIds = (): string[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const toggleFavoriteTemplate = (templateId: string): boolean => {
  const favs = getFavoriteTemplateIds();
  let updated: string[];
  let isFav = false;

  if (favs.includes(templateId)) {
    updated = favs.filter((id) => id !== templateId);
  } else {
    updated = [...favs, templateId];
    isFav = true;
  }

  localStorage.setItem(LOCAL_STORAGE_FAVORITES_KEY, JSON.stringify(updated));
  return isFav;
};

/**
 * Recent templates helpers
 */
export const getRecentTemplateIds = (): string[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_RECENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const recordRecentTemplate = (templateId: string): void => {
  if (typeof window === 'undefined') return;
  const recents = getRecentTemplateIds().filter((id) => id !== templateId);
  const updated = [templateId, ...recents].slice(0, 8); // Keep last 8
  localStorage.setItem(LOCAL_STORAGE_RECENTS_KEY, JSON.stringify(updated));
};
