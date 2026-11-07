import { DifficultyLevel } from './index';
export type { DifficultyLevel };

export type TemplateCategory =
  | 'coding'
  | 'technology'
  | 'theory'
  | 'project'
  | 'tutorial'
  | 'media'
  | 'general'
  | 'interview'
  | 'custom';

export type BlockType =
  | 'title'
  | 'intro'
  | 'heading'
  | 'paragraph'
  | 'image'
  | 'image_text'
  | 'code'
  | 'example_io'
  | 'table'
  | 'blockquote'
  | 'note'
  | 'warning'
  | 'tip'
  | 'list'
  | 'conclusion'
  | 'custom_html';

export type ImagePosition =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'center'
  | 'full_width'
  | 'gallery';

export type ImageShape = 'standard' | 'rounded' | 'circular';
export type ImageSize = 'small' | 'medium' | 'large' | 'full' | 'custom';
export type CropAspect = 'free' | '1:1' | '4:3' | '16:9';

export interface ImageConfig {
  url: string;
  caption?: string;
  altText?: string;
  position: ImagePosition;
  shape: ImageShape;
  size: ImageSize;
  customWidth?: number;
  customHeight?: number;
  rotate?: number;
  cropAspect?: CropAspect;
  textWrap?: boolean;
}

export interface TableColumn {
  header: string;
  width?: string;
}

export interface TableConfig {
  headers: string[];
  rows: string[][];
}

export interface ExampleIO {
  input: string;
  output: string;
  explanation?: string;
}

export interface TemplateBlock {
  id: string;
  type: BlockType;
  title: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  headingLevel?: 2 | 3 | 4;
  defaultImageConfig?: Partial<ImageConfig>;
  defaultContent?: string;
  language?: string; // e.g. 'java', 'python', 'cpp', 'javascript'
  listType?: 'bullet' | 'ordered';
  tableConfig?: TableConfig;
  exampleIo?: ExampleIO;
  customCssClass?: string;
}

export interface ArticleTemplate {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: TemplateCategory;
  icon: string; // Lucide icon name, e.g. 'Code', 'Cpu', 'BookOpen'
  difficulty?: DifficultyLevel;
  isSystem: boolean;
  ownerId?: string | null;
  visibility: 'global' | 'private';
  blocks: TemplateBlock[];
  tags?: string[];
  defaultImagePlacement: ImagePosition;
  createdAt: string;
  updatedAt: string;
}

export interface FormArticleData {
  templateId: string;
  title: string;
  shortDescription: string;
  category: string;
  subcategory?: string;
  difficulty?: DifficultyLevel;
  language?: string;
  tags: string[];
  blockValues: Record<string, string>;
  blockImages: Record<string, ImageConfig>;
  blockTables?: Record<string, TableConfig>;
  blockExamples?: Record<string, ExampleIO>;
  blockLists?: Record<string, string[]>;
  customBlocks?: TemplateBlock[];
  lastSavedAt?: string;
}
