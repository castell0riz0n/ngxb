import { Component, computed, input } from '@angular/core';
import { ɵinjectPasswordLabels } from './password-input';

export interface BsPasswordRule {
  /** Such as `At least 8 characters`. */
  label: string;
  test: (password: string) => boolean;
}

/** The rules for a password, each with a mark once the password keeps it. */
@Component({
  selector: 'bs-password-rules',
  template: `
    <ul class="list-unstyled mb-0">
      @for (rule of results(); track $index) {
        <li [class.met]="rule.isMet">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            @if (rule.isMet) {
              <path d="m3 8.5 3.5 3.5L13 4.5" />
            } @else {
              <circle cx="8" cy="8" r="2" />
            }
          </svg>
          {{ rule.label }}
          <span class="visually-hidden">({{ rule.isMet ? labels.met : labels.missing }})</span>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      /* Holds the hidden text, which would stick out of an app's scrolling part. */
      position: relative;
    }
    li {
      display: flex;
      gap: 0.5rem;
      align-items: center;
      color: var(--bs-fg-2);
    }
    .met {
      color: var(--bs-success-fg-emphasis);
    }
    svg {
      flex: none;
    }
  `,
})
export class BsPasswordRules {
  readonly password = input.required<string | null | undefined>();
  readonly rules = input.required<readonly BsPasswordRule[]>();
  protected readonly labels = ɵinjectPasswordLabels();
  protected readonly results = computed(() =>
    this.rules().map(({ label, test }) => ({ label, isMet: test(this.password() ?? '') })),
  );
  /** Whether the password keeps all of them. */
  readonly isMet = computed(() => this.results().every(({ isMet }) => isMet));
}
