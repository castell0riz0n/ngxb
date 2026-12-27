import { Component, input } from '@angular/core';
import { provideBsScopedConfig } from '@whiteink/ngxb';
import { BsMarkdown } from '@whiteink/ngxb/markdown';
import { BsSparkline } from '@whiteink/ngxb/sparkline';
import hljs from 'highlight.js/lib/core';
import typescript from 'highlight.js/lib/languages/typescript';

hljs.registerLanguage('ts', typescript);

/** Draws three backticks with the language `trend`. Mermaid would work in the same way. */
@Component({
  selector: 'app-trend-block',
  imports: [BsSparkline],
  template: `<bs-sparkline
    aria-label="Guests in a week"
    [values]="code().trim().split(' ').map(toNumber)"
  />`,
})
class TrendBlock {
  readonly code = input.required<string>();
  readonly lang = input.required<string>();
  protected readonly toNumber = Number;
}

@Component({
  selector: 'app-markdown-code-example',
  imports: [BsMarkdown],
  // Usually for the whole app, in provideBsConfig({ markdown: { … } }).
  providers: [
    provideBsScopedConfig({
      markdown: {
        highlight: (code, lang) =>
          hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : null,
        math: (tex) => tex.replace(/\^(\w)/g, '<sup>$1</sup>'),
        blocks: { trend: TrendBlock },
      },
    }),
  ],
  template: `<bs-markdown [value]="text" />`,
})
export class CodeExample {
  protected readonly text = `\`\`\`ts
const nights = signal(3);
const price = computed(() => nights() * 80); // in euros
\`\`\`

A formula in the text, such as $a^2 + b^2 = c^2$, and a component of the app:

\`\`\`trend
12 18 15 22 30 41 38
\`\`\``;
}
