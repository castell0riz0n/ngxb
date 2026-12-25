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

export type BsDirection = 'ltr' | 'rtl';

/** App-wide settings. Each entry point adds its own section with `declare module`. */
export interface BsConfig {
  /** Written to `<html dir>` once at startup. Only read at the app root. */
  direction?: BsDirection;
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
      useFactory: () => merge(inject(BS_CONFIG, { optional: true, skipSelf: true }) ?? {}, config),
    },
  ];
}

/** The nearest settings. Call in an injection context. */
export function ɵinjectBsConfig(): BsConfig {
  return inject(BS_CONFIG, { optional: true }) ?? {};
}

function merge(parent: BsConfig, child: BsConfig): BsConfig {
  const merged: Record<string, unknown> = { ...parent };
  for (const [key, value] of Object.entries(child)) {
    merged[key] =
      value && typeof value === 'object' ? { ...(merged[key] as object), ...value } : value;
  }
  return merged;
}
