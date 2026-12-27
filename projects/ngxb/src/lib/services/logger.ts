import { isDevMode, Service, signal, untracked } from '@angular/core';
import { ɵinjectBsConfig } from '@whiteink/ngxb';
import './config';

export type BsLogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface BsLogEntry {
  level: BsLogLevel;
  /** From `scope`, such as `Grid` or `Grid/Filter`. Empty for the logger itself. */
  scope: string;
  message: string;
  /** What was given after the message. */
  data: readonly unknown[];
  time: Date;
}

/** Gets every entry that is logged, to write it or to send it somewhere. */
export type BsLogSink = (entry: BsLogEntry) => void;

export interface BsLogger {
  debug(message: string, ...data: unknown[]): void;
  info(message: string, ...data: unknown[]): void;
  warn(message: string, ...data: unknown[]): void;
  error(message: string, ...data: unknown[]): void;
  /** A logger for one part of the app, whose name stands before its messages. */
  scope(name: string): BsLogger;
}

const LEVELS = ['debug', 'info', 'warn', 'error', 'off'] as const;

/** Writes to the console. For your own list of sinks. */
export const bsConsoleSink: BsLogSink = ({ level, scope, message, data }) =>
  console[level](scope ? `[${scope}] ${message}` : message, ...data);

/** Logs from a level on, to the console and wherever else it should go. */
@Service()
export class BsLoggerService implements BsLogger {
  private readonly config = ɵinjectBsConfig().services;
  private sinks: readonly BsLogSink[] = this.config?.logSinks ?? [bsConsoleSink];
  /** The least that is logged. */
  readonly level = signal<BsLogLevel | 'off'>(
    this.config?.logLevel ?? (isDevMode() ? 'debug' : 'warn'),
  );

  debug(message: string, ...data: unknown[]): void {
    this.log('debug', '', message, data);
  }

  info(message: string, ...data: unknown[]): void {
    this.log('info', '', message, data);
  }

  warn(message: string, ...data: unknown[]): void {
    this.log('warn', '', message, data);
  }

  error(message: string, ...data: unknown[]): void {
    this.log('error', '', message, data);
  }

  scope(name: string): BsLogger {
    const write =
      (level: BsLogLevel) =>
      (message: string, ...data: unknown[]) =>
        this.log(level, name, message, data);
    return {
      debug: write('debug'),
      info: write('info'),
      warn: write('warn'),
      error: write('error'),
      scope: (part) => this.scope(`${name}/${part}`),
    };
  }

  /** Gives back the function that takes it away again. */
  addSink(sink: BsLogSink): () => void {
    this.sinks = [...this.sinks, sink];
    return () => (this.sinks = this.sinks.filter((it) => it !== sink));
  }

  private log(level: BsLogLevel, scope: string, message: string, data: readonly unknown[]): void {
    if (LEVELS.indexOf(level) < LEVELS.indexOf(untracked(this.level))) return;
    const entry = { level, scope, message, data, time: new Date() };
    for (const sink of this.sinks) {
      try {
        sink(entry);
      } catch (error) {
        // What only wanted to log must not fail because of it.
        console.error('A log sink failed.', error);
      }
    }
  }
}
