import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { page, userEvent } from 'vitest/browser';
import { appConfig } from '../app.config';
import { DemoSettings } from '../core/settings';
import { PAGES } from '../pages';
import { Shell } from './shell';

const el = <E extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!;
const nav = () => el('nav[aria-label=Components]');
const main = () => el('main');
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
    it('stands still on every page', async () => {
      const { go } = await open(`/${PAGES[0].id}`, 1280);
      const moved: string[] = [];
      for (const { id } of PAGES) {
        await go(`/${id}`);
        if (root.scrollHeight > window.innerHeight) moved.push(id);
      }
      expect(moved).toEqual([]);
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
      await open(`/${PAGES.at(-1)!.id}`, 1280);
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

  describe.each(['ltr', 'rtl'] as const)('on a phone, %s', (dir) => {
    it('lists the pages in a drawer from the start, and scrolls as a whole', async () => {
      const { fixture } = await open('/css-only', 390, dir);
      expect(root.scrollHeight).toBeGreaterThan(window.innerHeight);
      expect(root.scrollWidth).toBe(window.innerWidth);
      await userEvent.click(el('header button[aria-haspopup=dialog]'));
      const drawer = el<HTMLDialogElement>('dialog');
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
