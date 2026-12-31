import { computed, DestroyRef, inject, Signal, signal } from '@angular/core';
import type { AbstractControl, ValidationErrors } from '@angular/forms';
import { ɵinjectBsConfig, ɵinjectLocale, ɵnumberFormat } from '@whiteink/ngxb';
import { BsErrorText, BsFormLabels, ɵFORM_LABELS } from './labels';

/** What people typed and nobody can read. The value is then empty, which is an error, too. */
const UNREADABLE = /^(?:bs\w+Invalid|parse)$/;
/** Reactive forms write these two in another way than Signal Forms. */
const NAMES: Record<string, string> = { minlength: 'minLength', maxlength: 'maxLength' };
const nameOf = (kind: string) => NAMES[kind] ?? kind;

export type ErrorTexts = Readonly<Record<string, BsErrorText>>;

/** An app may write them in either way, too. */
const byName = (texts: ErrorTexts = {}): ErrorTexts =>
  Object.fromEntries(Object.entries(texts).map(([kind, text]) => [nameOf(kind), text]));

export function injectLabels(): BsFormLabels {
  const own = ɵinjectBsConfig().form?.labels;
  return { ...ɵFORM_LABELS, ...own, errors: { ...ɵFORM_LABELS.errors, ...byName(own?.errors) } };
}

/** Gives one text for the errors of a control. Call in an injection context. */
export function injectErrorText(): (errors: ValidationErrors, own?: ErrorTexts) => string {
  const texts = injectLabels().errors;
  const locale = ɵinjectLocale();
  const digits = (value: unknown) =>
    typeof value === 'number'
      ? ɵnumberFormat(locale).format(value)
      : String(value ?? '').replace(/\d/g, (digit) => ɵnumberFormat(locale).format(+digit));

  return (errors, own) => {
    const kinds = Object.keys(errors);
    const kind = kinds.find((one) => UNREADABLE.test(one)) ?? kinds[0];
    const error = errors[kind];
    // Of Signal Forms, or of a validator of the app.
    const said = typeof error === 'string' ? error : error?.message;
    const text = byName(own)[nameOf(kind)] ?? (said || texts[nameOf(kind)]) ?? texts['other'];
    if (typeof text === 'string') return text;
    const { min, max, minLength, maxLength, requiredLength, count } = error ?? {};
    return text(digits(min ?? max ?? minLength ?? maxLength ?? requiredLength ?? count), error);
  };
}

/**
 * The control that `look` has found, as a signal which also changes with all that happens in it.
 * One of Signal Forms has no events, as what it tells are signals. Call in an injection context.
 */
export function watchControl(): {
  control: Signal<AbstractControl | null>;
  look: (control: AbstractControl | null | undefined) => void;
} {
  const state = signal<{ control: AbstractControl | null }>({ control: null });
  let events: { unsubscribe(): void } | undefined;
  inject(DestroyRef).onDestroy(() => events?.unsubscribe());
  return {
    control: computed(() => state().control, { equal: () => false }),
    look: (control = null) => {
      if (control === state().control) return;
      events?.unsubscribe();
      state.set({ control });
      events = control?.events?.subscribe(() => state.set({ control }));
    },
  };
}
