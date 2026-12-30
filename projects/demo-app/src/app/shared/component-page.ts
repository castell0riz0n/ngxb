import { NgComponentOutlet } from '@angular/common';
import {
  Component,
  computed,
  createEnvironmentInjector,
  DestroyRef,
  DOCUMENT,
  EnvironmentInjector,
  inject,
  input,
  Type,
} from '@angular/core';
import { BsConfig, provideBsConfig } from '@whiteink/ngxb';
import { BsCopyButton } from '@whiteink/ngxb/copy-button';
import { BsTab, BsTabList, BsTabPanel } from '@whiteink/ngxb/tab';
import type { Locale } from '../core/labels';
import { DomSanitizer } from '@angular/platform-browser';
import { LINKS } from '../layout/links';
import { DemoSettings } from '../core/settings';
import { ApiTable, ApiTables } from './api-tables';
import { CodeBlock } from './code-block';

export interface Example {
  id: string;
  title: string;
  text: string;
  component: Type<unknown>;
  source: string;
  /** Needs the whole width. Its text is above it. */
  wide?: boolean;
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
  imports: [ApiTables, BsCopyButton, BsTab, BsTabList, BsTabPanel, CodeBlock, NgComponentOutlet],
  templateUrl: './component-page.html',
  styleUrl: './component-page.scss',
})
export class ComponentPage {
  readonly heading = input.required<string>();
  readonly page = input.required<DemoPage>();
  /** Where it is imported from, after the name of the package. */
  readonly entry = input('');
  protected readonly source = LINKS.source;

  private readonly settings = inject(DemoSettings);
  private readonly document = inject(DOCUMENT);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly environment = inject(EnvironmentInjector);
  private readonly destroyRef = inject(DestroyRef);

  /** This page itself. */
  protected readonly address = computed(() => {
    this.page();
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.document.location.href);
  });
  /** The frame reads the choices in the header when it starts, so it starts again with each. */
  protected readonly look = computed(() => {
    const { theme, locale, dir, calendar } = this.settings;
    return [theme(), locale(), dir(), calendar().id].join();
  });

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
