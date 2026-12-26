import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BsFileUpload, BsUploadFile } from '@whiteink/ngxb/file-upload';

@Component({
  selector: 'app-file-upload-form-example',
  imports: [BsFileUpload, ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="send()">
      <label class="form-label" for="upload-passport">Copy of your passport</label>
      <bs-file-upload
        inputId="upload-passport"
        accept="image/*,.pdf"
        formControlName="passport"
        [showInvalid]="isMissing()"
      />
      @if (isMissing()) {
        <p class="fg-danger mt-2 mb-0" role="alert">Choose a file first.</p>
      }
      <div class="d-flex align-items-center gap-3 mt-4">
        <button type="submit" class="btn-solid theme-primary">Send</button>
        <span aria-live="polite">{{ sent() }}</span>
      </div>
    </form>
  `,
})
export class FormExample {
  protected readonly form = new FormGroup({
    passport: new FormControl<BsUploadFile | null>(null, Validators.required),
  });
  protected readonly sent = signal('');
  protected readonly isMissing = signal(false);

  protected send(): void {
    this.isMissing.set(this.form.invalid);
    const { passport } = this.form.value;
    if (!passport) return;
    // In an app: put it in a FormData and send that.
    const body = new FormData();
    body.append('passport', passport.file);
    this.sent.set(`${passport.name} is on its way`);
    this.form.reset();
  }
}
