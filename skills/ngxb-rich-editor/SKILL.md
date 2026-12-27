---
name: ngxb-rich-editor
description: An editor for HTML with @whiteink/ngxb/rich-editor. Read it when people write formatted text in an app, above all when Persian, Arabic or Hebrew and English stand in one text, or when an app stores, shows or cleans such HTML.
---

# Rich editor

```bash
ng add @whiteink/ngxb --rich-editor
```

This installs the ten packages of ProseMirror that it needs. Nothing else in the library needs them. For Markdown, use `ngxb-markdown` instead.

```ts
import { BsRichEditor } from '@whiteink/ngxb/rich-editor';
```

```html
<label for="text">Text</label>
<bs-rich-editor inputId="text" [maxLength]="2000" [formControl]="text" />
```

- The value is a `string` of HTML. An empty text is `''`, so `Validators.required` works.
- It works with signal forms, reactive forms, `ngModel` and `[(value)]`. A text over `maxLength` gives the error `maxlength`, without the tags, and people can go on typing.
- Give it a `<label for>` with `inputId`, or an `aria-label`.
- `toolbar` is `'minimal'`, `'standard'`, `'full'`, `false`, or groups of names such as `[['bold', 'link'], ['dirLtr', 'dirRtl']]`. Bind an array from a field of the class, not a literal of a new array each time.
- `mode` is `'wysiwyg'`, `'preview'` or `'source'`, and can be bound in both directions, as can `fullscreen`.
- `bubbleMenu` (on) is a small menu beside selected words. `dirBadges` (off) names the direction of each block beside it while people write.
- At the beginning of a paragraph, `# `, `- `, `1. `, `[] `, `> ` and three backticks make a heading, a list, tasks, a quote and code.
- Your own buttons stand in `<ng-template bsRichEditorTools let-editor>`, and call `editor.run('bold')`, `editor.run('heading', 2)`, `editor.run('table', '3x2')`, `editor.run('table', 'rowAfter')` or `editor.insertHtml(html)`.

## Directions

Do not set `dir` on the editor for a text in two languages. Each paragraph, heading, list, quote and cell has its own `dir`, and `dir="auto"` finds it by the first letter. `defaultDir="rtl"` is for new paragraphs. A table has a `dir` for the order of its columns, and each cell one for its text.

In a line that goes the other way, a number, a code or a bracket can move to the wrong end. `inlineLtr` and `inlineRtl` give a few words a direction with `<span dir="ltr">`, and `bdi` sets apart words whose direction nobody knows, such as a name from a database.

## Store it and show it

```html
<div class="prose" [innerHTML]="text"></div>
```

- Add `node_modules/@whiteink/ngxb/themes/content.css` after Bootstrap's CSS where the text is shown. It draws task lists, pictures and justified text.
- The HTML has no `style`, no `id` and no script, so Angular's sanitizer leaves it as it is. Never use `bypassSecurityTrustHtml` for it.
- The editor is no protection for a server: anybody can send other HTML to it. Clean it there, too. Allow the attributes `dir`, `class`, `href`, `src`, `alt`, `width`, `height`, `scope`, `target`, `rel`, `download`, `start`, `colspan` and `rowspan`.
- The editor changes a value only when people write. HTML from elsewhere stays as it is until then, and what the editor does not know, such as `style`, goes with the first change.

## What people paste

Text from Word, Google Docs and web pages keeps its headings, lists, tables, links and directions. Fonts, sizes, colours and classes go. There is nothing to set for this. A picture that is written out in what is pasted (`data:`) is sent with `uploadFn`, and left out without one. Word gives only the address of a picture on the computer, so such a picture has to be copied alone.

## Pictures and files

`[uploadFn]` is the same function as in `ngxb-file-upload`. People choose or drop files, or paste pictures. A picture becomes a `<figure>`, and another file a link. While one is on its way, the control has the error `bsUploading`, and the value has nothing of it. One that failed gives `bsUploadFailed: { count }`. So check `control.valid` before you save.

Without `uploadFn`, people can only name the address of a picture. For a selected picture, the same button changes its description, caption, link and width, and two handles change its size.

A library of the app stands in the form for a new picture:

```html
<ng-template bsRichEditorMedia let-insert="insert" let-close="close">
  @for (item of library(); track item.url) {
    <button type="button" (click)="insert({ url: item.url, alt: item.title }); close()">{{ item.title }}</button>
  }
</ng-template>
```

With `kind: 'file'`, it is a link with a `name`. Import `BsRichEditorMedia`.

## Load it late, and keep a draft

ProseMirror is large. Where the editor is not what people see first, load it when it is needed:

```html
@defer (on viewport) {
  <bs-rich-editor inputId="text" [formControl]="text" />
} @placeholder {
  <div class="prose" [innerHTML]="text.value"></div>
}
```

The editor saves nothing by itself. A draft in the browser is three lines with `BsStorageService` of `ngxb-services`:

```ts
this.text.valueChanges
  .pipe(debounceTime(1000), takeUntilDestroyed())
  .subscribe((html) => this.storage.set('letter', html, { ttlMs: 86_400_000 }));
```

An app with Trusted Types allows the policies `angular`, `angular#unsafe-bypass`, `ngxb-rich-editor` and `ProseMirrorClipboard`. Angular uses the second one for each `[innerHTML]`, also after it has sanitized it.

## Settings

```ts
import { provideBsConfig } from '@whiteink/ngxb';
import '@whiteink/ngxb/rich-editor';

provideBsConfig({
  richEditor: {
    toolbar: 'full',
    colors: [{ label: 'Brand', class: 'fg-emphasis-primary' }],
    labels: { apply: 'اعمال' },
  },
});
```

Colours are classes and not values, so they fit light and dark. A class that is not in `colors` or `highlights` is taken out. `--ngxb-editor-font-ltr` and `--ngxb-editor-font-rtl` give each direction a font.
