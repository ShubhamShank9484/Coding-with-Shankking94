import { Extension } from '@tiptap/core';

/**
 * PreservedAttributes Extension for TipTap
 *
 * Attaches standard HTML attributes (`class`, `style`, `id`) to core TipTap
 * block-level nodes and inline code so that custom styles, Blogger CSS rules,
 * and code syntax classes are never stripped during roundtrips.
 */
export const PreservedAttributes = Extension.create({
  name: 'preservedAttributes',

  addGlobalAttributes() {
    return [
      {
        types: [
          'paragraph',
          'heading',
          'codeBlock',
          'blockquote',
          'bulletList',
          'orderedList',
          'listItem',
          'table',
          'tableRow',
          'tableHeader',
          'tableCell',
          'code',
        ],
        attributes: {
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
          id: {
            default: null,
            parseHTML: (element) => element.getAttribute('id'),
            renderHTML: (attributes) => {
              if (!attributes.id) return {};
              return { id: attributes.id };
            },
          },
        },
      },
    ];
  },
});
