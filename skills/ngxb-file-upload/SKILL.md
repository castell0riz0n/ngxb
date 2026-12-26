---
name: ngxb-file-upload
description: The file upload of @whiteink/ngxb, with drop, limits, folders, progress, cancel, retry and small pictures. Use it when an app takes files from people, sends them to a server, or has files in a form.
---

# `<bs-file-upload>`

Check type, size and number of the files on the server, always. `accept`, `maxFileSize` and `maxFiles` only help people; anyone can send something else.

## Choose how files are sent

| Want | Do | Value of the form |
| --- | --- | --- |
| The form sends them itself | neither `uploadFn` nor `url` | all files in the list |
| Your own service, or one that signs, splits or resumes | `[uploadFn]` | those that arrived |
| One simple address | `url`, with `method`, `headers`, `fieldName`, `withCredentials` | those that arrived |

- `uploadFn` gives an Observable of `BsUploadEvent`, or a Promise of what the server answered.
- `url` sends through `HttpClient`, so interceptors work. It knows how far it is only with `provideHttpClient(withXhr())`. Without it, the ring turns until the file is there. The same holds for `HttpClient` in a function of your own. Do not turn to `reportUploadProgress` without `withXhr()`: it throws.
- Cookies go to another origin only with `withCredentials`. Do not put a token into `headers` as a fixed text; use an interceptor.

```ts
import { HttpClient, HttpEventType } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { BsFileUpload, BsUploadEvent, BsUploadFn } from '@whiteink/ngxb/file-upload';
import { filter, map } from 'rxjs';

@Component({
  selector: 'app-photos',
  imports: [BsFileUpload],
  template: `
    <label class="form-label" for="photos">Photos</label>
    <bs-file-upload inputId="photos" multiple accept="image/*" [uploadFn]="send" />
  `,
})
export class Photos {
  private readonly http = inject(HttpClient);

  protected readonly send: BsUploadFn<{ id: string }> = (file) =>
    this.http
      .post<{ id: string }>('/api/photos', file, { observe: 'events', reportProgress: true })
      .pipe(
        map((event): BsUploadEvent<{ id: string }> | null => {
          if (event.type === HttpEventType.UploadProgress) {
            return { type: 'progress', loaded: event.loaded, total: event.total };
          }
          return event.type === HttpEventType.Response
            ? { type: 'response', body: event.body! }
            : null;
        }),
        filter((event) => event !== null),
      );
}
```

A function with a Promise passes `context.signal` on, or cancel does not stop anything: `fetch(url, { method: 'POST', body: file, signal: context.signal })`. `fetch` does not fail for a status such as 413, so throw when `response.ok` is false.

## In a form

- With `multiple` the value is an array, else one file or `null`. `valueMapper` decides what stands for a file, such as `(file) => file.response.id`.
- While files are sent, the control has the error `bsUploading`; for those that failed, `bsUploadFailed: { count }`. So a form cannot be submitted too early. Files that wait for `uploadAll()` are no error.
- `Validators.required` works. In a signal form, `required` takes an empty array for a value: use `minLength(path, 1)` with `multiple`.
- A form can only empty it, with `null` or `[]`. Show files that are on the server already in a list of your own.

## Rules

- Never show a file of someone else from its object URL in a link, a frame or a new window. `previewUrl` is for the `src` of an `<img>` only, and it stops working when the file leaves the list.
- Write names as text, never with `innerHTML`.
- A place of your own, `ng-template[bsUploadDropzone]`, needs a real `<button>` that calls `browse()`. Else people without a mouse cannot choose a file.
- It needs a name: a `<label>` whose `for` is the `inputId`, or `aria-label`.
