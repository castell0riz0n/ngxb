import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsUploadFn } from '@whiteink/ngxb/file-upload';
import { BsMarkdownEditor } from '@whiteink/ngxb/markdown';

@Component({
  selector: 'app-markdown-upload-example',
  imports: [BsMarkdownEditor, ReactiveFormsModule],
  template: `
    <label class="form-label" for="report">Report</label>
    <bs-markdown-editor
      inputId="report"
      accept="image/*,.pdf"
      maxHeight="20rem"
      [formControl]="report"
      [uploadFn]="send"
      [maxFileSize]="5_000_000"
    />
    <button class="btn-solid theme-primary mt-3" [disabled]="report.invalid" (click)="save()">
      Save
    </button>
    <p class="mt-3 mb-0" aria-live="polite">{{ saved() }}</p>
  `,
})
export class UploadExample {
  protected readonly report = new FormControl('Drop a picture here: ', { nonNullable: true });
  protected readonly saved = signal('');

  /** Pretends to be a server, for two seconds. Every second try fails. */
  protected readonly send: BsUploadFn<string> = async (file, { signal, progress }) => {
    const hasFailed = this.tries++ % 2 === 1;
    for (let part = 1; part <= 10; part++) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      signal.throwIfAborted();
      progress(part, 10);
    }
    if (hasFailed) throw new Error('No connection');
    return file.type.startsWith('image/') ? URL.createObjectURL(file) : `files/${file.name}`;
  };
  private tries = 0;

  protected save(): void {
    this.saved.set(`Saved ${this.report.value.length} characters.`);
  }
}
