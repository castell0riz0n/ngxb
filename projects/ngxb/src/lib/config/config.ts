import {
  ApplicationRef,
  DOCUMENT,
  EnvironmentInjector,
  EnvironmentProviders,
  inject,
  InjectionToken,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  Provider,
} from '@angular/core';
import type { BsAppearance } from '../core/appearance';
import type { BsMobileSheetConfig } from '../core/sheet';

export type BsDirection = 'ltr' | 'rtl';

/** App-wide settings. Each entry point adds its own section with `declare module`. */
export interface BsConfig {
  /** Written to `<html dir>` once at startup. Only read at the app root. */
  direction?: BsDirection;
  /**
   * How numbers and dates are written, unless a section says something else: such as `'de-DE'`, or
   * `'fa-u-nu-latn'` for Persian with the digits 0 to 9. Default is Angular's `LOCALE_ID`.
   */
  locale?: string;
  mobileSheet?: BsMobileSheetConfig;
  /** For all that has one, unless its own section says something else. Default `'default'`. */
  appearance?: BsAppearance;
}

const BS_CONFIG = new InjectionToken<BsConfig>('BS_CONFIG');

/** Settings for the whole app, or for one route. Sections merge over those of the parent. */
export function provideBsConfig(config: BsConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideBsScopedConfig(config),
    provideEnvironmentInitializer(() => {
      const isAppRoot = inject(EnvironmentInjector) === inject(ApplicationRef).injector;
      if (config.direction && isAppRoot) {
        inject(DOCUMENT).documentElement.dir = config.direction;
      }
    }),
  ]);
}

/** Settings for one part of the page, for use in a component's `providers`. */
export function provideBsScopedConfig(config: Omit<BsConfig, 'direction'>): Provider[] {
  return [
    {
      provide: BS_CONFIG,
      useFactory: () =>
        ɵmergeBsConfig(inject(BS_CONFIG, { optional: true, skipSelf: true }) ?? {}, config),
    },
  ];
}

/** The nearest settings. Call in an injection context. */
export function ɵinjectBsConfig(): BsConfig {
  return inject(BS_CONFIG, { optional: true }) ?? {};
}

/** Merges groups of settings key by key. Anything else, such as a calendar, is replaced whole. */
export function ɵmergeBsConfig(parent: object, child: object): BsConfig {
  const merged = { ...parent } as Record<string, unknown>;
  for (const [key, value] of Object.entries(child)) {
    const old = merged[key];
    merged[key] = isGroup(value) ? ɵmergeBsConfig(isGroup(old) ? old : {}, value) : value;
  }
  return merged;
}

function isGroup(value: unknown): value is object {
  return value != null && Object.getPrototypeOf(value) === Object.prototype;
}
