import type { BsLogLevel, BsLogSink } from './logger';

export interface BsServicesConfig {
  /** Before every key of `BsStorageService`. Default `'ngxb:'`. */
  storagePrefix?: string;
  /** What `BsTitleMetaService` makes of a title, such as `'{title} | MyApp'`. */
  titleTemplate?: string;
  /** The least that is logged. Default `'debug'` while you develop, and `'warn'` in production. */
  logLevel?: BsLogLevel | 'off';
  /** Where logs go. Default is the console. */
  logSinks?: readonly BsLogSink[];
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    services?: BsServicesConfig;
  }
}
