import { Directive, inject, TemplateRef } from '@angular/core';
import type { BsMarkdownEditor } from './editor';

/** What stands at the end of the toolbar. It gets the editor: `let-editor`. */
@Directive({ selector: 'ng-template[bsMarkdownTools]' })
export class BsMarkdownTools {
  /** @internal */
  readonly template = inject<TemplateRef<{ $implicit: BsMarkdownEditor<any> }>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsMarkdownTools,
    context: unknown,
  ): context is { $implicit: BsMarkdownEditor<any> } {
    return true;
  }
}
