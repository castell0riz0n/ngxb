import {
  DestroyRef,
  Directive,
  ElementRef,
  HostAttributeToken,
  inject,
  output,
  signal,
} from '@angular/core';
import { ɵbuttonType, ɵtransitionsEnd } from '@whiteink/ngxb';

/** A message in the page that may be dismissed. */
@Directive({
  selector: '[bsAlert]',
  exportAs: 'bsAlert',
  host: {
    class: 'alert',
    '[attr.role]': 'role',
    '[class.hiding]': 'state() !== "open"',
    '[style.display]': 'state() === "closed" ? "none" : null',
  },
})
export class BsAlert {
  /** Fully gone. Remove it from your template here, and move focus if it was inside. */
  readonly closed = output();

  protected readonly role = inject(new HostAttributeToken('role'), { optional: true }) ?? 'alert';
  protected readonly state = signal<'open' | 'hiding' | 'closed'>('open');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);

  async dismiss(): Promise<void> {
    if (this.state() !== 'open') return;
    this.state.set('hiding');
    // Now, so that there is a transition to wait for.
    this.element.classList.add('hiding');
    await ɵtransitionsEnd(this.element);
    if (this.destroyRef.destroyed) return;
    this.state.set('closed');
    this.closed.emit();
  }
}

/** Dismisses the alert around it. */
@Directive({
  selector: '[bsAlertDismiss]',
  host: { '[attr.type]': 'type', '(click)': 'alert.dismiss()' },
})
export class BsAlertDismiss {
  protected readonly alert = inject(BsAlert);
  protected readonly type = ɵbuttonType();
}
