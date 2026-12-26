import { Component } from '@angular/core';
import { BsFileUpload, BsUploadFn, BsUploadIcon } from '@whiteink/ngxb/file-upload';

@Component({
  selector: 'app-file-upload-pictures-example',
  imports: [BsFileUpload, BsUploadIcon],
  template: `
    <bs-file-upload
      aria-label="Photos of the trip"
      accept="image/*"
      multiple
      previewZoom
      summary
      [uploadFn]="send"
    >
      <ng-template bsUploadIcon="dropzone">
        <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true">
          <g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
            <path d="M3 7h4l2-3h6l2 3h4v13H3z" />
            <circle cx="12" cy="13" r="4" />
          </g>
        </svg>
      </ng-template>
    </bs-file-upload>
  `,
})
export class PicturesExample {
  /** There is no server here, so it only acts as one. A Promise works as well as an Observable. */
  protected readonly send: BsUploadFn<string> = async (file, { progress, signal }) => {
    for (let part = 1; part <= 10 && !signal.aborted; part++) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      progress((part * file.size) / 10);
    }
    return `stored/${file.name}`;
  };
}
