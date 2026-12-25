import { Component, input, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsScrollSpy, BsScrollSpyLink } from './public-api';

@Component({
  selector: 'app-contents',
  imports: [BsScrollSpyLink],
  template: `<nav class="nav flex-column" aria-label="On this page">
    @for (id of ids(); track id) {
      <a class="nav-link" [href]="'#' + id" [bsScrollSpyLink]="id">{{ id }}</a>
    }
  </nav>`,
})
class Contents {
  readonly ids = input.required<string[]>();
}

/** The links are in a component of their own, and the sections in a part that scrolls. */
@Component({
  imports: [BsScrollSpy, Contents],
  template: `
    <h1>Hotel</h1>
    <div
      bsScrollSpy
      #spy="bsScrollSpy"
      [topMargin]="topMargin()"
      (activeChange)="seen.push($event)"
    >
      <app-contents [ids]="ids()" />
      <div id="pane" tabindex="0" [class]="paneClass()" [style.height.px]="paneHeight()">
        <p style="height: 100px">Welcome</p>
        <section id="rooms" style="height: 300px">
          <h2>Rooms</h2>
          <div id="suites" style="height: 100px" [hidden]="isHidden()">Suites</div>
        </section>
        <p style="height: 200px">A picture</p>
        @if (hasFood()) {
          <section id="food" [style.height.px]="foodHeight()">Food</section>
        }
        <section id="spa" style="height: 40px">Spa</section>
        <section id="contact" style="height: 40px">Contact</section>
      </div>
      <div id="other" tabindex="0" style="height: 20px; overflow: auto">
        <p style="height: 90px">Other</p>
      </div>
      <output>{{ spy.active() }}</output>
      <button class="btn-outline" (click)="spy.refresh()">Refresh</button>
    </div>
  `,
})
class Host {
  readonly ids = signal(['rooms', 'suites', 'food', 'spa', 'contact']);
  readonly topMargin = signal('10%');
  readonly paneClass = signal('overflow-auto');
  readonly paneHeight = signal<number | null>(200);
  readonly isHidden = signal(false);
  readonly hasFood = signal(true);
  readonly foodHeight = signal(300);
  readonly seen: (string | null)[] = [];
}

const active = () => {
  const links = [...document.querySelectorAll('.nav-link.active')];
  expect([...document.querySelectorAll('[aria-current="location"]')]).toEqual(links);
  return links.map((link) => link.textContent);
};
const until = (check: () => void) => vi.waitFor(check, { timeout: 4000 });
const scrollTo = async (top: number) => {
  el('#pane').scrollTo({ top, behavior: 'instant' });
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
};
/** How far the pane has to be scrolled for a section to be at its top. */
const topOf = (id: string) => {
  const pane = el('#pane');
  const top = el(`#${id}`).getBoundingClientRect().top - pane.getBoundingClientRect().top;
  return pane.scrollTop + top;
};
const link = (id: string) => `[href="#${id}"]`;

afterEach(() => {
  document.documentElement.removeAttribute('data-bs-theme');
  document.documentElement.style.height = '';
  scrollPage(0);
});
const scrollPage = (top: number) => window.scrollTo({ top, behavior: 'instant' });

