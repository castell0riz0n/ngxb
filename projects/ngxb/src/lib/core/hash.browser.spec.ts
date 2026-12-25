import { Component, signal } from '@angular/core';
import { BsCollapse } from '@whiteink/ngxb/collapse';
import { BsTab, BsTabList, BsTabPanel } from '@whiteink/ngxb/tab';
import { el, Page } from '../../../testing/dom';

@Component({
  imports: [BsCollapse, BsTab, BsTabList, BsTabPanel],
  template: `
    <div class="nav" bsTabList #tabs="bsTabList">
      <button bsTab="one">One</button>
      <button bsTab="two">Two</button>
      <button bsTab="off" disabled>Off</button>
      <button bsTab="plain">Plain</button>
    </div>
    <div style="height: 3000px"></div>
    <div id="one" bsTabPanel="one" [tabList]="tabs" hash>One</div>
    <div id="dø" bsTabPanel="two" [tabList]="tabs" hash>Two</div>
    <div id="off" bsTabPanel="off" [tabList]="tabs" hash>Off</div>
    <div id="plain" bsTabPanel="plain" [tabList]="tabs">Plain</div>
    <div id="more" bsCollapse hash [(open)]="open"><p>More</p></div>
    <div id="deaf" bsCollapse #deaf="bsCollapse"><p>Deaf</p></div>
    <span id="state">{{ tabs.current() }} {{ open() }} {{ deaf.open() }}</span>
  `,
})
class Host {
  readonly open = signal(false);
}

const state = () => el('#state').textContent;
const isInView = (id: string) => {
  const { top, height } = document.getElementById(id)!.getBoundingClientRect();
  return height > 0 && top >= 0 && top < innerHeight;
};
const goTo = (hash: string) =>
  history.replaceState(null, '', location.pathname + location.search + hash);

describe('hash', () => {
  beforeEach(() => scrollTo(0, 0));
  afterEach(() => goTo(''));

  it('shows the tab that the address names at the start, and scrolls there', async () => {
    goTo('#d%C3%B8');
    await Page.open(Host);
    expect(state()).toBe('two false false');
    await vi.waitFor(() => expect(isInView('dø')).toBe(true));
  });

  it('follows the address later, for a collapse too', async () => {
    const page = await Page.open(Host);
    location.hash = 'dø';
    await vi.waitFor(() => expect(state()).toBe('two false false'));
    location.hash = 'more';
    await vi.waitFor(() => expect(state()).toBe('two true false'));
    await vi.waitFor(() => expect(isInView('more')).toBe(true));
    page.host.open.set(false);
    location.hash = '';
    await page.settle();
    expect(state()).toBe('two false false');
  });

  it('follows a router, which changes the address without a hashchange', async (context) => {
    if (!('navigation' in window)) context.skip();
    await Page.open(Host);
    goTo('#more');
    await vi.waitFor(() => expect(state()).toBe('one true false'));
  });

  it('stays closed when something else in the address changes', async () => {
    goTo('#more');
    const page = await Page.open(Host);
    expect(state()).toBe('one true false');
    page.host.open.set(false);
    await page.settle();
    history.pushState({ some: 'state' }, '', '?page=2#more');
    await new Promise((resolve) => setTimeout(resolve, 30));
    await page.settle();
    expect(state()).toBe('one false false');
    history.replaceState(null, '', location.pathname);
  });

  it('opens nothing without hash, or for a disabled tab', async () => {
    goTo('#deaf');
    const page = await Page.open(Host);
    for (const id of ['plain', 'off', '%E0%A4%A']) {
      location.hash = id;
      await new Promise((resolve) => setTimeout(resolve, 30));
      await page.settle();
    }
    expect(state()).toBe('one false false');
  });
});
