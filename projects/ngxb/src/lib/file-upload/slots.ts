import { Directive, inject, input, TemplateRef } from '@angular/core';
import type { BsUploadFile, BsUploadIconName } from './types';

export interface BsUploadDropzoneContext {
  /** Opens the picker of the system. */
  browse: () => void;
  /** Whether files are held over it. */
  dragging: boolean;
}

/** In place of the button that files are dropped on. It needs a button of its own. */
@Directive({ selector: 'ng-template[bsUploadDropzone]' })
export class BsUploadDropzone {
  readonly template = inject<TemplateRef<BsUploadDropzoneContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsUploadDropzone,
    context: unknown,
  ): context is BsUploadDropzoneContext {
    return true;
  }
}

export interface BsUploadItemContext {
  $implicit: BsUploadFile;
  /** Also for one that was not sent yet, without `autoUpload`. */
  upload: () => void;
  cancel: () => void;
  retry: () => void;
  remove: () => void;
}

/** In place of what stands in the list for each file. */
@Directive({ selector: 'ng-template[bsUploadItem]' })
export class BsUploadItem {
  readonly template = inject<TemplateRef<BsUploadItemContext>>(TemplateRef);

  static ngTemplateContextGuard(_: BsUploadItem, context: unknown): context is BsUploadItemContext {
    return true;
  }
}

export interface BsUploadIconContext {
  /** The file it stands for. The one of the dropzone has none. */
  $implicit: BsUploadFile | null;
}

/** An icon of your own: `<ng-template bsUploadIcon="remove">`. */
@Directive({ selector: 'ng-template[bsUploadIcon]' })
export class BsUploadIcon {
  readonly name = input.required<BsUploadIconName>({ alias: 'bsUploadIcon' });
  readonly template = inject<TemplateRef<BsUploadIconContext>>(TemplateRef);

  static ngTemplateContextGuard(_: BsUploadIcon, context: unknown): context is BsUploadIconContext {
    return true;
  }
}
