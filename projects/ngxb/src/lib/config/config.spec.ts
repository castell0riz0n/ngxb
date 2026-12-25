import {
  createEnvironmentInjector,
  EnvironmentInjector,
  Injector,
  runInInjectionContext,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ɵinjectBsConfig, provideBsConfig, provideBsScopedConfig } from './config';

declare module './config' {
  interface BsConfig {
    demo?: { a?: number; b?: number };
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
