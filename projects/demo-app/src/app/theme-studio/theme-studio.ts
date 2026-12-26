import { Component, computed, DOCUMENT, effect, inject, signal } from '@angular/core';
import { BsAlert } from '@whiteink/ngxb/alert';
import { BsCopy } from '@whiteink/ngxb/copy-button';
import { BsDatepicker } from '@whiteink/ngxb/datepicker';
import { BsGrid, BsGridCell, BsGridCellWidget, BsGridRow } from '@whiteink/ngxb/grid';
import { BsMoneyField } from '@whiteink/ngxb/money-input';
import { BsToast, BsToastDismiss } from '@whiteink/ngxb/toast';
import { DemoSettings } from '../core/settings';
import { GUIDE } from './guide';
import {
  COLORS,
  contrast,
  DEFAULTS,
  DENSITIES,
  FONTS,
  RADII,
  readChoices,
  SCHEMES,
  SURFACES,
  ThemeChoices,
  ThemeColor,
  themeCss,
  themeVariables,
  warnings,
} from './theme';

const STORAGE_KEY = 'ngxb-theme-studio';

/** A theme made by hand: the controls, a preview of real components, its CSS and a guide. */
@Component({
  selector: 'app-theme-studio',
  imports: [
    BsAlert,
    BsCopy,
    BsDatepicker,
    BsGrid,
    BsGridCell,
    BsGridCellWidget,
    BsGridRow,
    BsMoneyField,
    BsToast,
    BsToastDismiss,
  ],
  templateUrl: './theme-studio.html',
  styleUrl: './theme-studio.scss',
})
export class ThemeStudio {
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage;
  protected readonly settings = inject(DemoSettings);
  protected readonly colors = COLORS;
  protected readonly radii = RADII;
  protected readonly surfaces = Object.keys(SURFACES) as (keyof typeof SURFACES)[];
  protected readonly fonts = Object.keys(FONTS) as (keyof typeof FONTS)[];
  protected readonly densities = DENSITIES;
  protected readonly schemes = SCHEMES;
  protected readonly guide = GUIDE;

  readonly choices = signal<ThemeChoices>(readChoices(this.storage?.getItem(STORAGE_KEY)));
  protected readonly tab = signal<'studio' | 'guide'>('studio');
  protected readonly css = computed(() => themeCss(this.choices()));
  protected readonly variables = computed(() => Object.fromEntries(themeVariables(this.choices())));
  protected readonly warnings = computed(() =>
    warnings(this.choices()).map((name) => ({
      name,
      ratio: contrast(
        this.choices().colors[name],
        SURFACES[this.choices().surface]?.bg[0] ?? '#ffffff',
      ).toFixed(1),
    })),
  );

  protected readonly amount = signal<number | null>(1250);
  protected readonly date = signal<string | null>(null);
  protected readonly toast = signal(true);
  protected readonly trips = [
    { to: 'Isfahan', seats: 2 },
    { to: 'Yazd', seats: 1 },
  ];

  constructor() {
    effect(() => this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.choices())));
  }

  protected setColor(name: ThemeColor, event: Event): void {
    const colors = { ...this.choices().colors, [name]: value(event) };
    this.set('colors', colors);
  }

  /** Through the same check as what is stored, so no other value gets in. */
  protected set(key: keyof ThemeChoices, to: unknown): void {
    this.choices.update((choices) => readChoices(JSON.stringify({ ...choices, [key]: to })));
  }

  protected setRadius(event: Event): void {
    this.set('radius', RADII[Number(value(event))]);
  }

  protected chosen(key: keyof ThemeChoices, event: Event): void {
    this.set(key, value(event));
  }

  protected reset(): void {
    this.choices.set(DEFAULTS);
  }
}

function value(event: Event): string {
  return (event.target as HTMLInputElement | HTMLSelectElement).value;
}
