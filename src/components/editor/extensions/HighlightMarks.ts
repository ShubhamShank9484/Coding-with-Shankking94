import { Editor } from '@tiptap/react';

export interface HighlightPreset {
  name: string;
  className: string;
  color: string;
  label: string;
  bgBadge: string;
}

export const BLOGGER_HIGHLIGHT_PRESETS: HighlightPreset[] = [
  {
    name: 'Blue',
    className: 'highlight',
    color: '#7c9cff',
    label: 'Blue (.highlight)',
    bgBadge: 'bg-[#7c9cff]',
  },
  {
    name: 'Green',
    className: 'highlight-green',
    color: '#8bd49c',
    label: 'Green (.highlight-green)',
    bgBadge: 'bg-[#8bd49c]',
  },
  {
    name: 'Pink',
    className: 'highlight-pink',
    color: '#ff6b9d',
    label: 'Pink (.highlight-pink)',
    bgBadge: 'bg-[#ff6b9d]',
  },
  {
    name: 'Yellow',
    className: 'highlight-yellow',
    color: '#e6c86e',
    label: 'Yellow (.highlight-yellow)',
    bgBadge: 'bg-[#e6c86e]',
  },
];

/**
 * Default CSS rules for Shankking94 Blogger highlights and code elements.
 * Injected into Compose editor canvas and isolated iframe previews.
 */
export const DEFAULT_BLOGGER_CSS = `
.highlight {
  color: #7c9cff !important;
  font-weight: bold;
}
.highlight-green {
  color: #8bd49c !important;
  font-weight: bold;
}
.highlight-pink {
  color: #ff6b9d !important;
  font-weight: bold;
}
.highlight-yellow {
  color: #e6c86e !important;
  font-weight: bold;
}
`;

/**
 * Applies or toggles a Blogger highlight class on the active text selection.
 */
export const applyBloggerHighlight = (editor: Editor, className: string): void => {
  if (!editor) return;

  const currentAttrs = editor.getAttributes('customSpan');
  if (currentAttrs?.class === className) {
    // If already active with this class, unset it
    editor.chain().focus().unsetCustomSpan().run();
  } else {
    // Otherwise apply new customSpan with target class
    editor.chain().focus().setCustomSpan({ class: className }).run();
  }
};

/**
 * Checks which Blogger highlight class is currently active at the cursor.
 */
export const getActiveBloggerHighlight = (editor: Editor): string | null => {
  if (!editor) return null;
  const currentAttrs = editor.getAttributes('customSpan');
  return currentAttrs?.class || null;
};
