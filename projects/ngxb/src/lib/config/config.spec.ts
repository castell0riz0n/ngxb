import {
  createEnvironmentInjector,
  EnvironmentInjector,
  Injector,
  LOCALE_ID,
  runInInjectionContext,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ɵinjectLocale } from '../core/locale';
import { ɵinjectBsConfig, provideBsConfig, provideBsScopedConfig } from './config';

declare module '@whiteink/ngxb' {
  interface BsConfig {
    demo?: { a?: number; b?: number; labels?: Record<string, string>; when?: Date };
  }
}

const read = (injector: Injector) => runInInjectionContext(injector, ɵinjectBsConfig);

describe('configuration', () => {
  afterEach(() => document.documentElement.removeAttribute('dir'));

  it('returns an empty config when nothing is provided', () => {
    expect(TestBed.runInInjectionContext(ɵinjectBsConfig)).toEqual({});
  });

  it('merges a child section over the parent key by key', () => {
    TestBed.configureTestingModule({ providers: [provideBsConfig({ demo: { a: 1, b: 2 } })] });
    const child = Injector.create({
      providers: provideBsScopedConfig({ demo: { b: 3 } }),
      parent: TestBed.inject(Injector),
    });
    expect(read(child)).toEqual({ demo: { a: 1, b: 3 } });
  });

  it('merges groups inside a section, but replaces lists and class instances', () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({ demo: { labels: { next: 'بعد', previous: 'قبل' }, when: new Date(1) } }),
      ],
    });
    const when = new Date(2);
    const child = Injector.create({
      providers: provideBsScopedConfig({ demo: { labels: { next: 'Later' }, when } }),
      parent: TestBed.inject(Injector),
    });
    const { demo } = read(child);
    expect(demo?.labels).toEqual({ next: 'Later', previous: 'قبل' });
    expect(demo?.when).toBe(when);
  });

  it('leaves the parent config unchanged after a child overrides it', () => {
    TestBed.configureTestingModule({ providers: [provideBsConfig({ demo: { a: 1, b: 2 } })] });
    const child = Injector.create({
      providers: provideBsScopedConfig({ demo: { b: 3 } }),
      parent: TestBed.inject(Injector),
    });
    read(child);
    expect(TestBed.runInInjectionContext(ɵinjectBsConfig)).toEqual({ demo: { a: 1, b: 2 } });
  });

  it('applies direction to <html> at the app root', () => {
    TestBed.configureTestingModule({ providers: [provideBsConfig({ direction: 'rtl' })] });
    TestBed.inject(Injector);
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('ignores direction in a child environment injector', () => {
    createEnvironmentInjector(
      [provideBsConfig({ direction: 'rtl' })],
      TestBed.inject(EnvironmentInjector),
    );
    expect(document.documentElement.dir).toBe('');
  });
});

describe('the locale of the app', () => {
  const locale = () => TestBed.runInInjectionContext(ɵinjectLocale);

  it('is that of the settings, or Angular’s', () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'de' }] });
    expect(locale()).toBe('de');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideBsConfig({ locale: 'fa' })] });
    expect(locale()).toBe('fa');
  });
});
