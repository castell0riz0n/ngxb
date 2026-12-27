import { Component, inject } from '@angular/core';
import type { BsDirection } from '@whiteink/ngxb';
import type { Locale } from '../core/labels';
import { CALENDARS, DemoSettings, Focus, Preset, Theme } from '../core/settings';

/** How the examples are shown: calendar, language, direction and theme. */
@Component({
  selector: 'app-display-settings',
  template: `
    <label>
      Calendar
      <select
        name="calendar"
        class="form-control form-control-sm form-control-caret"
        (change)="setCalendar($event)"
      >
        @for (calendar of calendars; track calendar.id) {
          <option [value]="calendar.id" [selected]="calendar === settings.calendar()">
            {{ names[calendar.id] }}
          </option>
        }
      </select>
    </label>
    <label>
      Language
      <select
        name="locale"
        class="form-control form-control-sm form-control-caret"
        (change)="setLocale($event)"
      >
        @for (locale of locales; track locale.id) {
          <option
            [value]="locale.id"
            [lang]="locale.id"
            [selected]="locale.id === settings.locale()"
          >
            {{ locale.name }}
          </option>
        }
      </select>
    </label>
    <label>
      Direction
      <select
        name="dir"
        class="form-control form-control-sm form-control-caret"
        (change)="setDir($event)"
      >
        <option value="ltr" [selected]="settings.dir() === 'ltr'">Left to right</option>
        <option value="rtl" [selected]="settings.dir() === 'rtl'">Right to left</option>
      </select>
    </label>
    <label>
      Theme
      <select
        name="theme"
        class="form-control form-control-sm form-control-caret"
        (change)="setTheme($event)"
      >
        <option value="auto" [selected]="settings.theme() === 'auto'">Same as system</option>
        <option value="light" [selected]="settings.theme() === 'light'">Light</option>
        <option value="dark" [selected]="settings.theme() === 'dark'">Dark</option>
      </select>
    </label>
    <label>
      Colours
      <select
        name="preset"
        class="form-control form-control-sm form-control-caret"
        (change)="setPreset($event)"
      >
        <option value="none" [selected]="settings.look().preset === 'none'">Bootstrap</option>
        <option value="signal" [selected]="settings.look().preset === 'signal'">Signal</option>
        <option value="slate-indigo" [selected]="settings.look().preset === 'slate-indigo'">
          Slate indigo
        </option>
      </select>
    </label>
    <label>
      Focus
      <select
        name="focus"
        class="form-control form-control-sm form-control-caret"
        (change)="setFocus($event)"
      >
        <option value="ring" [selected]="settings.look().focus === 'ring'">A ring</option>
        <option value="fill" [selected]="settings.look().focus === 'fill'">Filled, no ring</option>
      </select>
    </label>
  `,
  styles: `
    :host {
      display: grid;
      gap: 0.75rem;
    }
    label {
      display: grid;
      grid-template-columns: 5rem 10rem;
      align-items: center;
    }
  `,
})
export class DisplaySettings {
  protected readonly settings = inject(DemoSettings);
  protected readonly calendars = CALENDARS;
  protected readonly names: Record<string, string> = {
    gregorian: 'Gregorian',
    jalali: 'Jalali',
    hijri: 'Hijri',
    hebrew: 'Hebrew',
  };
  protected readonly locales: { id: Locale; name: string }[] = [
    { id: 'en', name: 'English' },
    { id: 'fa', name: 'فارسی' },
    { id: 'ar', name: 'العربية' },
    { id: 'he', name: 'עברית' },
  ];

  // The options above are the only values these controls can have.
  protected setCalendar(event: Event): void {
    this.settings.setCalendar(chosen(event));
  }
  protected setLocale(event: Event): void {
    this.settings.locale.set(chosen(event) as Locale);
  }
  protected setDir(event: Event): void {
    this.settings.setDir(chosen(event) as BsDirection);
  }
  protected setPreset(event: Event): void {
    this.settings.choose({ preset: chosen(event) as Preset });
  }
  protected setFocus(event: Event): void {
    this.settings.choose({ focus: chosen(event) as Focus });
  }
  protected setTheme(event: Event): void {
    this.settings.theme.set(chosen(event) as Theme);
  }
}

function chosen(event: Event): string {
  return (event.target as HTMLSelectElement).value;
}
