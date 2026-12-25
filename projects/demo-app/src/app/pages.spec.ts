// @ts-expect-error: TypeScript does not know the `loader` attribute yet.
import css from '../../../../node_modules/bootstrap/dist/css/bootstrap.css' with { loader: 'text' };
import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import library from '../../../ngxb/package.json';
import { routes } from './app.routes';
import { PAGES } from './pages';

describe('pages', () => {
  it.each(PAGES.map((page) => [page.id, page] as const))('%s is complete', async (id, page) => {
    const { intro, examples, api } = await page.load();
    expect(intro).toBeTruthy();
    expect(api.length).toBeGreaterThan(0);
    expect(new Set(examples.map((example) => example.id)).size).toBe(examples.length);
    for (const { source, title } of examples) expect(source, title).toContain('@Component');

    // Every CSS variable in the tables is one of Bootstrap's.
    const variables = JSON.stringify(api).match(/--bs-[\w-]+/g) ?? [];
    expect(variables.filter((name) => !css.includes(name))).toEqual([]);

    const handleError = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        { provide: ErrorHandler, useValue: { handleError } },
      ],
      rethrowApplicationErrors: false,
    });
    const harness = await RouterTestingHarness.create(`/${id}`);
    const element = harness.routeNativeElement!;
    expect(element.querySelector('h1')?.textContent).toBe(page.title);
    expect(element.querySelectorAll('[role=tabpanel] > section').length).toBe(examples.length);
    expect(handleError).not.toHaveBeenCalled();
  });

  it('covers every entry point of the library', () => {
    const entries = Object.keys(library.exports).flatMap(
      (path) => path.match(/^\.\/(.+)/)?.[1] ?? [],
    );
    const ids = PAGES.map((page) => page.id);
    // Only for the library itself.
    const inside = ['aria'];
    expect(entries.filter((entry) => !ids.includes(entry))).toEqual(inside);
    expect(ids.filter((id) => !entries.includes(id))).toEqual(['css-only']);
  });
});
