import type { Observable } from 'rxjs';

export type BsUploadStatus = 'queued' | 'uploading' | 'success' | 'error' | 'canceled';

/** One file in the list. A new object whenever something about it changes. */
export interface BsUploadFile<R = unknown> {
  readonly id: string;
  readonly file: File;
  readonly name: string;
  readonly size: number;
  readonly type: string;
  /** Where it was in its folder, when a folder was chosen. */
  readonly path: string;
  readonly status: BsUploadStatus;
  /** 0 to 100. */
  readonly progress: number;
  readonly response?: R;
  readonly error?: unknown;
}

export type BsUploadEvent<R = unknown> =
  /** Without `total`, the size of the file is meant. */
  | { type: 'progress'; loaded: number; total?: number }
  /** What the server answered. The upload is over when the Observable completes. */
  | { type: 'response'; body: R };

export interface BsUploadContext<R = unknown> {
  /** Aborted when the upload is canceled. */
  readonly signal: AbortSignal;
  readonly item: BsUploadFile<R>;
  /** For a function that returns a Promise. */
  progress(loaded: number, total?: number): void;
}

/** Sends one file. */
export type BsUploadFn<R = unknown> = (
  file: File,
  context: BsUploadContext<R>,
) => Observable<BsUploadEvent<R>> | Promise<R>;

/** A file that did not get into the list. */
export interface BsUploadRejection {
  file: File;
  reason: 'type' | 'size' | 'count';
}

export interface BsFileUploadLabels {
  /** Before `browse`, in the area where files can be dropped. */
  dropzone: string;
  browse: string;
  remove: (name: string) => string;
  upload: (name: string) => string;
  cancel: (name: string) => string;
  retry: (name: string) => string;
  /** The limit is written out, such as `5 MB`. */
  tooLarge: (name: string, max: string) => string;
  wrongType: (name: string) => string;
  tooMany: (max: number) => string;
  added: (count: number) => string;
  uploaded: (name: string) => string;
  failed: (name: string) => string;
  canceled: (name: string) => string;
}

export interface BsFileUploadConfig {
  /** For sizes, such as `'de-DE'`. Default is Angular's `LOCALE_ID`. */
  locale?: string;
  labels?: Partial<BsFileUploadLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    fileUpload?: BsFileUploadConfig;
  }
}
