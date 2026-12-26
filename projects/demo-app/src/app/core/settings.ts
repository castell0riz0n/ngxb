import { computed, DOCUMENT, effect, inject, Service, signal } from '@angular/core';
import { BsDirection, BsDirectionality } from '@whiteink/ngxb';
import {
  BsCalendar,
  BsCalendarGregorian,
  BsCalendarHebrew,
  BsCalendarHijri,
  BsCalendarJalali,
} from '@whiteink/ngxb/datepicker';
import { LABELS, Locale } from './labels';

export const THEMES = ['auto', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];
/** The themes of the library. Light and dark work with each. */
export const PRESETS = ['none', 'slate-indigo'] as const;
export type Preset = (typeof PRESETS)[number];

export const CALENDARS: readonly BsCalendar[] = [
  new BsCalendarGregorian(),
  new BsCalendarJalali(),
  new BsCalendarHijri(),
  new BsCalendarHebrew(),
];

const STORAGE_KEY = 'ngxb-demo';

/** The choices in the header, remembered between visits. */
@Service()
export class DemoSettings {
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage;
  private readonly directionality = inject(BsDirectionality);
  private readonly stored = this.read();

  readonly theme = signal<Theme>(THEMES.find((theme) => theme === this.stored['theme']) ?? 'auto');
  readonly preset = signal<Preset>(
    PRESETS.find((preset) => preset === this.stored['preset']) ?? 'none',
  );
  readonly calendar = signal(find(this.stored['calendar']) ?? CALENDARS[0]);
  readonly locale = signal<Locale>(
    (Object.keys(LABELS) as Locale[]).find((locale) => locale === this.stored['locale']) ?? 'en',
  );
  readonly labels = computed(() => LABELS[this.locale()]);
  readonly dir = this.directionality.dir;

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    if (this.stored['dir'] === 'rtl') this.setDir('rtl');
    effect(() => {
      const theme = this.theme();
      if (theme === 'auto') root.removeAttribute('data-bs-theme');
      else root.setAttribute('data-bs-theme', theme);
    });
    effect(() => {
      const preset = this.preset();
      if (preset === 'none') root.removeAttribute('data-ngxb-theme');
      else root.setAttribute('data-ngxb-theme', preset);
    });
    effect(() => {
      const choices = {
        theme: this.theme(),
        preset: this.preset(),
        calendar: this.calendar().id,
        locale: this.locale(),
        dir: this.dir(),
      };
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(choices));
    });
  }

  setCalendar(id: string): void {
    this.calendar.update((calendar) => find(id) ?? calendar);
  }

  setDir(dir: BsDirection): void {
    this.directionality.setDir(dir);
  }

  private read(): Record<string, unknown> {
    try {
      return Object(JSON.parse(this.storage?.getItem(STORAGE_KEY) ?? '{}'));
    } catch {
      return {};
    }
  }
}

function find(id: unknown): BsCalendar | undefined {
  return CALENDARS.find((calendar) => calendar.id === id);
}
