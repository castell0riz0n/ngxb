import {
  afterNextRender,
  AfterContentChecked,
  computed,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  isDevMode,
  signal,
  untracked,
} from '@angular/core';
import { AbstractControl, ControlContainer } from '@angular/forms';
import type { FieldTree } from '@angular/forms/signals';
import { ɵfocusControl } from '@whiteink/ngxb';
import type { BsErrorSummary } from './error-summary';
import { injectErrorText, watchControls } from './errors';
import type { BsFormField } from './form-field';

/** An error for the summary. */
export interface ɵFormEntry {
  /** The label of its field, if it is known. */
  label?: string;
  text: string;
  /** Goes to where it can be corrected, if it stands anywhere. */
  focus?: () => void;
}

/**
 * Shows what is wrong when people try to send the form, and brings them there: to the
 * `bs-error-summary` in it, or without one to the first wrong field. Reactive and template-driven
 * forms are found by themselves. One of Signal Forms, or a part of it, goes in.
 */
@Directive({ selector: 'form[bsForm]', exportAs: 'bsForm', host: { novalidate: '' } })
export class BsForm implements AfterContentChecked {
  /** Of Signal Forms: the form, or the part of it that is on the page. */
  readonly tree = input<FieldTree<unknown> | ''>('', { alias: 'bsForm' });

  private readonly element = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly container = inject(ControlContainer, { optional: true, self: true });
  private readonly group = watchControls();
  private readonly textOf = injectErrorText();
  private readonly fields = signal<readonly BsFormField[]>([]);
  private readonly isSending = signal(false);
  /** @internal */
  readonly summary = signal<BsErrorSummary | null>(null);

  /**
   * What is wrong now where people have been, in the order of the page. What belongs to no field
   * comes after it.
   * @internal
   */
  readonly entries = computed<readonly ɵFormEntry[]>(() => {
    const fields = this.fields().filter((field) => field.isWrong());
    fields.sort((a, b) =>
      a.host.compareDocumentPosition(b.host) & Node.DOCUMENT_POSITION_PRECEDING ? 1 : -1,
    );
    return [
      ...fields.map((field) => ({
        label: field.label(),
        text: field.error(),
        focus: () => field.focus(),
      })),
      ...this.others(),
    ];
  });

  constructor() {
    // Before anyone else hears of it. An app that has sent the form may empty it at once, and what
    // is empty again must not be marked.
    this.element.addEventListener(
      'submit',
      (event) => {
        if (event.target !== this.element) return;
        if (this.element.getAttribute('method') !== 'dialog') event.preventDefault();
        if (!this.showErrors()) this.isSending.set(true);
      },
      true,
    );
    // A server may still refuse something.
    effect(() => {
      const tree = this.tree();
      if (!this.isSending() || (tree && tree().submitting())) return;
      untracked(() => {
        this.isSending.set(false);
        this.jump();
      });
    });
  }

  ngAfterContentChecked(): void {
    this.group.look([this.container?.control]);
  }

  /**
   * Shows all errors and goes to them, as a try to send the form does. Returns whether there are any.
   * For errors that come later, such as from a server.
   */
  showErrors(): boolean {
    const tree = untracked(this.tree);
    if (tree) tree().markAsTouched();
    else this.container?.control?.markAllAsTouched();
    this.jump();
    return untracked(() => (tree ? tree().invalid() : !!this.container?.control?.invalid));
  }

  /** @internal */
  add(field: BsFormField): () => void {
    this.fields.update((fields) => [...fields, field]);
    return () => this.fields.update((fields) => fields.filter((one) => one !== field));
  }

  /** Waits, so that a screen reader finds the message at the field. */
  private jump(): void {
    const { injector } = this;
    for (const field of untracked(this.fields)) field.release();
    afterNextRender(
      () => {
        const entries = this.entries();
        if (!entries.length) return;
        const summary = this.summary();
        if (summary) {
          summary.open();
          afterNextRender(() => summary.focus(), { injector });
          return;
        }
        const first = entries.find(({ focus }) => focus);
        if (first) first.focus!();
        else if (isDevMode()) {
          console.warn(
            'form[bsForm]: something is wrong that stands in no bs-form-field, so nobody can see it.',
            entries.map(({ text }) => text),
          );
        }
      },
      { injector },
    );
  }

  /** Errors of controls that have no field, and of groups of them. */
  private others(): ɵFormEntry[] {
    const tree = this.tree();
    const fields = this.fields();
    if (!tree) {
      return [...wrongControls(this.group.controls()[0])]
        .filter((control) => !fields.some((field) => field.has(control)))
        .map(({ errors }) => ({ text: this.textOf(errors!) }));
    }
    return tree()
      .errorSummary()
      .map((error) => ({ error, state: error.fieldTree() }))
      .filter(({ state }) => state.touched())
      .filter(({ state }) => !fields.some((field) => field.hasState(state)))
      .map(({ error, state }) => ({ error, at: state.formFieldBindings().map((b) => b.element) }))
      .filter(({ at }) => !fields.some((field) => at.some((element) => field.hasElement(element))))
      .map(({ error, at }) => ({
        text: this.textOf({ [error.kind]: error }),
        focus: at.length ? () => ɵfocusControl(at[0]) : undefined,
      }));
  }
}

function* wrongControls(control?: AbstractControl): Generator<AbstractControl> {
  if (!control) return;
  if (control.errors && control.touched) yield control;
  const { controls = {} } = control as { controls?: object };
  for (const one of Object.values(controls)) yield* wrongControls(one);
}
