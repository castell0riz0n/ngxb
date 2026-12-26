import { TestBed } from '@angular/core/testing';
import { DemoSettings } from './settings';

describe('DemoSettings', () => {
  const root = document.documentElement;
  const start = (stored?: unknown) => {
    if (stored !== undefined) localStorage.setItem('ngxb-demo', JSON.stringify(stored));
    const settings = TestBed.inject(DemoSettings);
    TestBed.tick();
    return settings;
  };
  beforeEach(() => {
    localStorage.clear();
    root.removeAttribute('dir');
    root.removeAttribute('data-bs-theme');
  });

  it('starts with the defaults', () => {
    const settings = start();
    expect(settings.theme()).toBe('auto');
    expect(settings.calendar().id).toBe('gregorian');
    expect(settings.locale()).toBe('en');
    expect(settings.dir()).toBe('ltr');
  });

  it('sets the theme of the library beside light and dark', () => {
    const settings = start({ theme: 'dark', preset: 'slate-indigo' });
    expect(root.getAttribute('data-ngxb-theme')).toBe('slate-indigo');
    expect(root.getAttribute('data-bs-theme')).toBe('dark');
    settings.preset.set('none');
    TestBed.tick();
    expect(root.hasAttribute('data-ngxb-theme')).toBe(false);
  });

  it('restores theme, calendar, locale and direction', () => {
    const settings = start({ theme: 'dark', calendar: 'jalali', locale: 'fa', dir: 'rtl' });
    expect(settings.theme()).toBe('dark');
    expect(settings.calendar().id).toBe('jalali');
    expect(settings.locale()).toBe('fa');
    expect(settings.dir()).toBe('rtl');
    expect(root.dir).toBe('rtl');
  });

  it('remembers a change', () => {
    const settings = start();
    settings.locale.set('he');
    settings.setCalendar('hebrew');
    settings.setDir('rtl');
    settings.theme.set('light');
    TestBed.tick();
    expect(JSON.parse(localStorage.getItem('ngxb-demo')!)).toEqual({
      theme: 'light',
      preset: 'none',
      calendar: 'hebrew',
      locale: 'he',
      dir: 'rtl',
    });
  });

  it.each([{ theme: 'pink', calendar: 'mayan', locale: 'xx', dir: 'up' }, null, 'text'])(
    'ignores unknown stored values: %j',
    (stored) => {
      const settings = start(stored);
      expect(settings.theme()).toBe('auto');
      expect(settings.calendar().id).toBe('gregorian');
      expect(settings.locale()).toBe('en');
      expect(settings.dir()).toBe('ltr');
    },
  );

  it('ignores stored text that is not JSON', () => {
    localStorage.setItem('ngxb-demo', '{');
    expect(start().theme()).toBe('auto');
  });

  it('sets data-bs-theme for light and dark, and removes it for auto', () => {
    const settings = start();
    for (const theme of ['light', 'dark'] as const) {
      settings.theme.set(theme);
      TestBed.tick();
      expect(root.getAttribute('data-bs-theme')).toBe(theme);
    }
    settings.theme.set('auto');
    TestBed.tick();
    expect(root.hasAttribute('data-bs-theme')).toBe(false);
  });

  it('changing the calendar does not change direction or locale', () => {
    const settings = start();
    settings.setCalendar('jalali');
    TestBed.tick();
    expect(settings.dir()).toBe('ltr');
    expect(settings.locale()).toBe('en');
  });
});
