---
name: ngxb-markdown
description: Markdown with @whiteink/ngxb/markdown. Read it when an app shows a readme, a comment, an article or the answer of a language model, when people write Markdown, or when it needs code colours, formulas, Mermaid or a table of contents in it.
---

# Markdown

```bash
npm install marked
```

```ts
import { BsMarkdown, BsMarkdownEditor } from '@whiteink/ngxb/markdown';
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

## Let people write

```html
<label for="text">Text</label>
<bs-markdown-editor inputId="text" mode="split" maxHeight="24rem" [maxLength]="2000" [formControl]="text" />
```

- The value is a `string` of Markdown, never HTML. Store it as it is, and show it with `<bs-markdown>`.
- It works with signal forms, reactive forms, `ngModel` and `[(value)]`. A text over `maxLength` gives the error `maxlength`, and people can go on typing.
- `toolbar` is `'full'`, `'minimal'`, `false`, or groups of names such as `[['bold', 'italic'], ['mode']]`. Bind an array from a field of the class, not a literal of a new array each time.
- `mode`, `dir` and `fullscreen` can be bound in both directions. In a place under 640 pixels, `mode="split"` shows one of the two, so do not switch it yourself for phones.
- Your own buttons stand in `<ng-template bsMarkdownTools let-editor>`, and call `editor.insert(text)` or `editor.run('bold')`.
- Give it a `<label for>` with `inputId`, or an `aria-label`.
- `[uploadFn]` lets people drop, paste and choose pictures. It is the same function as in `ngxb-file-upload`. When it answers with something other than a string or `{ url }`, give `[uploadUrl]="(answer) => answer.path"`. With `accept="image/*,.pdf"`, other files become links.
- While a file is on its way, the control has the error `bsUploading`, and the value has nothing of the file. One that failed gives `bsUploadFailed: { count }`. So check `control.valid` before you save.
- Its texts are in `markdown.editor.labels` of the settings, and classes of an icon font in `markdown.editor.icons`.

## Table of contents

```html
<bs-markdown #text="bsMarkdown" idPrefix="help-" [value]="text()" />
@for (heading of text.toc(); track heading.id) {
  <a [href]="path + '#' + heading.id">{{ heading.text }}</a>
}
```

Give `idPrefix` when a page has several texts, or when others write them. Links to `#a-heading` in the text find it with or without the prefix.
