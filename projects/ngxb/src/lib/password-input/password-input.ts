import { Directive, ElementRef, inject, input, model } from '@angular/core';
import { ɵdefaultLabel, ɵinjectBsConfig } from '@whiteink/ngxb';

export interface BsPasswordInputLabels {
  show: string;
  hide: string;
  /** Read out for a rule that the password keeps. */
  met: string;
  /** Read out for one that it does not. */
  missing: string;
}

export interface BsPasswordInputConfig {
  labels?: Partial<BsPasswordInputLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    passwordInput?: BsPasswordInputConfig;
  }
}

/** Call in an injection context. */
export const ɵinjectPasswordLabels = (): BsPasswordInputLabels => ({
  show: 'Show password',
  hide: 'Hide password',
  met: 'met',
  missing: 'not met',
  ...ɵinjectBsConfig().passwordInput?.labels,
});

/** A field for a password that can be read while someone wants to. */
@Directive({
  selector: 'input[bsPasswordInput]',
  exportAs: 'bsPasswordInput',
  host: {
    '[attr.type]': 'visible() ? "text" : "password"',
    autocapitalize: 'none',
    spellcheck: 'false',
    '(document:submit)': 'onSubmit($event)',
  },
})
export class BsPasswordInput {
  readonly visible = model(false);
  /** @internal */
  readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  /** Browsers remember the text of ordinary fields, to suggest it again. */
  protected onSubmit({ target }: Event): void {
    if (target !== this.element.form) return;
    this.visible.set(false);
    this.element.type = 'password';
  }
}

/** Shows and hides a password. */
@Directive({
  selector: 'button[bsPasswordToggle]',
  host: {
    type: 'button',
    '[attr.aria-controls]': 'field().element.id || null',
    // The focus stays in the field, and with it the keyboard of a phone.
    '(mousedown)': '$event.preventDefault()',
    '(click)': 'field().visible.set(!field().visible())',
  },
})
export class BsPasswordToggle {
  readonly field = input.required<BsPasswordInput>({ alias: 'bsPasswordToggle' });
  private readonly labels = ɵinjectPasswordLabels();

  constructor() {
    ɵdefaultLabel(() => (this.field().visible() ? this.labels.hide : this.labels.show));
  }
}
