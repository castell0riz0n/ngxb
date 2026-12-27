import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsMarkdown } from '@whiteink/ngxb/markdown';

@Component({
  selector: 'app-markdown-basic-example',
  imports: [BsMarkdown, FormsModule],
  template: `
    <label class="form-label" for="markdown-text">Your text</label>
    <textarea
      id="markdown-text"
      class="form-control mb-4"
      rows="10"
      dir="auto"
      [(ngModel)]="text"
    ></textarea>
    <bs-markdown [value]="text()" [anchors]="false" />
  `,
})
export class BasicExample {
  protected readonly text = signal(`### A trip to Shiraz

We leave on **Friday** at \`07:30\`. The way is [on the map](https://www.openstreetmap.org).

- [x] Tickets
- [ ] Rooms near the garden

| Day | Place | Price |
| :-: | ----- | ----: |
| 1 | Eram Garden | 12 € |
| 2 | Persepolis | 25 € |

> [!TIP]
> Take water with you. There is no shop on the way.`);
}
