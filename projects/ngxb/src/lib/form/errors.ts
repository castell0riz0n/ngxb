import { computed, DestroyRef, inject, Signal, signal, untracked } from '@angular/core';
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

/**
 * Gives one text for the errors of a control. `required` names the text for that, which is not the
 * same for a field and for options. Call in an injection context.
 */
export function injectErrorText(): (
  errors: ValidationErrors,
  own?: ErrorTexts,
  required?: string,
) => string {
  const texts = injectLabels().errors;
  const locale = ɵinjectLocale();
  const digits = (value: unknown) =>
    typeof value === 'number'
      ? ɵnumberFormat(locale).format(value)
      : String(value ?? '').replace(/\d/g, (digit) => ɵnumberFormat(locale).format(+digit));

  return (errors, own, required = 'bsRequired') => {
    const kinds = Object.keys(errors);
    const kind = kinds.find((one) => UNREADABLE.test(one)) ?? kinds[0];
    const error = errors[kind];
    // Of Signal Forms, or of a validator of the app.
    const said = typeof error === 'string' ? error : error?.message;
    const name = nameOf(kind);
    const general = texts[name] ?? (name === 'required' ? texts[required] : texts['other']);
    const text = byName(own)[name] ?? (said || general);
    if (typeof text === 'string') return text;
    const { min, max, minLength, maxLength, requiredLength, count } = error ?? {};
    return text(digits(min ?? max ?? minLength ?? maxLength ?? requiredLength ?? count), error);
  };
}

/**
 * The controls that `look` has found, as a signal which also changes with all that happens in them.
 * Those of Signal Forms have no events, as what they tell are signals. Call in an injection context.
 */
export function watchControls(): {
  controls: Signal<readonly AbstractControl[]>;
  look: (controls: (AbstractControl | null | undefined)[]) => void;
} {
  const state = signal<{ controls: readonly AbstractControl[] }>({ controls: [] });
  let events: ({ unsubscribe(): void } | undefined)[] = [];
  const stop = () => events.forEach((one) => one?.unsubscribe());
  inject(DestroyRef).onDestroy(stop);
  return {
    controls: computed(() => state().controls, { equal: () => false }),
    look: (found) => {
      // Radio buttons share one.
      const controls = [...new Set(found.filter((one) => !!one))];
      const { controls: old } = untracked(state);
      if (controls.length === old.length && controls.every((one, i) => one === old[i])) return;
      stop();
      state.set({ controls });
      events = controls.map(({ events }) => events?.subscribe(() => state.set({ controls })));
    },
  };
}
