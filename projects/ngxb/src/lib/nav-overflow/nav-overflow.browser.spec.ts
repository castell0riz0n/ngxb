import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsNavOverflow } from './public-api';

@Component({
  imports: [BsNavOverflow, BsMenu, BsMenuToggle, RouterLink, RouterLinkActive],
  template: `
    <h1>Site</h1>
    <nav aria-label="Main" [style.width.px]="width()">
      <div bsNavOverflow>
        <ul class="nav">
          @for (link of links(); track link) {
            <li class="nav-item" style="width: 100px">
              <a
                class="nav-link"
                style="color: inherit"
                [routerLink]="'/' + link"
                routerLinkActive="active"
                ariaCurrentWhenActive="page"
                >{{ link }}</a
              >
            </li>
          }
          @if (extra()) {
            <li class="nav-item" style="width: 100px">
              <button class="nav-link" (click)="clicks = clicks + 1">Search</button>
            </li>
            <li class="nav-item" style="width: 100px">
              <button class="nav-link" disabled>Closed</button>
            </li>
          }
          @if (absent()) {
            <li class="nav-item" style="display: none">
              <a class="nav-link" href="#no">Absent</a>
            </li>
          }
          @if (icon()) {
            <li class="nav-item" style="width: 100px">
              <a class="nav-link" href="#code" aria-label="Code"><svg width="9" height="9" /></a>
            </li>
          }
          @if (fixed()) {
            <li class="nav-item nav-overflow-keep" style="width: 100px">
              <a class="nav-link" style="color: inherit" href="#in">Sign in</a>
            </li>
            <li class="nav-item" style="width: 100px">
              <button class="nav-link" [bsMenuToggle]="own">Account</button>
              <div bsMenu #own="bsMenu"><button class="menu-item">Leave</button></div>
            </li>
          }
        </ul>
      </div>
    </nav>
  `,
})
class Host {
  readonly links = signal(['Home', 'Cities', 'Hotels', 'Flights', 'Help']);
  readonly width = signal(1000);
  readonly extra = signal(false);
  readonly fixed = signal(false);
  readonly absent = signal(false);
  readonly icon = signal(false);
  clicks = 0;
}

const more = () => el<HTMLButtonElement>('.nav-overflow-toggle');
const items = (selector: string) =>
  [...document.querySelectorAll<HTMLElement>(selector)].filter((item) => item.checkVisibility());
const texts = (selector: string) => items(selector).map((item) => item.textContent!.trim());
const inBar = () => texts('.nav > .nav-item > .nav-link');
const inMenu = () => texts('.nav-overflow-menu .menu-item');
/** Sizes are reported once more than the page is drawn. */
const frames = async () => {
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
};

