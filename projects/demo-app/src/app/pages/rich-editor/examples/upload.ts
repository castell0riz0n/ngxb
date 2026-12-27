import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsUploadFn } from '@whiteink/ngxb/file-upload';
import { BsRichEditor, BsRichEditorMedia } from '@whiteink/ngxb/rich-editor';

@Component({
  selector: 'app-rich-editor-upload-example',
  imports: [BsRichEditor, BsRichEditorMedia, ReactiveFormsModule],
  template: `
    <label class="form-label" for="trip">Trip report</label>
    <bs-rich-editor
      inputId="trip"
      accept="image/*,.pdf"
      maxHeight="24rem"
      [formControl]="trip"
      [uploadFn]="send"
      [maxFileSize]="5_000_000"
    >
      <!-- What the app has already. It stands in the form for a new picture. -->
      <ng-template bsRichEditorMedia let-insert="insert" let-close="close">
        <button
          type="button"
          class="btn-outline theme-secondary btn-sm"
          (click)="insert({ url: 'sign.svg', alt: 'Our logo', width: 120 }); close()"
        >
          Use our logo
        </button>
      </ng-template>
    </bs-rich-editor>
    <button class="btn-solid theme-primary mt-3" [disabled]="trip.invalid" (click)="save()">
      Save
    </button>
    <p class="mt-3 mb-0" aria-live="polite">{{ saved() }}</p>
  `,
})
export class UploadExample {
  protected readonly trip = new FormControl('<p dir="auto">Drop a picture here.</p>', {
    nonNullable: true,
  });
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
    this.saved.set(`Saved ${this.trip.value.length} characters of HTML.`);
  }
}
