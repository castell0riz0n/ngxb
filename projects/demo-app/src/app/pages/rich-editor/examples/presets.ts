import { Component, signal } from '@angular/core';
import { BsRichEditor, BsRichEditorPreset } from '@whiteink/ngxb/rich-editor';

@Component({
  selector: 'app-rich-editor-presets-example',
  imports: [BsRichEditor],
  template: `
    <div class="btn-group mb-3" role="group" aria-label="Toolbar">
      @for (preset of presets; track preset) {
        <button
          type="button"
          class="btn-outline theme-secondary btn-sm"
          [class.active]="toolbar() === preset"
          [attr.aria-pressed]="toolbar() === preset"
          (click)="toolbar.set(preset)"
        >
          {{ preset }}
        </button>
      }
    </div>
    <bs-rich-editor
      aria-label="Note"
      placeholder="Write something"
      minHeight="8rem"
      [toolbar]="toolbar()"
      [(value)]="text"
    />
  `,
})
export class PresetsExample {
  protected readonly presets: BsRichEditorPreset[] = ['minimal', 'standard', 'full'];
  protected readonly toolbar = signal<BsRichEditorPreset>('minimal');
  protected readonly text = signal('');
}
