import { NgComponentOutlet } from '@angular/common';
import {
  Component,
  computed,
  createEnvironmentInjector,
  DestroyRef,
  EnvironmentInjector,
  inject,
  input,
  Type,
} from '@angular/core';
import { BsConfig, provideBsConfig } from '@whiteink/ngxb';
import { BsTab, BsTabList, BsTabPanel } from '@whiteink/ngxb/tab';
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

/** The page of one component: live examples, its API, and the source of the examples. */
@Component({
  selector: 'app-component-page',
  imports: [ApiTables, BsTab, BsTabList, BsTabPanel, CodeBlock, NgComponentOutlet],
  templateUrl: './component-page.html',
  styleUrl: './component-page.scss',
})
export class ComponentPage {
  readonly heading = input.required<string>();
  readonly page = input.required<DemoPage>();

  private readonly settings = inject(DemoSettings);
  private readonly environment = inject(EnvironmentInjector);
  private readonly destroyRef = inject(DestroyRef);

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
}
