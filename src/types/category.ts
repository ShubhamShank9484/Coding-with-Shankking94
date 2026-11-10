// ============================================================================
// MODULE 7: Category & Learning Taxonomy Types
// Coding with Shankking94 Educational Platform
// ============================================================================

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parent_id: string | null;
  icon: string;
  cover_image_path?: string | null;
  display_order: number;
  is_active: boolean;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  article_count?: number;
  subcategories?: CategoryRecord[];
}

export interface CategoryTreeItem extends CategoryRecord {
  subcategories: CategoryRecord[];
}

export interface CategoryFormData {
  name: string;
  slug: string;
  description: string;
  parent_id: string | null;
  icon: string;
  cover_image_path?: string;
  display_order: number;
  is_active: boolean;
}

export interface CategoryFilterOptions {
  includeInactive?: boolean;
  parentOnly?: boolean;
  parentId?: string | null;
}

export interface CategoryStats {
  totalCategories: number;
  totalSubcategories: number;
  activeCategories: number;
  inactiveCategories: number;
  totalPublishedArticles: number;
  articlesPerCategory: Record<string, number>;
}
