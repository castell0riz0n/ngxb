import {
  afterNextRender,
  Component,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ɵBsInnerField, ɵisSafeLink } from '@whiteink/ngxb';
import type { BsRichEditorLabels } from './types';

let count = 0;

export interface Link {
  href: string;
  newTab: boolean;
}

/** What people leave out when they write an address. */
export function completeLink(text: string): string {
  const address = text.trim();
  if (/^[^\s@/:]+@[^\s@/]+\.[^\s@/]+$/.test(address)) return `mailto:${address}`;
  return /^(?:[\p{L}\p{N}-]+\.)+\p{L}{2,}(?:[/?#:]|$)/u.test(address)
    ? `https://${address}`
    : address;
}

/** Asks for the address of a link. It is in the form of the app, so it cannot be a form itself. */
@Component({
  selector: 'bs-link-form',
  imports: [ɵBsInnerField],
  template: `
    <label>
      {{ labels().address }}
      <input
        #address
        bsInnerField
        class="form-control form-control-sm"
        type="text"
        inputmode="url"
        dir="ltr"
        autocomplete="off"
        spellcheck="false"
        [class.is-invalid]="isWrong()"
        [value]="link()?.href ?? ''"
        [attr.aria-invalid]="isWrong() || null"
        [attr.aria-describedby]="isWrong() ? errorId : null"
        (input)="isWrong.set(false)"
        (keydown.enter)="apply($event)"
      />
    </label>
    @if (isWrong()) {
      <div class="invalid-feedback d-block" role="alert" [id]="errorId">
        {{ labels().wrongAddress }}
      </div>
    }
    <label class="check-line">
      <input
        #newTab
        bsInnerField
        class="check"
        type="checkbox"
        [checked]="link()?.newTab ?? false"
        (keydown.enter)="apply($event)"
      />
      {{ labels().newTab }}
    </label>
    <div class="buttons">
      <button type="button" class="btn-solid theme-primary btn-sm" (click)="apply($event)">
        {{ labels().apply }}
      </button>
      @if (link()) {
        <button type="button" class="btn-text theme-danger btn-sm" (click)="done.emit(null)">
          {{ labels().remove }}
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: 0.5rem;
      inline-size: min(18rem, 100vw - 4rem);
    }
    .check-line {
      display: flex;
      gap: 0.5rem;
      align-items: center;
    }
    .buttons {
      display: flex;
      gap: 0.5rem;
    }
  `,
})
export class LinkForm {
  /** The one that is there already. */
  readonly link = input.required<Link | null>();
  readonly labels = input.required<BsRichEditorLabels>();
  /** `null` takes the link away. */
  readonly done = output<Link | null>();

  protected readonly errorId = `bs-link-error-${++count}`;
  protected readonly isWrong = signal(false);
  private readonly address = viewChild.required<ElementRef<HTMLInputElement>>('address');
  private readonly newTab = viewChild.required<ElementRef<HTMLInputElement>>('newTab');

  constructor() {
    // The popover around it is shown in the same moment, and only then takes the focus.
    afterNextRender(() => setTimeout(() => this.address().nativeElement.select()));
  }

  protected apply(event: Event): void {
    // Enter would send the form around the editor.
    event.preventDefault();
    const { nativeElement: field } = this.address();
    const href = completeLink(field.value);
    if (!href || !ɵisSafeLink(href)) {
      this.isWrong.set(true);
      field.focus();
      return;
    }
    this.done.emit({ href, newTab: this.newTab().nativeElement.checked });
  }
}
