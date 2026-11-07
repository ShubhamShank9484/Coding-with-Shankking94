import { Mark, mergeAttributes } from '@tiptap/core';

export interface CustomSpanAttributes {
  class?: string | null;
  style?: string | null;
  title?: string | null;
}

export interface CustomSpanOptions {
  HTMLAttributes: Record<string, unknown>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    customSpan: {
      /**
       * Set a custom span mark with class, style, and/or title
       */
      setCustomSpan: (attributes: CustomSpanAttributes) => ReturnType;
      /**
       * Toggle a custom span mark with specific class
       */
      toggleCustomSpan: (attributes: CustomSpanAttributes) => ReturnType;
      /**
       * Remove custom span mark from selection
       */
      unsetCustomSpan: () => ReturnType;
    };
  }
}

/**
 * CustomSpan Mark for TipTap
 *
 * Preserves <span class="..." style="..." title="..."> tags and prevents
 * custom styling classes from being stripped during Compose visual editing.
 */
export const CustomSpan = Mark.create<CustomSpanOptions>({
  name: 'customSpan',

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  addAttributes() {
    return {
      class: {
        default: null,
        parseHTML: (element) => element.getAttribute('class'),
        renderHTML: (attributes) => {
          if (!attributes.class) return {};
          return { class: attributes.class };
        },
      },
      style: {
        default: null,
        parseHTML: (element) => element.getAttribute('style'),
        renderHTML: (attributes) => {
          if (!attributes.style) return {};
          return { style: attributes.style };
        },
      },
      title: {
        default: null,
        parseHTML: (element) => element.getAttribute('title'),
        renderHTML: (attributes) => {
          if (!attributes.title) return {};
          return { title: attributes.title };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span',
        getAttrs: (node) => {
          const el = node as HTMLElement;
          // Capture span if it has class, style, or title attributes
          if (el.hasAttribute('class') || el.hasAttribute('style') || el.hasAttribute('title')) {
            return {};
          }
          return false;
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes), 0];
  },

  addCommands() {
    return {
      setCustomSpan:
        (attributes) =>
        ({ commands }) => {
          return commands.setMark(this.name, attributes);
        },
      toggleCustomSpan:
        (attributes) =>
        ({ commands }) => {
          return commands.toggleMark(this.name, attributes);
        },
      unsetCustomSpan:
        () =>
        ({ commands }) => {
          return commands.unsetMark(this.name);
        },
    };
  },
});
