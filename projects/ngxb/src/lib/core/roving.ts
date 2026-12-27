import { afterEveryRender, Directive, ElementRef, inject } from '@angular/core';

/**
 * A toolbar that is one stop of the Tab key, whatever stands in it. The arrow keys move inside it.
 * `BsToolbar` does more, and needs Angular Aria for that.
 */
@Directive({
  selector: '[bsTools]',
  exportAs: 'bsTools',
  host: {
    role: 'toolbar',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocus($event)',
  },
})
export class ɵBsTools {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private current: HTMLElement | undefined;

  constructor() {
    afterEveryRender({ write: () => this.setStops() });
  }

  focus(): void {
    this.setStops();
    this.current?.focus();
  }

  protected onFocus({ target }: Event): void {
    if (!this.controls().includes(target as HTMLElement)) return;
    this.current = target as HTMLElement;
    this.setStops();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const controls = this.controls();
    const index = controls.indexOf(event.target as HTMLElement);
    if (index < 0 || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    // They have their own use for the arrow keys.
    if ((event.target as HTMLElement).matches('input, select, textarea')) return;
    const isRtl = getComputedStyle(this.element).direction === 'rtl';
    const last = controls.length - 1;
    const next = {
      Home: 0,
      End: last,
      [isRtl ? 'ArrowLeft' : 'ArrowRight']: index === last ? 0 : index + 1,
      [isRtl ? 'ArrowRight' : 'ArrowLeft']: index ? index - 1 : last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    controls[next].focus();
  }

  private setStops(): void {
    const controls = this.controls();
    if (!this.current || !controls.includes(this.current)) this.current = controls[0];
    for (const control of controls) {
      const stop = control === this.current ? 0 : -1;
      if (control.getAttribute('tabindex') !== `${stop}`) control.tabIndex = stop;
    }
  }

  /** Not what stands in a menu or a popover of theirs. */
  private controls(): HTMLElement[] {
    return [...this.element.querySelectorAll<HTMLElement>('button, input, select, a[href]')].filter(
      (control) =>
        !control.matches(':disabled') &&
        control.parentElement!.closest('[popover], [role="toolbar"]') === this.element,
    );
  }
}
