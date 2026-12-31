import {
  AfterContentChecked,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { AbstractControl, ControlContainer, NgControl, ValidationErrors } from '@angular/forms';
import type { FieldTree } from '@angular/forms/signals';
import { ɵdescribe, ɵFIELD_FRAME, ɵFieldFrame, ɵfocusControl, ɵframedField } from '@whiteink/ngxb';
import { ErrorTexts, injectErrorText, watchControls } from './errors';
import { BsForm } from './form';

let count = 0;
const OPTION = '[type=radio], [type=checkbox]';

/**
 * A label, a help text and the message of an error around one control, which has a form directive,
 * or around a group of radio buttons or check boxes. The message is there while something is wrong,
 * once people have left it or tried to send.
 */
@Component({
  selector: 'bs-form-field',
  exportAs: 'bsFormField',
  template: `
    @if (isGroup()) {
      <div class="form-label" [id]="labelId">
        <bdi>{{ label() }}</bdi>
      </div>
    } @else if (!isCheck()) {
      <label class="form-label" [id]="labelId" [attr.for]="labelled()" (click)="onLabel()"
        ><bdi>{{ label() }}</bdi></label
      >
    }
    <ng-content />
    @if (isCheck()) {
      <label [id]="labelId" [attr.for]="labelled()"
        ><bdi>{{ label() }}</bdi></label
      >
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
  host: {
    class: 'form-field',
    '[attr.role]': 'role()',
    '[attr.aria-labelledby]': 'role() && labelId',
    '[attr.aria-describedby]': '(role() && description()) || null',
    '[attr.aria-invalid]': '(role() === "radiogroup" && isWrong()) || null',
    '(focusin)': 'onFocus($event)',
    '(focusout)': 'onBlur($event)',
    '(mousedown)': 'onPress($event)',
  },
  providers: [{ provide: ɵFIELD_FRAME, useExisting: forwardRef(() => BsFormField) }],
})
export class BsFormField implements AfterContentChecked, ɵFieldFrame {
  readonly label = input.required<string>();
  /** Stands below the control, always. */
  readonly help = input('');
  /** Texts for errors of this control, by their kind, such as `{ required: 'Choose a city.' }`. */
  readonly messages = input<ErrorTexts>({});
  /**
   * Of Signal Forms: the part of the form that check boxes stand for together, if it can be wrong as
   * a whole. In other forms, `formGroupName` or `ngModelGroup` on this element says it.
   */
  readonly group = input<FieldTree<unknown>>();

  protected readonly id = `bs-form-field-${count++}`;
  /** @internal */
  readonly labelId = `${this.id}-label`;
  /** @internal */
  readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly container = inject(ControlContainer, { optional: true, self: true });
  private readonly ngControls = contentChildren(NgControl, { descendants: true });
  private readonly refs = contentChildren<unknown, ElementRef<HTMLElement>>(NgControl, {
    descendants: true,
    read: ElementRef,
  });
  /** What the field is for: the options of a group, or else the first control. */
  private readonly elements = computed(() => {
    const elements = this.refs().map(({ nativeElement }) => nativeElement);
    const options = elements.filter((one) => one.matches(OPTION));
    return options.length > 1 || options[0]?.matches('[type=radio]')
      ? options
      : elements.slice(0, 1);
  });
  private readonly watched = watchControls();
  private readonly textOf = injectErrorText();

  protected readonly isGroup = computed(
    () =>
      !!this.container ||
      !!this.group() ||
      this.elements().length > 1 ||
      !!this.elements()[0]?.matches('[type=radio]'),
  );
  protected readonly role = computed(() => {
    if (!this.isGroup()) return null;
    return this.elements()[0]?.matches('[type=radio]') ? 'radiogroup' : 'group';
  });
  /** @internal */
  readonly control = computed(() => (this.isGroup() ? undefined : this.elements()[0]));
  /** People are on their way through a group, in which nothing was wrong when they came. */
  private readonly isInside = signal(false);
  private readonly errors = computed((): ValidationErrors | null => {
    if (this.isInside()) return null;
    const state = this.group()?.();
    if (state?.touched() && state.errors().length) {
      return Object.fromEntries(state.errors().map((error) => [error.kind, error]));
    }
    const wrong = this.watched.controls().find((one) => one.touched && one.invalid && one.errors);
    return wrong?.errors ?? null;
  });
  /** @internal */
  readonly isWrong = computed(() => !!this.errors());
  private readonly required = computed(() => {
    if (this.role()) return this.role() === 'group' ? 'bsRequiredSome' : 'bsRequiredOne';
    return this.isCheck() ? 'bsRequiredBox' : 'bsRequired';
  });
  /** The message, or nothing while there is none to show. */
  readonly error = computed(() => {
    const errors = this.errors();
    return errors ? this.textOf(errors, this.messages(), this.required()) : '';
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
      if (!this.isGroup()) return;
      const isWrong = this.isWrong();
      this.elements();
      for (const option of this.options()) {
        option.classList.toggle('is-invalid', isWrong);
        // Without one, the arrow keys do not go from one to the next.
        if (option.type === 'radio') option.name ||= this.id;
        // A group cannot say it, other than one of radio buttons.
        else if (isWrong) option.setAttribute('aria-invalid', 'true');
        else option.removeAttribute('aria-invalid');
      }
    });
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
    const elements = this.elements();
    const controls = this.ngControls().filter((_, i) =>
      elements.includes(this.refs()[i].nativeElement),
    );
    this.watched.look([this.container?.control, ...controls.map(({ control }) => control)]);
  }

  /** Focuses the control. In a group, it is the option that is chosen, or the first one. */
  focus(): void {
    if (this.isGroup()) {
      const options = this.options().filter(({ disabled }) => !disabled);
      const chosen = options.find(({ type, checked }) => type === 'radio' && checked);
      return (chosen ?? options[0])?.focus();
    }
    const control = this.control();
    if (control) ɵfocusControl(control);
  }

  /** @internal */
  has(control: unknown): boolean {
    return this.watched.controls().includes(control as AbstractControl);
  }

  /** @internal */
  hasState(state: unknown): boolean {
    return this.group()?.() === state;
  }

  /** @internal */
  hasElement(element: HTMLElement): boolean {
    return this.elements().includes(element);
  }

  /** Shows what is wrong even if people are still there. @internal */
  release(): void {
    this.isInside.set(false);
  }

  protected onFocus({ relatedTarget }: FocusEvent): void {
    if (this.isGroup() && !this.host.contains(relatedTarget as Node) && !this.isWrong()) {
      this.isInside.set(true);
    }
  }

  protected onBlur({ relatedTarget }: FocusEvent): void {
    if (!this.host.contains(relatedTarget as Node)) this.isInside.set(false);
  }

  /** A press on a label takes the focus away, and only its end brings it to the option. */
  protected onPress(event: MouseEvent): void {
    const pressed = (event.target as Element).closest('label, input, select, textarea, button, a');
    if (this.isInside() && pressed?.matches('label')) event.preventDefault();
  }

  private options(): HTMLInputElement[] {
    return [...this.host.querySelectorAll<HTMLInputElement>(OPTION)];
  }

  /** Browsers do it only for fields of their own. */
  protected onLabel(): void {
    if (!this.labelled()) this.focus();
  }
}
