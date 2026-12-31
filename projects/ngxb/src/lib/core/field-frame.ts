import { computed, ElementRef, inject, InjectionToken, Signal } from '@angular/core';

/** What a `bs-form-field` says about the control in it. */
export interface ɵFieldFrame {
  /** The element with the form directive. */
  readonly control: Signal<HTMLElement | undefined>;
  readonly labelId: string;
  readonly isWrong: Signal<boolean>;
  /** The ids of its texts. */
  readonly description: Signal<string>;
}

/** A component that has the real control inside, and passes on to it what the frame says. */
export interface ɵFramedField {
  readonly inputId: Signal<string>;
  readonly showInvalid: Signal<boolean>;
  readonly ariaDescribedby: Signal<string | null>;
  focus?(): void;
}

export const ɵFIELD_FRAME = new InjectionToken<ɵFieldFrame>('FIELD_FRAME');

const framed = new WeakMap<HTMLElement, ɵFramedField>();

/** The component on this element, if it passes on what a frame says. */
export const ɵframedField = (host: HTMLElement): ɵFramedField | undefined => framed.get(host);

/**
 * The frame around this component, if the frame is for it. A field may have another one inside,
 * which is not. Call in an injection context.
 */
export function ɵinjectFrame(): Signal<ɵFieldFrame | null> {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const frame = inject(ɵFIELD_FRAME, { optional: true });
  return computed(() => (frame?.control() === host ? frame : null));
}

/** What the field has of its own, together with what its frame says. Call in an injection context. */
export function ɵjoinFrame(field: ɵFramedField): {
  isWrong: Signal<boolean>;
  description: Signal<string | null>;
} {
  const frame = ɵinjectFrame();
  framed.set(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, field);
  return {
    isWrong: computed(() => field.showInvalid() || !!frame()?.isWrong()),
    description: computed(
      () => [field.ariaDescribedby(), frame()?.description()].filter(Boolean).join(' ') || null,
    ),
  };
}

const FOCUSABLE = 'input, select, textarea, button, [tabindex]:not([tabindex="-1"])';

/** Focuses what people use in a control, wherever its form directive is. */
export function ɵfocusControl(host: HTMLElement): void {
  const field = framed.get(host);
  if (field?.focus) return field.focus();
  const inner = field && host.querySelector<HTMLElement>(`#${CSS.escape(field.inputId())}`);
  const own = host.matches(FOCUSABLE) ? host : host.querySelector<HTMLElement>(FOCUSABLE);
  (inner ?? own)?.focus();
}

/** Adds ids to the description of an element, or takes them away. Others stay. */
export function ɵdescribe(element: HTMLElement, add: string[], remove: string[] = []): void {
  const ids = (element.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
  const next = [...ids.filter((id) => !remove.includes(id) && !add.includes(id)), ...add];
  if (next.length) element.setAttribute('aria-describedby', next.join(' '));
  else element.removeAttribute('aria-describedby');
}
