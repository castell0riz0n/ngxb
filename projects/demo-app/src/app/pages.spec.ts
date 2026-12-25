import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { PAGES } from './pages';

describe('pages', () => {
  it.each(PAGES.map((page) => [page.id, page] as const))('%s is complete', async (id, page) => {
    const { intro, examples, api } = await page.load();
    expect(intro).toBeTruthy();
    expect(api.length).toBeGreaterThan(0);
    expect(new Set(examples.map((example) => example.id)).size).toBe(examples.length);
    for (const { source, title } of examples) expect(source, title).toContain('@Component');

    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding())],
    });
    const harness = await RouterTestingHarness.create(`/${id}`);
    const element = harness.routeNativeElement!;
    expect(element.querySelector('h1')?.textContent).toBe(page.title);
    expect(element.querySelectorAll('[role=tabpanel] > section').length).toBe(examples.length);
  });
});
