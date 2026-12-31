import {
  AfterContentChecked,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { ɵdescribe, ɵFIELD_FRAME, ɵFieldFrame, ɵfocusControl, ɵframedField } from '@whiteink/ngxb';
import { ErrorTexts, injectErrorText, watchControl } from './errors';
import { BsForm } from './form';

let count = 0;

/**
 * A label, a help text and the message of an error around one control, which has a form directive.
 * The message is there while the control is wrong, once people have left it or tried to send.
 */
@Component({
  selector: 'bs-form-field',
  exportAs: 'bsFormField',
  template: `
    @if (!isCheck()) {
      <label class="form-label" [id]="labelId" [attr.for]="labelled()" (click)="onLabel()">{{
        label()
      }}</label>
    }
    <ng-content />
    @if (isCheck()) {
      <label [id]="labelId" [attr.for]="labelled()">{{ label() }}</label>
    }
    @if (error(); as error) {
      <div class="invalid-feedback d-block" [id]="id + '-error'">
        <bdi>{{ error }}</bdi>
      </div>
    }
    @if (help()) {
      <div class="form-text" [id]="id + '-help'">
        <bdi>{{ help() }}</bdi>
      </div>
    }
  `,
  host: { class: 'form-field' },
  providers: [{ provide: ɵFIELD_FRAME, useExisting: forwardRef(() => BsFormField) }],
})
export class BsFormField implements AfterContentChecked, ɵFieldFrame {
  readonly label = input.required<string>();
  /** Stands below the control, always. */
  readonly help = input('');
  /** Texts for errors of this control, by their kind, such as `{ required: 'Choose a city.' }`. */
  readonly messages = input<ErrorTexts>({});

  protected readonly id = `bs-form-field-${count++}`;
  /** @internal */
  readonly labelId = `${this.id}-label`;
  private readonly ngControl = contentChild(NgControl);
  private readonly element = contentChild<unknown, ElementRef<HTMLElement>>(NgControl, {
    read: ElementRef,
  });
  private readonly watched = watchControl();
  private readonly textOf = injectErrorText();

  /** @internal */
  readonly control = computed(() => this.element()?.nativeElement);
  private readonly errors = computed(() => {
    const control = this.watched.control();
    return control?.touched && control.invalid ? control.errors : null;
  });
  /** @internal */
  readonly isWrong = computed(() => !!this.errors());
  /** The message, or nothing while there is none to show. */
  readonly error = computed(() => {
    const errors = this.errors();
    return errors ? this.textOf(errors, this.messages()) : '';
  });
  /** @internal */
  readonly description = computed(() =>
    [this.error() && `${this.id}-error`, this.help() && `${this.id}-help`]
      .filter(Boolean)
      .join(' '),
  );
  /** Bootstrap has the label of these beside them. */
  protected readonly isCheck = computed(() => !!this.control()?.matches('[type=checkbox]'));
  /** What the label is for. Not all controls can have one. */
  protected readonly labelled = computed(() => {
    const control = this.control();
    if (!control) return null;
    const inner = ɵframedField(control)?.inputId();
    if (inner) return inner;
    return control.matches('input, select, textarea') ? control.id || `${this.id}-control` : null;
  });

  constructor() {
    const remove = inject(BsForm, { optional: true })?.add(this);
    if (remove) inject(DestroyRef).onDestroy(remove);
    let written: string[] = [];
    effect(() => {
      const control = this.control();
      if (!control || ɵframedField(control)) return;
      const labelled = this.labelled();
      if (labelled) control.id = labelled;
      else if (!control.hasAttribute('aria-labelledby')) {
        control.setAttribute('aria-labelledby', this.labelId);
      }
      const ids = this.description().split(' ').filter(Boolean);
      ɵdescribe(control, ids, written);
      written = ids;
      const isWrong = this.isWrong();
      if (isWrong) control.setAttribute('aria-invalid', 'true');
      else control.removeAttribute('aria-invalid');
      // The slots of a code are drawn beside the input.
      for (const one of [control, control.closest('.otp')]) {
        one?.classList.toggle('is-invalid', isWrong);
      }
    });
  }

  ngAfterContentChecked(): void {
    this.watched.look(this.ngControl()?.control);
  }

  /** Focuses the control. */
  focus(): void {
    const control = this.control();
    if (control) ɵfocusControl(control);
  }

  /** @internal */
  has(control: unknown): boolean {
    return !!control && this.watched.control() === control;
  }

  /** Browsers do it only for fields of their own. */
  protected onLabel(): void {
    if (!this.labelled()) this.focus();
  }
}
