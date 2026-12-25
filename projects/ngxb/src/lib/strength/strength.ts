import {
  afterRenderEffect,
  computed,
  Directive,
  ElementRef,
  HostAttributeToken,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { ɵinjectBsConfig } from '@whiteink/ngxb';

const LEVELS = ['weak', 'fair', 'good', 'strong'] as const;
export type BsStrengthLevel = (typeof LEVELS)[number];

export interface BsStrengthLabels extends Record<BsStrengthLevel, string> {
  /** What the meter measures, for screen readers. */
  name: string;
}

export interface BsStrengthConfig {
  labels?: Partial<BsStrengthLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    strength?: BsStrengthConfig;
  }
}

const DEFAULT_LABELS: BsStrengthLabels = {
  name: 'Password strength',
  weak: 'Weak',
  fair: 'Fair',
  good: 'Good',
  strong: 'Strong',
};

/** Counts lengths and kinds of characters, as Bootstrap does. It does not know common passwords. */
function rate(password: string, minLength: number): BsStrengthLevel {
  const { length } = password;
  const special = password.match(/[ \p{P}\p{S}]/gu)?.length ?? 0;
  const score = [
    length >= minLength,
    length >= minLength + 4,
    length >= 16,
    // Most scripts have no upper and lower case.
    /[\p{Ll}\p{Lo}]/u.test(password),
    /\p{Lu}/u.test(password),
    /\p{Nd}/u.test(password),
    special >= 1,
    special >= 2,
  ].filter(Boolean).length;
  return score <= 2 ? 'weak' : score <= 4 ? 'fair' : score <= 6 ? 'good' : 'strong';
}

/** Shows how strong a password is. Goes on an element with the class `strength` or `strength-bar`. */
@Directive({
  selector: '[bsStrength]',
  exportAs: 'bsStrength',
  host: {
    role: 'meter',
    '[attr.aria-label]': 'label',
    'aria-valuemin': '0',
    'aria-valuemax': '4',
    '[attr.aria-valuenow]': 'rank()',
    '[attr.aria-valuetext]': 'message() || null',
    // Bootstrap's CSS takes the color from it.
    '[attr.data-bs-strength]': 'level()',
  },
})
export class BsStrength {
  /** The password. */
  readonly bsStrength = input.required<string | null | undefined>();
  /** From how many characters on a password counts as long enough. */
  readonly minLength = input(8, { transform: numberAttribute });
  /** Rates a password in another way, such as with a list of common ones. */
  readonly scorer = input<(password: string) => BsStrengthLevel>();

  /** `null` for no password. */
  readonly level = computed<BsStrengthLevel | null>(() => {
    const password = this.bsStrength();
    if (!password) return null;
    return this.scorer()?.(password) ?? rate(password, this.minLength());
  });
  /** The level in words, or an empty text. */
  readonly message = computed(() => {
    const level = this.level();
    return level ? this.labels[level] : '';
  });

  protected readonly rank = computed(() => {
    const level = this.level();
    return level ? LEVELS.indexOf(level) + 1 : 0;
  });
  private readonly labels: BsStrengthLabels = {
    ...DEFAULT_LABELS,
    ...ɵinjectBsConfig().strength?.labels,
  };
  protected readonly label =
    inject(new HostAttributeToken('aria-label'), { optional: true }) ?? this.labels.name;

  constructor() {
    const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);
    afterRenderEffect(() => {
      const rank = this.rank();
      nativeElement
        .querySelectorAll('.strength-segment')
        .forEach((segment, index) => segment.classList.toggle('active', index < rank));
    });
  }
}
