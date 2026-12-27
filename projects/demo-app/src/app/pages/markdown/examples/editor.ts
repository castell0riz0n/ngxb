import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsMarkdownEditor, BsMarkdownTools } from '@whiteink/ngxb/markdown';

@Component({
  selector: 'app-markdown-editor-example',
  imports: [BsMarkdownEditor, BsMarkdownTools, FormsModule],
  template: `
    <label class="form-label" for="article">Article</label>
    <bs-markdown-editor
      inputId="article"
      mode="split"
      maxHeight="24rem"
      placeholder="Write something"
      [maxLength]="2000"
      [(ngModel)]="text"
    >
      <ng-template bsMarkdownTools let-editor>
        <button
          type="button"
          class="btn-text theme-secondary btn-sm"
          (click)="editor.insert('می‌شود')"
        >
          می‌شود
        </button>
      </ng-template>
    </bs-markdown-editor>
  `,
})
export class EditorExample {
  protected readonly text = signal(`## نان خانگی

آرد و آب را مخلوط کنید و **یک شب** صبر کنید.

- [x] آرد
- [ ] نمک

The oven must be hot: *250 °C* or more.`);
}
