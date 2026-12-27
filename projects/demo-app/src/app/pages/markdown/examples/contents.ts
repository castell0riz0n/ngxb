import { Component } from '@angular/core';
import { BsMarkdown } from '@whiteink/ngxb/markdown';

@Component({
  selector: 'app-markdown-contents-example',
  imports: [BsMarkdown],
  template: `
    <nav class="mb-4" aria-label="On this page">
      <ul class="mb-0">
        @for (heading of text.toc(); track heading.id) {
          <li [style.margin-inline-start.rem]="heading.level - 3">
            <a [href]="'markdown#' + heading.id">{{ heading.text }}</a>
          </li>
        }
      </ul>
    </nav>
    <bs-markdown
      #text="bsMarkdown"
      idPrefix="house-"
      html="sanitize"
      zoomImages
      linkTarget="_blank"
      [value]="rules"
    />
  `,
})
export class ContentsExample {
  protected readonly rules = `### The house

Our sign, which a press shows larger: ![A sign with a letter](sign.svg)

### The kitchen

Press <kbd>Start</kbd> once. More is <u>not</u> needed.

#### The oven

It is hot for an hour. [What to do with a burn](https://en.wikipedia.org/wiki/Burn).`;
}
