import { computed, inject, Service, signal } from '@angular/core';
import type { BsAppearance } from '@whiteink/ngxb';
import type { BsGridDensity, BsGridViewState } from '@whiteink/ngxb/table';
import { DemoSettings } from '../core/settings';
import { Call, CALLS, CARGO, Cargo, SHIPS, Ship } from './data';

/** The data of the harbour, and how it looks. It forgets everything with the page. */
@Service()
export class Harbour {
  private readonly settings = inject(DemoSettings);
  readonly ships = signal(SHIPS);
  readonly cargo = signal(CARGO);
  readonly calls = signal(CALLS);
  /** Those that are still at sea, in the order in which the pilot fetches them. */
  readonly queue = signal<readonly Call[]>(CALLS.slice(3));
  /** The call that is open beside the plan. */
  readonly call = signal('vesna');
  readonly appearance = signal<BsAppearance>('default');
  /** How someone has set up the manifest. It is still there after a look at another page. */
  readonly view = signal<Partial<BsGridViewState> | undefined>(undefined);
  readonly density = signal<BsGridDensity>('comfortable');

  /** What an app needs to look as this one does now. */
  readonly code = computed(() => {
    const { preset, focus } = this.settings.look();
    const attributes = [
      preset !== 'none' && `data-ngxb-theme="${preset}"`,
      focus !== 'ring' && `data-ngxb-focus="${focus}"`,
      this.settings.theme() !== 'auto' && `data-bs-theme="${this.settings.theme()}"`,
      this.settings.dir() === 'rtl' && 'dir="rtl"',
    ].filter(Boolean);
    const styles = [
      preset !== 'none' && `@whiteink/ngxb/themes/theme-${preset}.css`,
      focus !== 'ring' && `@whiteink/ngxb/themes/focus-${focus}.css`,
    ].filter(Boolean);
    return [
      `<!-- index.html -->\n<html${attributes.map((one) => ` ${one}`).join('')}>`,
      styles.length && `/* styles.css */\n${styles.map((one) => `@import '${one}';`).join('\n')}`,
      this.appearance() !== 'default' &&
        `// app.config.ts\nprovideBsConfig({ appearance: '${this.appearance()}' })`,
    ]
      .filter(Boolean)
      .join('\n\n');
  });

  setDensity(density: BsGridDensity): void {
    this.density.set(density);
    this.view.update((view) => view && { ...view, density });
  }

  change(id: string, change: Partial<Ship>): void {
    this.ships.update((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one)));
  }

  changeCall(id: string, change: Partial<Call>): void {
    this.calls.update((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one)));
  }

  /** Gives what brings it back. */
  cancelCall(id: string): () => void {
    const [calls, queue] = [this.calls(), this.queue()];
    const isOther = (call: Call) => call.id !== id;
    this.calls.set(calls.filter(isOther));
    this.queue.set(queue.filter(isOther));
    return () => {
      this.calls.set(calls);
      this.queue.set(queue);
    };
  }

  changeCargo(number: string, change: Partial<Cargo>): void {
    this.cargo.update((all) =>
      all.map((one) => (one.number === number ? { ...one, ...change } : one)),
    );
  }

  release(numbers: readonly unknown[]): void {
    this.cargo.update((all) =>
      all.map((one): Cargo =>
        numbers.includes(one.number) ? { ...one, state: 'Released', reason: undefined } : one,
      ),
    );
  }
}

/** There is no server here, so this only takes as long as one. */
export const server = (ms = 700) => new Promise<void>((resolve) => setTimeout(resolve, ms));
