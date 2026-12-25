import { Component, signal } from '@angular/core';
import { BsButtonToggle } from '@whiteink/ngxb/button';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsToolbar, BsToolbarGroup, BsToolbarWidget } from './public-api';

@Component({
  imports: [BsButtonToggle, BsToolbar, BsToolbarGroup, BsToolbarWidget],
  template: `
    <h1>Text</h1>
    <form (submit)="log.push('submit'); $event.preventDefault()">
      <div [dir]="dir()">
        <div
          id="bar"
          bsToolbar
          aria-label="Format"
          [orientation]="orientation()"
          [wrap]="wrap()"
          [disabled]="off()"
          [softDisabled]="soft()"
        >
          <div id="style" bsToolbarGroup aria-label="Style" [disabled]="groupOff()">
            <button class="btn-outline" id="bold" bsToolbarWidget bsButtonToggle>Bold</button>
            <button class="btn-outline" id="italic" bsToolbarWidget (click)="log.push('italic')">
              Italic
            </button>
          </div>
          <button
            class="btn-outline"
            id="undo"
            bsToolbarWidget
            [disabled]="undoOff()"
            (click)="log.push('undo')"
          >
            Undo
          </button>
          <button class="btn-outline" bsToolbarWidget>Redo</button>
        </div>
      </div>
      <button class="btn-outline" type="button" id="after">After</button>
    </form>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl' | 'auto'>('ltr');
  readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
  readonly wrap = signal(true);
  readonly soft = signal(true);
  readonly off = signal(false);
  readonly groupOff = signal(false);
  readonly undoOff = signal(false);
  readonly log: string[] = [];
}

const focused = () => document.activeElement?.textContent.trim();

describe('[bsToolbar]', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-bs-theme');
    document.documentElement.removeAttribute('dir');
  });

  it("has Bootstrap's classes and the right roles", async () => {
    const page = await Page.open(Host);
    expect(el('#bar').className).toBe('btn-toolbar');
    expect(el('#bar').role).toBe('toolbar');
    expect(el('#bar').ariaOrientation).toBe('horizontal');
    expect(el('#style').className).toBe('btn-group');
    expect(el('#style').role).toBe('group');
    page.host.orientation.set('vertical');
    await page.settle();
    expect(getComputedStyle(el('#bar')).flexDirection).toBe('column');
    expect(el('#style').className).toBe('btn-group-vertical');
  });

  it('is one stop of the Tab key, and comes back to where it was', async () => {
    const page = await Page.open(Host);
    await page.press('{Tab}');
    expect(focused()).toBe('Bold');
    await page.press('{ArrowRight}{Tab}');
    expect(focused()).toBe('After');
    await page.press('{Shift>}{Tab}{/Shift}');
    expect(focused()).toBe('Italic');
  });

  it.each(['ltr', 'rtl'] as const)('moves with the arrows in %s', async (dir) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    const [next, previous] =
      dir === 'ltr' ? ['{ArrowRight}', '{ArrowLeft}'] : ['{ArrowLeft}', '{ArrowRight}'];
    el('#bold').focus();
    await page.press(next + next);
    expect(focused()).toBe('Undo');
    await page.press(previous);
    expect(focused()).toBe('Italic');
    await page.press('{End}');
    expect(focused()).toBe('Redo');
    await page.press(next);
    expect(focused()).toBe('Bold');
    await page.press(previous + '{Home}');
    expect(focused()).toBe('Bold');
  });

  it('follows a page that turns around, and a part of it that does', async () => {
    const page = await Page.open(Host);
    el('#bold').focus();
    await page.press('{ArrowRight}');
    expect(focused()).toBe('Italic');
    page.host.dir.set('rtl');
    await page.settle();
    await page.press('{ArrowRight}');
    expect(focused()).toBe('Bold');
    el('[dir]').removeAttribute('dir');
    document.documentElement.dir = 'rtl';
    await page.press('{ArrowLeft}');
    expect(focused()).toBe('Italic');
  });

  it('moves up and down when it stands', async () => {
    const page = await Page.open(Host, (host) => host.orientation.set('vertical'));
    el('#bold').focus();
    await page.press('{ArrowDown}');
    expect(focused()).toBe('Italic');
    await page.press('{ArrowUp}');
    expect(focused()).toBe('Bold');
  });

  it('stops at the ends without wrap', async () => {
    const page = await Page.open(Host, (host) => host.wrap.set(false));
    el('#bold').focus();
    await page.press('{ArrowLeft}');
    expect(focused()).toBe('Bold');
  });

  it('works with a toggle, and does not submit a form', async () => {
    const page = await Page.open(Host);
    el('#bold').focus();
    await page.press('{Enter}');
    expect(el('#bold').ariaPressed).toBe('true');
    await page.click('#italic');
    expect(page.host.log).toEqual(['italic']);
  });

  it('keeps a disabled button in reach, but does nothing on a press', async () => {
    const page = await Page.open(Host, (host) => host.undoOff.set(true));
    el('#italic').focus();
    await page.press('{ArrowRight}');
    expect(focused()).toBe('Undo');
    expect(el('#undo').ariaDisabled).toBe('true');
    expect(el('#undo').classList).toContain('disabled');
    await page.press('{Enter}');
    el('#undo').click();
    expect(page.host.log).toEqual([]);
    page.host.undoOff.set(false);
    await page.settle();
    await page.press('{Enter}');
    expect(page.host.log).toEqual(['undo']);
  });

  it('skips a disabled button without softDisabled', async () => {
    const page = await Page.open(Host, (host) => {
      host.undoOff.set(true);
      host.soft.set(false);
    });
    el('#italic').focus();
    await page.press('{ArrowRight}');
    expect(focused()).toBe('Redo');
    expect(el<HTMLButtonElement>('#undo').disabled).toBe(true);
  });

  it.each(['groupOff', 'off'] as const)('disables what is in it with %s', async (input) => {
    const page = await Page.open(Host, (host) => host[input].set(true));
    expect(el('#italic').classList).toContain('disabled');
    el('#italic').click();
    expect(page.host.log).toEqual([]);
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    await Page.open(Host);
    await expectAccessible();
  });
});
