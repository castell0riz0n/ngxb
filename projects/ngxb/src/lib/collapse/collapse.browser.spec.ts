import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsCollapse, BsCollapseToggle } from './public-api';

@Component({
  imports: [BsCollapse, BsCollapseToggle],
  template: `
    <h1>Trips</h1>
    <button id="toggle" class="btn-outline" tabindex="0" [bsCollapseToggle]="details">More</button>
    <a id="link" href="#elsewhere" style="color: inherit" [bsCollapseToggle]="details">More</a>
    <div
      bsCollapse
      #details="bsCollapse"
      class="mine"
      [(open)]="open"
      [horizontal]="horizontal()"
      (shown)="log.push('shown')"
      (hidden)="log.push('hidden')"
    >
      <div style="width: 200px; height: 100px">Contents</div>
    </div>
    <div id="own" bsCollapse #own="bsCollapse">Own id</div>
    <button id="second" class="btn-outline" tabindex="0" [bsCollapseToggle]="own">Second</button>
  `,
})
class Host {
  readonly open = signal(false);
  readonly horizontal = signal(false);
  readonly log: string[] = [];
}

const contents = () => el('.mine');
const isDrawn = () => contents().getClientRects().length > 0;

describe('[bsCollapse]', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('opens and closes with its button', async () => {
    const page = await Page.open(Host);
    expect(isDrawn()).toBe(false);
    expect(page.host.log).toEqual([]);
    await page.click('#toggle');
    expect(page.host.open()).toBe(true);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    expect(contents().offsetHeight).toBe(100);
    await page.click('#toggle');
    expect(page.host.open()).toBe(false);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown', 'hidden']));
    expect(isDrawn()).toBe(false);
  });

  it('tells screen readers what the button does', async () => {
    const page = await Page.open(Host);
    const button = el('#toggle');
    expect(contents().id).not.toBe('');
    expect(button.getAttribute('aria-controls')).toBe(contents().id);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    page.host.open.set(true);
    await page.settle();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(el('#link').getAttribute('aria-expanded')).toBe('true');
    expect(el('#second').getAttribute('aria-controls')).toBe('own');
  });

  it('does not follow the address of a link', async () => {
    const page = await Page.open(Host);
    await page.click('#link');
    expect(page.host.open()).toBe(true);
    expect(location.hash).not.toBe('#elsewhere');
  });

  it('keeps an id that is bound, and works with a checkbox', async () => {
    @Component({
      imports: [BsCollapse, BsCollapseToggle],
      template: `<input type="checkbox" aria-label="More" [bsCollapseToggle]="details" />
        <div bsCollapse #details="bsCollapse" class="mine" [id]="id()">Contents</div>`,
    })
    class Bound {
      readonly id = signal('one');
    }
    const page = await Page.open(Bound);
    const box = el<HTMLInputElement>('input');
    expect(contents().id).toBe('one');
    page.host.id.set('two');
    await page.settle();
    expect(contents().id).toBe('two');
    expect(box.getAttribute('aria-controls')).toBe('two');
    await page.click(box);
    expect(box.checked).toBe(true);
    expect(isDrawn()).toBe(true);
  });

  it('says nothing about how it starts', async () => {
    const page = await Page.open(Host, (host) => host.open.set(true));
    // Bootstrap also slides what is open from the start.
    await vi.waitFor(() => expect(contents().offsetHeight).toBe(100));
    expect(page.host.log).toEqual([]);
  });

  it('only tells of the last of quick changes', async () => {
    const page = await Page.open(Host);
    for (const open of [true, false, true]) {
      page.host.open.set(open);
      await page.settle();
    }
    await vi.waitFor(() => expect(page.host.log).toContain('shown'));
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(page.host.log.at(-1)).toBe('shown');
    expect(isDrawn()).toBe(true);
    // One that had time to finish may have told so: a browser that cannot slide is done at once.
    expect(page.host.log.length).toBeLessThanOrEqual(3);
  });

  it('slides sideways when it is horizontal', async () => {
    const page = await Page.open(Host, (host) => host.horizontal.set(true));
    expect(contents().classList.contains('collapse-horizontal')).toBe(true);
    await page.click('#toggle');
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    expect(contents().offsetWidth).toBe(200);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    const page = await Page.open(Host);
    await page.click('#toggle');
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    await expectAccessible();
  });

  it('only uses classes that Bootstrap has', () => {
    expect(styledClasses(/^collaps/)).toEqual([
      'collapse',
      'collapse-horizontal',
      'collapse-instant',
    ]);
  });
});