describe('bsNavOverflow', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }])],
    });
  });
  afterEach(() => {
    document.documentElement.dir = '';
    document.documentElement.removeAttribute('data-bs-theme');
  });

  const open = async (width: number, setup: (host: Host) => void = () => {}) => {
    const page = await Page.open(Host, (host) => {
      host.width.set(width);
      setup(host);
    });
    await frames();
    await page.settle();
    return page;
  };
  const resize = async (page: Page<Host>, width: number) => {
    page.host.width.set(width);
    await page.settle();
    await frames();
    await page.settle();
  };

  it('leaves everything in place while there is room', async () => {
    await open(1000);
    expect(inBar()).toEqual(['Home', 'Cities', 'Hotels', 'Flights', 'Help']);
    expect(more().checkVisibility()).toBe(false);
  });

  it.each(['ltr', 'rtl'])('moves what does not fit into a menu, and back, in %s', async (dir) => {
    document.documentElement.dir = dir;
    const page = await open(420);
    expect(inBar()).toEqual(['Home', 'Cities', 'Hotels', 'More']);
    const bar = el('[bsNavOverflow]').getBoundingClientRect();
    const button = more().getBoundingClientRect();
    expect(button.left).toBeGreaterThanOrEqual(bar.left - 1);
    expect(button.right).toBeLessThanOrEqual(bar.right + 1);

    await page.click(more());
    expect(inMenu()).toEqual(['Flights', 'Help']);
    await resize(page, 320);
    expect(inBar()).toEqual(['Home', 'Cities', 'More']);
    expect(inMenu()).toEqual(['Hotels', 'Flights', 'Help']);
    await resize(page, 1000);
    expect(inBar()).toHaveLength(5);
    expect(document.querySelector('.menu.show')).toBeNull();
  });

  it('does not make room for the button when everything just fits', async () => {
    await open(500);
    expect(inBar()).toHaveLength(5);
  });

  it('never sticks out, not even by a part of a pixel', async () => {
    const page = await open(420);
    const gapOf = (item: HTMLElement) => parseFloat(getComputedStyle(item).columnGap) || 0;
    const button = more().closest<HTMLElement>('.nav-item')!.getBoundingClientRect().width;
    // Three links and the button need this much.
    const needed = 300 + button + 3 * gapOf(el('.nav'));
    for (const missing of [0.8, 0.5]) {
      await resize(page, needed - missing);
      expect(inBar(), `${missing} missing`).toEqual(['Home', 'Cities', 'More']);
    }
    await resize(page, needed);
    expect(inBar()).toEqual(['Home', 'Cities', 'Hotels', 'More']);
  });

  it('goes where the hidden link goes', async () => {
    const page = await open(320);
    await page.click(more());
    const item = items('.nav-overflow-menu .menu-item')[1] as HTMLAnchorElement;
    expect(item.getAttribute('href')).toBe('/Flights');
    await page.click(item);
    expect(TestBed.inject(Router).url).toBe('/Flights');
    expect(document.querySelector('.menu.show')).toBeNull();
    expect(document.activeElement).toBe(more());

    await page.click(more());
    const active = items('.nav-overflow-menu .active');
    expect(active.map((element) => element.textContent!.trim())).toEqual(['Flights']);
    expect(active[0].getAttribute('aria-current')).toBe('page');
  });

  it('leaves clicks that open a new tab to the browser', async () => {
    const page = await open(320);
    await page.click(more());
    const seen: boolean[] = [];
    const stop = (event: Event) => {
      seen.push(event.defaultPrevented);
      event.preventDefault();
    };
    document.addEventListener('click', stop);
    const item = items('.nav-overflow-menu .menu-item')[0];
    item.dispatchEvent(new MouseEvent('click', { ctrlKey: true, bubbles: true, cancelable: true }));
    document.removeEventListener('click', stop);
    await page.settle();
    expect(seen).toEqual([false]);
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('presses hidden buttons, but not disabled ones', async () => {
    const page = await open(320, (host) => host.extra.set(true));
    await page.click(more());
    const find = (text: string) =>
      items('.nav-overflow-menu .menu-item').find((item) => item.textContent!.trim() === text)!;
    expect((find('Closed') as HTMLButtonElement).disabled).toBe(true);
    await page.click(find('Search'));
    expect(page.host.clicks).toBe(1);
  });

  it('keeps marked items, and items with a menu of their own', async () => {
    await open(420, (host) => host.fixed.set(true));
    expect(inBar()).toEqual(['Home', 'Sign in', 'Account', 'More']);
  });

  it('measures again when the links change', async () => {
    const page = await open(420);
    page.host.links.set(['Home', 'Cities']);
    await resize(page, 420);
    expect(inBar()).toEqual(['Home', 'Cities']);
    page.host.links.set(['A', 'B', 'C', 'D', 'E', 'F']);
    await resize(page, 420);
    expect(inBar()).toEqual(['A', 'B', 'C', 'More']);

    const first = document.querySelector<HTMLElement>('.nav-item')!;
    first.style.width = '200px';
    document.fonts.dispatchEvent(new Event('loadingdone'));
    await page.settle();
    expect(inBar()).toEqual(['A', 'B', 'More']);
  });

  it('follows the text of a hidden link', async () => {
    const page = await open(420);
    await page.click(more());
    page.host.links.update((links) => [...links.slice(0, 4), 'Hilfe']);
    await page.settle();
    await page.settle();
    expect(inMenu()).toEqual(['Flights', 'Hilfe']);
  });

  it('does not lose focus with a link that is hidden', async () => {
    const page = await open(1000);
    items('.nav-link')[4].focus();
    await resize(page, 320);
    expect(document.activeElement).toBe(more());
  });

  it('passes over items that are not displayed', async () => {
    await open(330, (host) => host.absent.set(true));
    expect(inBar()).toEqual(['Home', 'Cities', 'More']);
    expect(texts('.nav-overflow-menu .menu-item')).toEqual([]);
    expect(document.querySelectorAll('.nav-overflow-menu .menu-item')).toHaveLength(3);
  });

  it('names a link that has only an icon', async () => {
    const page = await open(200, (host) => host.icon.set(true));
    await page.click(more());
    expect(inMenu().at(-1)).toBe('Code');
  });

  it.each([1000, 430])('does not lose focus when there is more room, %i pixels', async (width) => {
    const page = await open(250);
    await page.click(more());
    items('.nav-overflow-menu .menu-item')
      .find((item) => item.textContent!.trim() === 'Hotels')!
      .focus();
    await resize(page, width);
    expect(inBar()).toContain('Hotels');
    expect(document.activeElement!.matches('.nav > .nav-item > .nav-link')).toBe(true);
    expect(document.activeElement!.textContent).toBe('Hotels');
  });

  it('gives the focus of its button to the last link', async () => {
    const page = await open(250);
    more().focus();
    await resize(page, 1000);
    expect(document.activeElement!.textContent).toBe('Help');
  });

  it('is used with the keyboard', async () => {
    const page = await open(420);
    more().focus();
    expect(more().ariaExpanded).toBe('false');
    await page.press('{ArrowDown}');
    await page.press('{ArrowDown}');
    expect(document.activeElement!.textContent!.trim()).toBe('Help');
    await page.press('{Enter}');
    expect(TestBed.inject(Router).url).toBe('/Help');
  });

  it('works with a nav that comes later, and leaves nothing behind', async () => {
    @Component({
      imports: [BsNavOverflow],
      template: `<div bsNavOverflow moreText="Rest" menuPlacement="bottom-end" style="width: 200px">
        @if (isReady()) {
          <nav class="nav" aria-label="Main">
            @for (name of ['A', 'B', 'C']; track name) {
              <a class="nav-item nav-link" style="width: 100px" href="#x">{{ name }}</a>
            }
          </nav>
        }
      </div>`,
    })
    class Later {
      readonly isReady = signal(false);
    }
    const page = await Page.open(Later);
    page.host.isReady.set(true);
    await page.settle();
    await frames();
    await page.settle();
    expect(texts('.nav > .nav-link')).toEqual(['A']);
    expect(texts('.nav-overflow-toggle')).toEqual(['Rest']);
    expect(el('.nav-overflow-item').tagName).toBe('DIV');
    await userEvent.click(more());
    await page.settle();
    expect(inMenu()).toEqual(['B', 'C']);
    page.fixture.destroy();
    expect(document.querySelector('.nav-overflow-item')).toBeNull();
  });

  it('speaks your language', async () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ navOverflow: { moreText: 'بیشتر' } })],
    });
    await open(320);
    expect(more().textContent!.trim()).toBe('بیشتر');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    const page = await open(320);
    await expectAccessible();
    await page.click(more());
    await expectAccessible();
  });

  it('uses the class names of Bootstrap', () => {
    expect(styledClasses(/^nav-overflow/)).toEqual([
      'nav-overflow',
      'nav-overflow-icon',
      'nav-overflow-initialized',
      'nav-overflow-item',
    ]);
  });

  it('has classes of the app on the menu and its links', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideBsConfig({ navOverflow: { panelClass: 'my-menu', itemClass: 'my-link' } }),
      ],
    });
    await Page.open(Host, (host) => host.width.set(250));
    const links = [...document.querySelectorAll('.nav-overflow-menu.my-menu .menu-item')];
    expect(links.length).toBeGreaterThan(0);
    expect(links.every((link) => link.matches('.my-link'))).toBe(true);
  });
});
