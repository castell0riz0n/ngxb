import { Direction, Directionality } from '@angular/cdk/bidi';
import { afterNextRender, ElementRef, inject, Injectable, Provider } from '@angular/core';

/**
 * The direction of one element, for the Angular Aria directive on it. The CDK's own service reads
 * the direction of the page once, at the start.
 */
@Injectable()
class ElementDirectionality extends Directionality {
  constructor() {
    super();
    const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);
    // Read when a key is pressed, before Angular Aria sees the key.
    afterNextRender(() =>
      nativeElement.addEventListener(
        'keydown',
        () => this.valueSignal.set(getComputedStyle(nativeElement).direction as Direction),
        true,
      ),
    );
  }
}

export const ɵELEMENT_DIRECTIONALITY: Provider = {
  provide: Directionality,
  useClass: ElementDirectionality,
};
