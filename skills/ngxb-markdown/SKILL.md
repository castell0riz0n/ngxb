---
name: ngxb-markdown
description: Markdown with @whiteink/ngxb/markdown. Read it when an app shows a readme, a comment, an article or the answer of a language model, or needs code colours, formulas, Mermaid or a table of contents in it.
---

# Markdown

```bash
npm install marked
```

```ts
import { BsMarkdown } from '@whiteink/ngxb/markdown';
```

```html
<bs-markdown [value]="text()" />
```

## What is safe

- The text can come from anybody. HTML in it is shown as text, and links and pictures only go to `http`, `https` and paths; links also to `mailto` and `tel`.
- `html="sanitize"` draws HTML in the text, as far as Angular's sanitizer lets it. Scripts, styles and SVG are gone.
- `[sanitizer]` cleans that HTML in another way. Give a function that returns `SafeHtml` only if it really cleans, such as DOMPurify.
- Never give a text of people to `bypassSecurityTrustHtml`.

## Directions

`dir="auto"`, the default, looks at the first letter of each paragraph, heading, list, quote and table. Do not split a text by language yourself. `dir="rtl"` or `dir="ltr"` gives everything one direction, but code always runs from left to right.

## Settings

```ts
import { provideBsConfig } from '@whiteink/ngxb';
import '@whiteink/ngxb/markdown';

provideBsConfig({
  markdown: {
    highlight: (code, lang) => colour(code, lang),
    math: (tex, isBlock) => formula(tex, isBlock),
    blocks: { mermaid: MermaidBlock },
    linkTarget: '_blank',
  },
});
```

- The library brings no highlighter, KaTeX or Mermaid. These functions give HTML, a Promise of it, or `null` for plain text.
- A `string` is sanitized, so inline styles and SVG are lost. Shiki and KaTeX need them: return `SafeHtml` from `DomSanitizer.bypassSecurityTrustHtml`, since their output is their own.
- On a server only what comes without a Promise is drawn. The rest follows in the browser.
- `blocks` gives a component for a language of code. It has the inputs `code` and `lang`.
- Without `math`, `$x$` stays text.

## Table of contents

```html
<bs-markdown #text="bsMarkdown" idPrefix="help-" [value]="text()" />
@for (heading of text.toc(); track heading.id) {
  <a [href]="path + '#' + heading.id">{{ heading.text }}</a>
}
```

Give `idPrefix` when a page has several texts, or when others write them. Links to `#a-heading` in the text find it with or without the prefix.
