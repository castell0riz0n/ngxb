import { computed, Directive, inject, input, numberAttribute } from '@angular/core';
import { ɵinjectLocale, ɵinjectBsConfig } from '@whiteink/ngxb';

export interface BsProgressConfig {
  /** Such as `'de-DE'`. Default is the `locale` of the app. */
  locale?: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    progress?: BsProgressConfig;
  }
}

const toNumber = (value: unknown): number | null =>
  value == null ? null : numberAttribute(value, 0);

/** What both kinds of progress tell screen readers. Give it an `aria-label` or `aria-labelledby`. */
@Directive({
  host: {
    role: 'progressbar',
    'aria-valuemin': '0',
    '[attr.aria-valuemax]': 'limit()',
    '[attr.aria-valuenow]': 'current()',
    '[attr.aria-valuetext]': 'text()',
  },
})
export abstract class BsProgressBase {
  /** How far it is. With `null`, nobody knows, and it moves. */
  readonly value = input<number | null, unknown>(null, { transform: toNumber });
  readonly locale = input<string>();

  private readonly config = ɵinjectBsConfig().progress;
  private readonly appLocale = ɵinjectLocale();
  private readonly percentFormat = computed(
    () =>
      new Intl.NumberFormat(this.locale() ?? this.config?.locale ?? this.appLocale, {
        style: 'percent',
      }),
  );

  protected abstract readonly limit: () => number;

  protected readonly current = computed(() => {
    const value = this.value();
    return value === null ? null : Math.min(Math.max(value, 0), this.limit());
  });
  /** From 0 to 1. */
  protected readonly part = computed(() => {
    const value = this.current();
    return value === null ? null : value && value / this.limit();
  });
  protected readonly text = computed(() => {
    const value = this.current();
    return value === null ? null : this.write(value);
  });

  protected write(_value: number): string {
    return this.percentFormat().format(this.part()!);
  }
}
