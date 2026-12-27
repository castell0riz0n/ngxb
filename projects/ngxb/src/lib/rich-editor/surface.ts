import { Component, ElementRef, inject, ViewEncapsulation } from '@angular/core';

/** Where ProseMirror draws. It makes its elements itself, so the styles have to be for all. */
@Component({
  selector: 'bs-rich-editor-surface',
  template: '',
  styleUrls: ['../themes/content.css', './surface.css'],
  encapsulation: ViewEncapsulation.None,
  host: { class: 'prose' },
})
export class Surface {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
