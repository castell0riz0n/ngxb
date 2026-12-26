import { Component } from '@angular/core';
import { BsFileUpload } from '@whiteink/ngxb/file-upload';

@Component({
  selector: 'app-file-upload-basic-example',
  imports: [BsFileUpload],
  template: `
    <label class="form-label" for="upload-basic">Photos and tickets</label>
    <bs-file-upload
      inputId="upload-basic"
      multiple
      accept="image/*,.pdf"
      maxFiles="3"
      [maxFileSize]="2 * 1024 * 1024"
    />
  `,
})
export class BasicExample {}
