import { NgComponentOutlet } from '@angular/common';
import {
  Component,
  computed,
  createEnvironmentInjector,
  DestroyRef,
  ElementRef,
  EnvironmentInjector,
  inject,
  input,
  signal,
  Type,
  viewChildren,
} from '@angular/core';
import { BsConfig, provideBsConfig } from '@whiteink/ngxb';
import type { Locale } from '../core/labels';
import { DemoSettings } from '../core/settings';
import { ApiTable, ApiTables } from './api-tables';
import { CodeBlock } from './code-block';

export interface Example {
  id: string;
  title: string;
  text: string;
  component: Type<unknown>;
  source: string;
}

/** What a component's page shows. */
export interface DemoPage {
  intro: string;
  examples: Example[];
  api: ApiTable[];
  /** Settings for the examples in the language chosen in the header. */
  config?: (locale: Locale) => BsConfig;
}

const TABS = [
  { id: 'examples', name: 'Examples' },
  { id: 'api', name: 'API' },
  { id: 'source', name: 'Source' },
] as const;

/** The page of one component: live examples, its API, and the source of the examples. */
@Component({
  selector: 'app-component-page',
  imports: [ApiTables, CodeBlock, NgComponentOutlet],
  templateUrl: './component-page.html',
  styleUrl: './component-page.scss',
})
export class ComponentPage {
  readonly heading = input.required<string>();
  readonly page = input.required<DemoPage>();

  private readonly settings = inject(DemoSettings);
  private readonly environment = inject(EnvironmentInjector);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly tabs = TABS;
  protected readonly tab = signal<(typeof TABS)[number]['id']>('examples');
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('button');

  /**
   * Holds the language for the examples. Texts are read once, when a component is created, so a new
   * injector per language makes the outlet create the examples again.
   */
  protected readonly injector = computed(() => {
    const config = this.page().config;
    if (!config) return this.environment;
    const injector = createEnvironmentInjector(
      [provideBsConfig(config(this.settings.locale()))],
      this.environment,
    );
    this.destroyRef.onDestroy(() => injector.destroy());
    return injector;
  });

  protected onKey(event: KeyboardEvent): void {
    const last = TABS.length - 1;
    const index = TABS.findIndex((tab) => tab.id === this.tab());
    const forward = this.settings.dir() === 'rtl' ? -1 : 1;
    const target = {
      ArrowRight: index + forward,
      ArrowLeft: index - forward,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = (target + TABS.length) % TABS.length;
    this.tab.set(TABS[next].id);
    this.buttons()[next].nativeElement.focus();
  }
}