describe('bsScrollSpy', () => {
  it('marks the section that is being read', async () => {
    const page = await Page.open(Host);
    // Nothing has come yet, but the reader is on the way to the first one.
    expect(active()).toEqual(['rooms']);
    // The title of the rooms takes a few lines, then the suites come, which are inside.
    await scrollTo(100);
    expect(active()).toEqual(['rooms']);
    const suites = topOf('suites');
    await scrollTo(suites);
    await until(() => expect(active()).toEqual(['suites']));
    await scrollTo(suites + 100);
    await until(() => expect(active()).toEqual(['rooms']));
    // Between two sections the last one stays.
    await scrollTo(topOf('food') - 100);
    await until(() => expect(active()).toEqual(['rooms']));
    await scrollTo(topOf('food'));
    await until(() => expect(active()).toEqual(['food']));
    expect(el('output').textContent).toBe('food');
    expect(page.host.seen).toEqual(['rooms', 'suites', 'rooms', 'food']);
    // The last ones are too short to come to the top.
    await scrollTo(5000);
    await until(() => expect(active()).toEqual(['contact']));
    await scrollTo(0);
    await until(() => expect(active()).toEqual(['rooms']));
  });

  it('counts a section from a line below the top', async () => {
    const page = await Page.open(Host, (host) => host.topMargin.set('50px'));
    await scrollTo(topOf('food') - 55);
    await until(() => expect(active()).toEqual(['rooms']));
    await scrollTo(topOf('food') - 45);
    await until(() => expect(active()).toEqual(['food']));
    page.host.topMargin.set('10%');
    await page.settle();
    expect(active()).toEqual(['rooms']);
  });

  it('goes to a section, with the focus', async () => {
    const page = await Page.open(Host);
    await page.click(link('food'));
    await until(() => expect(active()).toEqual(['food']));
    expect(document.activeElement).toBe(el('#food'));
    expect(location.hash).toBe('');
    expect(el('#pane').scrollTop).toBeGreaterThan(550);
  });

  it('marks the link that was clicked, although its section cannot come to the top', async () => {
    const page = await Page.open(Host);
    await page.click(link('spa'));
    await until(() => expect(el('#pane').scrollTop).toBeGreaterThan(700));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(active()).toEqual(['spa']);
    expect(page.host.seen).toEqual(['rooms', 'spa']);
    await scrollTo(topOf('food'));
    await until(() => expect(active()).toEqual(['food']));
  });

  it('does not mind what scrolls elsewhere', async () => {
    const page = await Page.open(Host);
    await page.click(link('spa'));
    await until(() => expect(el('#pane').scrollTop).toBeGreaterThan(0));
    await new Promise((resolve) => setTimeout(resolve, 300));
    el('#other').scrollTop = 30;
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(active()).toEqual(['spa']);
  });

  it('stays with the clicked link when there is nothing to scroll', async () => {
    const page = await Page.open(Host, (host) => host.paneHeight.set(2000));
    await page.click(link('food'));
    expect(active()).toEqual(['food']);
  });

  // The second scrolls sideways only, but then its `overflow-y` says `auto` too.
  it.each(['', 'overflow-x-hidden'])('works with the page itself, class "%s"', async (name) => {
    document.documentElement.style.height = 'auto';
    const page = await Page.open(Host, (host) => {
      host.paneClass.set(name);
      host.paneHeight.set(null);
      host.foodHeight.set(3000);
    });
    expect(active()).toEqual(['rooms']);
    scrollPage(el('#food').getBoundingClientRect().top + scrollY + 10);
    await until(() => expect(active()).toEqual(['food']));
    scrollPage(100_000);
    await until(() => expect(active()).toEqual(['contact']));
    expect(page.host.seen).toEqual(['rooms', 'food', 'contact']);
  });

  it('knows sections and links that come and go', async () => {
    const page = await Page.open(Host, (host) => {
      host.hasFood.set(false);
      host.ids.set(['rooms', 'food']);
    });
    await scrollTo(5000);
    await until(() => expect(active()).toEqual(['rooms']));
    page.host.hasFood.set(true);
    await page.settle();
    await scrollTo(topOf('food'));
    await until(() => expect(active()).toEqual(['food']));
    page.host.ids.set(['rooms', 'suites']);
    await page.settle();
    expect(active()).toEqual(['rooms']);
    await scrollTo(topOf('suites'));
    expect(active()).toEqual(['suites']);
    // A hidden one is nowhere, not at the top.
    page.host.isHidden.set(true);
    await scrollTo(0);
    await page.click('button');
    expect(active()).toEqual(['rooms']);
    page.host.ids.set([]);
    await page.settle();
    expect(active()).toEqual([]);
    expect(el('output').textContent).toBe('');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await Page.open(Host);
    await expectAccessible();
  });
});
