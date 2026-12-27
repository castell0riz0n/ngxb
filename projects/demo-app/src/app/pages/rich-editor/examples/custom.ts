import { Component, signal } from '@angular/core';
import { BsRichEditor, BsRichEditorTool, BsRichEditorTools } from '@whiteink/ngxb/rich-editor';

@Component({
  selector: 'app-rich-editor-custom-example',
  imports: [BsRichEditor, BsRichEditorTools],
  template: `
    <bs-rich-editor
      aria-label="Invitation"
      defaultDir="rtl"
      minHeight="8rem"
      [toolbar]="tools"
      [(value)]="text"
    >
      <ng-template bsRichEditorTools let-editor>
        <button
          type="button"
          class="btn-text theme-secondary btn-sm"
          (click)="editor.insertHtml(guest)"
        >
          Name of the guest
        </button>
      </ng-template>
    </bs-rich-editor>

    <p class="mt-4 mb-2">As the app shows it:</p>
    <div class="prose card card-body" [innerHTML]="text()"></div>
  `,
  styles: `
    :host {
      --ngxb-editor-font-ltr: Georgia, serif;
      --ngxb-editor-font-rtl: Tahoma, sans-serif;
    }
  `,
})
export class CustomExample {
  protected readonly tools: BsRichEditorTool[][] = [
    ['bold', 'color'],
    ['dirLtr', 'dirRtl'],
    ['inlineLtr', 'insertMark'],
  ];
  /** The server puts the name in its place. */
  protected readonly guest = '<bdi>{{name}}</bdi>';
  protected readonly text = signal(
    `<p dir="rtl"><bdi>{{name}}</bdi> عزیز، به جشن ما بیایید!</p>
<p dir="ltr">Dear <bdi>{{name}}</bdi>, please come to our party.</p>`,
  );
}
