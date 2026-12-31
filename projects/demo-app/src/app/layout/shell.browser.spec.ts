import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { page, userEvent } from 'vitest/browser';
import library from '../../../../ngxb/package.json';
import { expectAccessible } from '../../../../ngxb/testing/a11y';
import { appConfig } from '../app.config';
import { DemoSettings } from '../core/settings';
import { PAGES } from '../pages';
import { Shell } from './shell';

const el = <E extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!;
const nav = () => el('nav[aria-label=Components]');
/** The page with its footer. It scrolls by itself on a wide screen. */
const main = () => el('.page');
const root = document.documentElement;

async function open(address: string, width: number, dir: 'ltr' | 'rtl' = 'ltr') {
  await page.viewport(width, 700);
  TestBed.configureTestingModule({ providers: appConfig.providers });
  TestBed.inject(DemoSettings).setDir(dir);
  const fixture = TestBed.createComponent(Shell);
  const go = async (to: string) => {
    await TestBed.inject(Router).navigateByUrl(to);
    await fixture.whenStable();
  };
  await go(address);
  return { fixture, go };
}

describe('Shell in a browser', () => {
  afterEach(() => localStorage.clear());

  describe('on a wide screen', () => {
    it('stands still, with a list and a page that scroll by themselves', async () => {
      await open('/css-only', 1280);
      expect(root.scrollHeight).toBe(window.innerHeight);
      for (const part of [nav(), main()]) {
        expect(part.scrollHeight).toBeGreaterThan(part.clientHeight);
        expect(part.getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0);
        // Playwright's WebKit on Windows does not know it.
        if (CSS.supports('overscroll-behavior: contain'))
          expect(getComputedStyle(part).overscrollBehaviorY).toBe('contain');
      }
      await userEvent.hover(nav());
      nav().scrollTop = 80;
      expect(main().scrollTop).toBe(0);
    });

    // A text for screen readers is out of the flow, and must not stick out of what scrolls.
    it('stands still on every page, and has no field that browsers warn about', async () => {
      const { go } = await open(`/${PAGES[0].id}`, 1280);
      const moved: string[] = [];
      const nameless: string[] = [];
      for (const { id } of PAGES) {
        await go(`/${id}`);
        if (root.scrollHeight > window.innerHeight) moved.push(id);
        const fields = document.querySelectorAll<HTMLInputElement>('input, select, textarea');
        for (const field of fields)
          if (!field.id && !field.name) nameless.push(`${id}: ${field.outerHTML}`);
      }
      expect(moved).toEqual([]);
      expect(nameless).toEqual([]);
    }, 30_000);

    it('shows a new page from its top, and leaves the list where it is', async () => {
      const { fixture } = await open('/css-only', 1280);
      main().scrollTop = 100;
      expect(main().scrollTop).toBe(100);
      nav().scrollTop = 120;
      const isInView = (link: Element) => {
        const { top, bottom } = link.getBoundingClientRect();
        const box = nav().getBoundingClientRect();
        return top > box.top && bottom < box.bottom;
      };
      const link = [...nav().querySelectorAll<HTMLElement>('a:not(.active)')].find(isInView)!;
      await userEvent.click(link);
      await vi.waitFor(() => expect(link.ariaCurrent).toBe('page'));
      await fixture.whenStable();
      expect(main().scrollTop).toBe(0);
      expect(nav().scrollTop).toBe(120);
    });

    it('stays where it is when only the part after # changes', async () => {
      const { go } = await open('/datepicker', 1280);
      main().scrollTop = 400;
      await go('/datepicker#there');
      expect(main().scrollTop).toBe(400);
    });

    it('brings the link of the page into view', async () => {
      await open('/css-only', 1280);
      const link = el('nav [aria-current=page]').getBoundingClientRect();
      await vi.waitFor(() => expect(nav().scrollTop).toBeGreaterThan(0));
      expect(link.bottom).toBeLessThanOrEqual(window.innerHeight);
    });

    it.each(['ltr', 'rtl'] as const)('has the list at the start, %s', async (dir) => {
      await open('/menu', 1280, dir);
      const [list, content] = [nav(), main()].map((part) => part.getBoundingClientRect());
      if (dir === 'ltr') expect(list.right).toBeLessThanOrEqual(content.left);
      else expect(list.left).toBeGreaterThanOrEqual(content.right);
      const { borderInlineEndWidth, borderInlineStartWidth } = getComputedStyle(nav());
      expect([borderInlineStartWidth, borderInlineEndWidth]).toEqual(['0px', '1px']);
    });
  });

  it('leads to npm, GitHub and what people need there', async () => {
    await open('/menu', 1280);
    const links = (part: string) =>
      [...document.querySelectorAll<HTMLAnchorElement>(`${part} a[href^="https:"]`)].map((link) => [
        link.textContent!.trim() || link.ariaLabel,
        link.href.replace('https://github.com/castell0riz0n/ngxb', 'repo:'),
      ]);
    expect(Object.fromEntries(links('header'))).toEqual({
      npm: 'https://www.npmjs.com/package/@whiteink/ngxb',
      GitHub: 'repo:',
      [library.version]: 'repo:/blob/main/CHANGELOG.md',
    });
    const footer = Object.fromEntries(links('footer'));
    expect(footer['npm']).toBe('https://www.npmjs.com/package/@whiteink/ngxb');
    expect(footer['GitHub']).toBe('repo:');
    expect(footer['Report a problem']).toBe('repo:/issues/new/choose');
    expect(footer['Contribute']).toBe('repo:/blob/main/CONTRIBUTING.md');
    expect(el('footer').textContent).toContain(library.version);
    expect(el('footer').textContent).toContain(library.peerDependencies.bootstrap);
  });

  it('changes how the examples are shown from one button', async () => {
    const { fixture } = await open('/menu', 1280);
    const settings = TestBed.inject(DemoSettings);
    await userEvent.click(page.getByRole('button', { name: 'Display' }));
    await userEvent.selectOptions(page.getByRole('combobox', { name: 'Theme' }), 'dark');
    await userEvent.selectOptions(page.getByRole('combobox', { name: 'Direction' }), 'rtl');
    await userEvent.selectOptions(page.getByRole('combobox', { name: 'Language' }), 'fa');
    await userEvent.selectOptions(page.getByRole('combobox', { name: 'Calendar' }), 'jalali');
    await fixture.whenStable();
    expect([settings.theme(), settings.dir(), settings.locale(), settings.calendar().id]).toEqual([
      'dark',
      'rtl',
      'fa',
      'jalali',
    ]);
    settings.theme.set('auto');
    settings.setDir('ltr');
    await fixture.whenStable();
  });

  it.each(['/services', '/services/pipes'])(
    'has the services by themselves at %s',
    async (path) => {
      await open(path, 1280);
      const site = page.getByRole('navigation', { name: 'Site' });
      const link = (name: string) => site.getByRole('link', { name });
      await expect.element(link('Services')).toHaveAttribute('aria-current', 'true');
      await expect.element(link('Components')).not.toHaveAttribute('aria-current');
      const list = el('nav[aria-label=Services]');
      const links = [...list.querySelectorAll('ul a')].map((it) => it.getAttribute('href'));
      expect(links).toEqual(
        ['', '/datetime', '/pipes', '/directives', '/permissions', '/persian', '/persian-data'].map(
          (it) => `/services${it}`,
        ),
      );
      const current = [...list.querySelectorAll('[aria-current=page]')];
      expect(current.map((it) => it.getAttribute('href'))).toEqual([path]);
    },
  );

  it.each([768, 1023, 1024, 1151, 1152])('has a header that fits %s pixels', async (width) => {
    await open('/services', width);
    const header = el('header');
    expect(header.scrollWidth).toBe(header.clientWidth);
    for (const link of header.querySelectorAll('.places a')) {
      const range = document.createRange();
      range.selectNodeContents(link);
      expect(range.getClientRects().length).toBeLessThan(2);
    }
  });

  it('leads to the school, and marks it', async () => {
    await open('/school', 1280);
    const link = page.getByRole('navigation', { name: 'Site' }).getByRole('link', {
      name: 'School demo',
    });
    await expect.element(link).toHaveAttribute('aria-current', 'true');
  });

  it('finds a page by what someone needs, with the keyboard', async () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Win32');
    await open('/menu', 1280);
    await userEvent.keyboard('{Control>}k{/Control}');
    await expect.element(page.getByRole('combobox', { name: 'Commands' })).toHaveFocus();
    await userEvent.keyboard('snackbar{Enter}');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/toast'));
    vi.restoreAllMocks();
  });

  it('finds a component by a part of its name', async () => {
    await open('/menu', 1280);
    const names = () =>
      [...nav().querySelectorAll('ul .nav-link')].map((link) => link.textContent!.trim());
    await userEvent.fill(page.getByRole('searchbox', { name: 'Find a component' }), 'INPUT');
    await vi.waitFor(() => expect(names().length).toBeLessThan(10));
    expect(names()).toContain('Money input');
    expect(names().every((name) => /input/i.test(name))).toBe(true);
    expect(nav().querySelectorAll('h3').length).toBe(2);
    await userEvent.fill(page.getByRole('searchbox', { name: 'Find a component' }), 'xyz');
    await vi.waitFor(() => expect(nav().textContent).toContain('No component has “xyz”'));
  });

  it.each([
    ['ltr', 'light'],
    ['rtl', 'dark'],
  ] as const)('has no problems for assistive technology, %s, %s', async (dir, theme) => {
    const { fixture } = await open('/menu', 1280, dir);
    TestBed.inject(DemoSettings).theme.set(theme);
    await userEvent.click(page.getByRole('button', { name: 'Display' }));
    await fixture.whenStable();
    // The list is a dialog only on a small screen. Beside the page it says that it is none.
    await expectAccessible(['aria-allowed-role']);
    TestBed.inject(DemoSettings).theme.set('auto');
    await fixture.whenStable();
  });

  describe.each(['ltr', 'rtl'] as const)('on a phone, %s', (dir) => {
    it('has one row at the top, with everything in the window', async () => {
      await open('/menu', 360, dir);
      const parts = [...document.querySelectorAll('header :is(a, button)')].filter(
        (part) => part.checkVisibility() && !part.matches('.skip'),
      );
      expect(parts.length).toBe(6);
      const middles = parts.map((part) => {
        const { top, bottom, left, right } = part.getBoundingClientRect();
        expect(left).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(360);
        return (top + bottom) / 2;
      });
      expect(Math.max(...middles) - Math.min(...middles)).toBeLessThan(2);
    });

    it('lists the pages in a drawer from the start, and scrolls as a whole', async () => {
      const { fixture } = await open('/css-only', 390, dir);
      expect(root.scrollHeight).toBeGreaterThan(window.innerHeight);
      expect(root.scrollWidth).toBe(window.innerWidth);
      await userEvent.click(el('header button[aria-haspopup=dialog]'));
      const drawer = el<HTMLDialogElement>('nav dialog');
      await vi.waitFor(() => {
        const { left, right } = drawer.getBoundingClientRect();
        expect(dir === 'ltr' ? left : window.innerWidth - right).toBeCloseTo(16, 0);
      });
      const current = drawer.querySelector('[aria-current=page]')!.getBoundingClientRect();
      expect(current.bottom).toBeLessThan(drawer.getBoundingClientRect().bottom + 1);
      root.scrollTop = 300;
      await userEvent.click(drawer.querySelector('a[href="/tab"]')!);
      await fixture.whenStable();
      await vi.waitFor(() => expect(drawer.open).toBe(false));
      expect(root.scrollTop).toBe(0);
    });
  });
});
