// @ts-expect-error: TypeScript does not know the `loader` attribute yet.
import css from '../../../../node_modules/bootstrap/dist/css/bootstrap.css' with { loader: 'text' };
// @ts-expect-error: the same.
import content from '../../../ngxb/src/lib/themes/content.css' with { loader: 'text' };
import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import library from '../../../ngxb/package.json';
import { routes } from './app.routes';
import { LINKS } from './layout/links';
import { entryOf, PAGES, WITHOUT_ENTRY } from './pages';
import { WORDS } from './pages-words';

const classesOf = (text: string) =>
  new Set([...text.matchAll(/\.((?:\\.|[\w-])+)/g)].map(([, name]) => name.replaceAll('\\', '')));
const classes = classesOf(css + content);

describe('pages', () => {
  it.each(PAGES.map((page) => [page.id, page] as const))('%s is complete', async (id, page) => {
    const { intro, examples, api } = await page.load();
    expect(intro).toBeTruthy();
    expect(api.length).toBeGreaterThan(0);
    expect(new Set(examples.map((example) => example.id)).size).toBe(examples.length);
    for (const { source, title } of examples) expect(source, title).toContain('@Component');

    // Every class is one of Bootstrap's, of its icons, of the HTML editor or of the example itself.
    for (const { source } of examples) {
      const names = [...source.matchAll(/\bclass="([^"{]*)"/g)].flatMap(([, text]) =>
        text.split(/\s+/),
      );
      const own = classesOf(source);
      const unknown = names.filter((name) => name && !classes.has(name) && !own.has(name));
      expect(unknown.filter((name) => !/^bi\b|^nav-overflow-keep$|^language-/.test(name))).toEqual(
        [],
      );
    }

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
    const name = entryOf(page);
    const entry = library.exports[`./${name}` as keyof typeof library.exports];
    const from = element.querySelector('.entry');
    expect(from?.querySelector('code')?.textContent).toBe(entry && `@whiteink/ngxb/${name}`);
    expect(from?.querySelector('a')?.href).toBe(entry && `${LINKS.source}/${name}`);
    expect(element.querySelectorAll('[role=tabpanel] > section').length).toBe(examples.length);
    expect(handleError).not.toHaveBeenCalled();
  });

  it('can be found by other words', () => {
    expect(Object.keys(WORDS).sort()).toEqual(PAGES.map(({ id }) => id).sort());
  });

  it('covers every entry point of the library', () => {
    const entries = Object.keys(library.exports).flatMap(
      // A theme is a file of CSS, not an entry point.
      (path) => (path.endsWith('.css') ? [] : (path.match(/^\.\/(.+)/)?.[1] ?? [])),
    );
    const ids = PAGES.map((page) => entryOf(page) || page.id);
    // Only for the library itself.
    const inside = ['aria'];
    expect(entries.filter((entry) => !ids.includes(entry))).toEqual(inside);
    expect(ids.filter((id) => !entries.includes(id))).toEqual(WITHOUT_ENTRY);
  });
});
