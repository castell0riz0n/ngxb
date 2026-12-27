import { Component, signal } from '@angular/core';
import { BsFileUpload, BsUploadEvent, BsUploadFn } from '@whiteink/ngxb/file-upload';
import { concatMap, delay, endWith, from, of, throwError } from 'rxjs';

@Component({
  selector: 'app-file-upload-sending-example',
  imports: [BsFileUpload],
  template: `
    <bs-file-upload
      #upload="bsFileUpload"
      aria-label="Files of the trip"
      multiple
      [uploadFn]="send"
      [autoUpload]="isAuto()"
      concurrency="2"
    />
    <div class="d-flex flex-wrap align-items-center gap-3 mt-3">
      <button type="button" class="btn-outline theme-secondary" (click)="upload.uploadAll()">
        Upload all
      </button>
      <button type="button" class="btn-outline theme-secondary" (click)="upload.cancelAll()">
        Cancel all
      </button>
      <label class="d-flex align-items-center gap-2">
        <input
          name="isAuto"
          class="check"
          type="checkbox"
          checked
          (change)="isAuto.set(!isAuto())"
        />
        Send at once
      </label>
      <label class="d-flex align-items-center gap-2">
        <input name="isBroken" class="check" type="checkbox" (change)="isBroken.set(!isBroken())" />
        Let it fail
      </label>
    </div>
  `,
})
export class SendingExample {
  protected readonly isAuto = signal(true);
  protected readonly isBroken = signal(false);

  /** There is no server here, so it only acts as one. In an app, use HttpClient, or `url`. */
  protected readonly send: BsUploadFn<string> = ({ name, size }) => {
    const parts = Array.from({ length: 20 }, (_, index) => ((index + 1) * size) / 20);
    return from(parts).pipe(
      concatMap((loaded) => {
        if (this.isBroken() && loaded > size / 2) return throwError(() => new Error('No server'));
        return of<BsUploadEvent<string>>({ type: 'progress', loaded }).pipe(delay(150));
      }),
      endWith<BsUploadEvent<string>>({ type: 'response', body: `stored/${name}` }),
    );
  };
}
