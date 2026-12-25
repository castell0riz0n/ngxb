import { NgComponentOutlet } from '@angular/common';
import {
  Component,
  computed,
  createEnvironmentInjector,
  DestroyRef,
  ElementRef,
  EnvironmentInjector,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { provideBsConfig } from '@whiteink/ngxb';
import { LABELS, Locale } from '../../core/labels';
import { DemoSettings } from '../../core/settings';
import { CodeBlock } from '../../shared/code-block';
import { DatepickerApi } from './api';
import { EXAMPLES } from './examples';

const TABS = [
  { id: 'examples', name: 'Examples' },
  { id: 'api', name: 'API' },
  { id: 'source', name: 'Source' },
] as const;

@Component({
  selector: 'app-datepicker-page',
  imports: [CodeBlock, DatepickerApi, NgComponentOutlet],
  templateUrl: './datepicker-page.html',
  styleUrl: './datepicker-page.scss',
})
export class DatepickerPage {
  protected readonly settings = inject(DemoSettings);
  protected readonly examples = EXAMPLES;
  protected readonly tabs = TABS;
  protected readonly tab = signal<(typeof TABS)[number]['id']>('examples');
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('button');

  /**
   * Holds the language for the examples. Texts are read once, when a datepicker is created, so a
   * new injector per language makes the outlet create the examples again.
   */
  protected readonly languageInjector = computed(() => this.injectors[this.settings.locale()]);
  private readonly injectors = createInjectors();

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

function createInjectors(): Record<Locale, EnvironmentInjector> {
  const parent = inject(EnvironmentInjector);
  const destroyRef = inject(DestroyRef);
  const create = (locale: Locale) => {
    const providers = [provideBsConfig({ datepicker: { locale, labels: LABELS[locale] } })];
    const injector = createEnvironmentInjector(providers, parent);
    destroyRef.onDestroy(() => injector.destroy());
    return injector;
  };
  return { en: create('en'), fa: create('fa'), ar: create('ar'), he: create('he') };
}
