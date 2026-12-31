import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { injectLabels } from './errors';
import { BsForm } from './form';

/**
 * Lists what is wrong in the `form[bsForm]` around it, after a try to send it. Each entry leads to
 * its field. The list gets shorter while people correct, and is gone when all is right.
 */
@Component({
  selector: 'bs-error-summary',
  template: `
    @if (entries(); as entries) {
      <div class="alert theme-danger">
        <div>
          <div
            #heading
            class="alert-heading fw-semibold"
            role="heading"
            tabindex="-1"
            [attr.aria-level]="headingLevel()"
          >
            <bdi>{{ labels.summary(entries.length) }}</bdi>
          </div>
          <ul>
            @for (entry of entries; track $index) {
              <li>
                @if (entry.focus; as focus) {
                  <button type="button" class="alert-link" (click)="focus()">
                    @if (entry.label) {
                      <bdi>{{ entry.label }}</bdi>:
                    }
                    <bdi>{{ entry.text }}</bdi>
                  </button>
                } @else {
                  <bdi>{{ entry.text }}</bdi>
                }
              </li>
            }
          </ul>
        </div>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    ul {
      margin-block: 0.25rem 0;
      padding-inline-start: 1.25rem;
    }
    button {
      padding: 0;
      color: inherit;
      text-align: start;
      /* The bullet is at the first line then. */
      vertical-align: top;
      text-decoration: underline;
      background: none;
      border: 0;
    }
  `,
})
export class BsErrorSummary {
  /** Such as 3 below an `<h2>`. */
  readonly headingLevel = input(2, { transform: numberAttribute });

  protected readonly labels = injectLabels();
  private readonly form = inject(BsForm);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly isOpen = signal(false);
  protected readonly entries = computed(() => {
    const entries = this.isOpen() ? this.form.entries() : [];
    return entries.length ? entries : null;
  });

  constructor() {
    const { summary } = this.form;
    summary.set(this);
    inject(DestroyRef).onDestroy(() => summary.set(null));
    // What becomes wrong later waits for the next try to send.
    effect(() => {
      if (this.isOpen() && !this.entries()) this.isOpen.set(false);
    });
  }

  /** @internal */
  open(): void {
    this.isOpen.set(true);
  }

  /** @internal */
  focus(): void {
    this.heading()?.nativeElement.focus();
  }
}
