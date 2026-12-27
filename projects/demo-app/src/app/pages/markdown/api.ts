import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-markdown',
    text: 'Its text has the look of .prose, which is Bootstrap’s own.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['value', 'string | null | undefined', "''", 'The Markdown.'],
      [
        'dir',
        "'auto' | 'ltr' | 'rtl'",
        "'auto'",
        'With auto, the first letter of each paragraph, list and table says where it begins. Code always runs from left to right.',
      ],
      [
        'html',
        "'escape' | 'sanitize'",
        "'escape'",
        'HTML in the text is shown as text, or drawn as far as Angular’s sanitizer lets it.',
      ],
      [
        'sanitizer',
        '(html: string) => string | SafeHtml',
        'none',
        'Cleans that HTML in your own way, such as with DOMPurify. Angular sanitizes a string once more. For SafeHtml, you answer yourself.',
      ],
      ['breaks', 'boolean', 'false', 'The end of a line is one in the text, too.'],
      ['copyCode', 'boolean', 'true', 'A button on code that copies it.'],
      ['languageBadge', 'boolean', 'true', 'The language above the code.'],
      ['anchors', 'boolean', 'true', 'A link beside each heading that leads to it.'],
      ['zoomImages', 'boolean', 'false', 'A press on a picture shows it in a dialog.'],
      [
        'idPrefix',
        'string',
        "''",
        'Before the id of each heading, for a page with several texts, and so that a text cannot take an id of the page.',
      ],
      ['linkTarget', "'_blank'", 'none', 'Opens links to other sites in a new tab.'],
      [
        'toc',
        'Signal<BsMarkdownHeading[]>',
        '',
        'The headings, with id, level and text. Read it through #text="bsMarkdown".',
      ],
      ['(tocChange)', 'BsMarkdownHeading[]', '', 'The headings, at first and when they change.'],
    ],
  },
  {
    title: 'What it reads',
    text: 'CommonMark and the additions of GitHub.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['> [!NOTE]', 'A callout. Also TIP, IMPORTANT, WARNING and CAUTION.'],
      ['- [x]', 'A task. Its box is only to look at.'],
      ['$x$ and $$ x $$', 'A formula in the line or as a block, once the settings have math.'],
      ['&zwnj;', 'The names of HTML for signs, those that people type.'],
    ],
  },
  {
    title: 'provideBsConfig({ markdown })',
    text: 'A string that these functions give is sanitized, which takes away styles and SVG. Give SafeHtml for output that you trust. A page from a server only has what comes without a Promise, and the rest follows in the browser.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'highlight',
        '(code, lang) => html | null | Promise',
        'Colours code, such as with highlight.js or Shiki. With null, or when it fails, code stays plain.',
      ],
      ['math', '(tex, isBlock) => html | Promise', 'Draws a formula, such as with KaTeX.'],
      [
        'blocks',
        'Record<string, Type<BsMarkdownBlock>>',
        'A component for a language of code, with the inputs code and lang. This is the place for Mermaid.',
      ],
      ['linkTarget', "'_blank'", 'Where links to other sites open.'],
      ['labels', 'Partial<BsMarkdownLabels>', 'Every text of its own, such as for callouts.'],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [['--ngxb-markdown-code-bg', 'Behind blocks of code. Default: --bs-bg-1.']],
  },
];
