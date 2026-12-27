import { Directive, inject, TemplateRef } from '@angular/core';
import type { BsRichEditor } from './editor';
import type { BsRichEditorAsset } from './types';

/** What stands at the end of the toolbar. It gets the editor: `let-editor`. */
@Directive({ selector: 'ng-template[bsRichEditorTools]' })
export class BsRichEditorTools {
  /** @internal */
  readonly template = inject<TemplateRef<{ $implicit: BsRichEditor<any> }>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsRichEditorTools,
    context: unknown,
  ): context is { $implicit: BsRichEditor<any> } {
    return true;
  }
}

/** @internal */
export interface MediaContext {
  insert: (asset: BsRichEditorAsset) => void;
  close: () => void;
}

/**
 * What the app has to choose a picture from, such as a library of media. It stands in the form for a
 * new picture, and gets two functions: `let-insert="insert"` and `let-close="close"`.
 */
@Directive({ selector: 'ng-template[bsRichEditorMedia]' })
export class BsRichEditorMedia {
  /** @internal */
  readonly template = inject<TemplateRef<MediaContext>>(TemplateRef);

  static ngTemplateContextGuard(_: BsRichEditorMedia, context: unknown): context is MediaContext {
    return true;
  }
}
