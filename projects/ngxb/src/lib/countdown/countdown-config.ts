import type { BsAppearance } from '@whiteink/ngxb';
import type { BsCountdownOptions } from './countdown-timer';

/** `cards` has a box for each unit, `bar` and `ring` show how much is left. */
export type BsCountdownLayout = 'inline' | 'cards' | 'bar' | 'ring';
export type BsCountdownNumerals = 'latn' | 'arab' | 'arabext';

export interface BsCountdownLabels {
  /** What screen readers hear at a threshold. Gets a time such as `1 minute`. */
  left: (time: string) => string;
  finished: string;
}

export interface BsCountdownConfig extends Pick<
  BsCountdownOptions,
  'interval' | 'parse' | 'storage' | 'timezone'
> {
  /** Default `'inline'`. */
  layout?: BsCountdownLayout;
  /** Default `'auto'`. */
  format?: string;
  /** Such as `'de-DE'`. Default is the `locale` of the app. */
  locale?: string;
  numerals?: BsCountdownNumerals;
  itemClass?: string;
  labelClass?: string;
  /** Default `'default'`. */
  appearance?: BsAppearance;
  labels?: Partial<BsCountdownLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    countdown?: BsCountdownConfig;
  }
}

/** What the settings say about the counting itself. */
export const timerDefaults = ({ interval, parse, storage, timezone }: BsCountdownConfig = {}) => ({
  interval,
  parse,
  storage,
  timezone,
});
