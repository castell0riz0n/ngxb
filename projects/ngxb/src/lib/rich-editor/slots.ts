import { Directive, inject, TemplateRef } from '@angular/core';
import type { BsRichEditor } from './editor';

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
