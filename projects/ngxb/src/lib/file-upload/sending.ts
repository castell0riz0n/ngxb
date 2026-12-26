import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { defer, EMPTY, from, isObservable, map, mergeMap, Observable, of } from 'rxjs';
import type { BsUploadContext, BsUploadEvent, BsUploadFn } from './types';

export interface HttpTarget {
  url: string;
  method: string;
  headers: Record<string, string>;
  withCredentials: boolean;
  fieldName: string;
}

/** Sends a form with one file in it. */
export function sendWithHttp<R>(http: HttpClient, target: HttpTarget): BsUploadFn<R> {
  const { url, method, headers, withCredentials, fieldName } = target;
  return (file) => {
    const body = new FormData();
    body.append(fieldName, file, file.name);
    return http
      .request<R>(method, url, {
        body,
        headers,
        withCredentials,
        observe: 'events',
        // `reportUploadProgress` throws without `withXhr()`. This one only tells nothing then.
        reportProgress: true,
      })
      .pipe(mergeMap(toUploadEvent));
  };
}

function toUploadEvent<R>(event: HttpEvent<R>): Observable<BsUploadEvent<R>> {
  if (event.type === HttpEventType.UploadProgress) {
    return of({ type: 'progress', loaded: event.loaded, total: event.total });
  }
  return event.type === HttpEventType.Response
    ? of({ type: 'response', body: event.body as R })
    : EMPTY;
}

/** The function of the app, whatever it gives or throws. */
export function send<R>(
  uploadFn: BsUploadFn<R>,
  context: BsUploadContext<R>,
): Observable<BsUploadEvent<R>> {
  return defer(() => {
    const result = uploadFn(context.item.file, context);
    return isObservable(result)
      ? result
      : from(result).pipe(map((body): BsUploadEvent<R> => ({ type: 'response', body })));
  });
}
