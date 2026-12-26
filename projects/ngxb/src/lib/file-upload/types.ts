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
  /** The limit is written out, such as `5 MB`. */
  tooLarge: (name: string, max: string) => string;
  wrongType: (name: string) => string;
  tooMany: (max: number) => string;
  added: (count: number) => string;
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
