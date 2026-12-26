import { Component } from '@angular/core';
import { BsFileUpload } from '@whiteink/ngxb/file-upload';

@Component({
  selector: 'app-file-upload-folder-example',
  imports: [BsFileUpload],
  template: `
    <bs-file-upload #upload="bsFileUpload" aria-label="Folder of a trip" directory multiple />
    @if (upload.files().length > 1) {
      <button type="button" class="btn-outline theme-secondary mt-3" (click)="upload.clear()">
        Remove all {{ upload.files().length }}
      </button>
    }
  `,
})
export class FolderExample {}
