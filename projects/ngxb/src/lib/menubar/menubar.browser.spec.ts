import { Component, signal } from '@angular/core';
import { page as browserPage, userEvent } from 'vitest/browser';
import { BsDialog } from '@whiteink/ngxb/dialog';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsMenubar, BsMenubarItem, BsMenubarMenu } from './public-api';

const BAR = `
  <div [dir]="dir()">
    <div id="bar" bsMenubar aria-label="Program">
      <div>
        <button id="file" [bsMenubarItem]="fileMenu">File</button>
        <div id="file-menu" bsMenubarMenu #fileMenu="bsMenubarMenu">
          <button id="new" bsMenubarItem (click)="log.push('new')">New</button>
          <button id="open" bsMenubarItem disabled (click)="log.push('open')">Open</button>
          <hr class="menu-divider" />
          <div class="submenu">
            <button id="share" [bsMenubarItem]="shareMenu">Share</button>
            <div id="share-menu" bsMenubarMenu #shareMenu="bsMenubarMenu">
              <button id="mail" bsMenubarItem (click)="log.push('mail')">Mail</button>
              <button id="link" bsMenubarItem>Link</button>
            </div>
          </div>
          <a id="exit" bsMenubarItem href="#exit">Exit</a>
        </div>
      </div>
      <div>
        <button id="view" [bsMenubarItem]="viewMenu">View</button>
        <div id="view-menu" bsMenubarMenu #viewMenu="bsMenubarMenu">
          <button
            id="ruler"
            bsMenubarItem
            aria-keyshortcuts="Control+R"
            [checked]="ruler()"
            (click)="ruler.set(!ruler())"
          >
            Ruler <span class="menu-item-check">x</span>
          </button>
          <button id="small" bsMenubarItem role="menuitemradio" [checked]="true">Small</button>
        </div>
      </div>
      <button id="help" bsMenubarItem (click)="log.push('help')">Help</button>
    </div>
  </div>
`;

class State {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly ruler = signal(false);
  readonly log: string[] = [];
}

const IMPORTS = [BsMenubar, BsMenubarItem, BsMenubarMenu];

@Component({
  imports: IMPORTS,
  template: `<h1>Text</h1>
    ${BAR}
    <p id="text">Text</p>`,
})
class Host extends State {}

@Component({
  imports: [...IMPORTS, BsDialog],
  template: `<dialog id="dialog" bsDialog aria-label="Text" [open]="true">${BAR}</dialog>`,
})
class DialogHost extends State {}

/** One key at a time, each drawn before the next. */
const press = async (page: Page<unknown>, keys: string) => {
  for (const key of keys.match(/\{[^}]+\}|./g)!) await page.press(key);
};
const focused = () => document.activeElement?.id;
const isOpen = (selector: string) => {
  const menu = el(selector);
  return menu.classList.contains('show') && menu.getBoundingClientRect().height > 0;
};

describe('[bsMenubar]', () => {
  afterEach(async () => {
    document.documentElement.removeAttribute('data-bs-theme');
    history.replaceState(null, '', location.pathname + location.search);
    await browserPage.viewport(1280, 800);
  });

  it("has Bootstrap's classes and the right roles", async () => {
    const page = await Page.open(Host);
    expect([el('#bar').className, el('#bar').role]).toEqual(['nav', 'menubar']);
    expect([el('#file').className, el('#file').role]).toEqual(['nav-link', 'menuitem']);
    expect([el('#file-menu').className, el('#file-menu').role]).toEqual(['menu', 'menu']);
    expect([el('#new').className, el('#new').role]).toEqual(['menu-item', 'menuitem']);
    expect(el('#open').className).toBe('menu-item disabled');
    expect(el('#file').ariaExpanded).toBe('false');
    expect(el('#file').getAttribute('aria-controls')).toBe('file-menu');
    await page.click('#file');
    expect(el('#file').ariaExpanded).toBe('true');
    expect(el('#file').classList).toContain('show');
    expect(el('#file-menu').matches(':popover-open')).toBe(true);
  });

  it('opens below its button with a click, and closes with the next one or outside', async () => {
    const page = await Page.open(Host);
    await page.click('#file');
    expect(isOpen('#file-menu')).toBe(true);
    const button = el('#file').getBoundingClientRect();
    const menu = el('#file-menu').getBoundingClientRect();
    expect(menu.top).toBeGreaterThanOrEqual(button.bottom);
    await page.click('#file');
    expect(isOpen('#file-menu')).toBe(false);
    await page.click('#file');
    await page.click('#text');
    expect(isOpen('#file-menu')).toBe(false);
    await vi.waitFor(() => expect(el('#file-menu').matches(':popover-open')).toBe(false));
  });

  it.each(['ltr', 'rtl'] as const)('moves along the bar in %s', async (dir) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    const [next, previous] =
      dir === 'ltr' ? ['{ArrowRight}', '{ArrowLeft}'] : ['{ArrowLeft}', '{ArrowRight}'];
    await press(page, '{Tab}');
    expect(focused()).toBe('file');
    await press(page, next);
    expect(focused()).toBe('view');
    await press(page, '{ArrowDown}');
    expect(focused()).toBe('ruler');
    await press(page, previous);
    expect(focused()).toBe('new');
    expect([isOpen('#file-menu'), isOpen('#view-menu')]).toEqual([true, false]);
    await press(page, '{Escape}');
    expect(focused()).toBe('file');
    await press(page, previous);
    expect(focused()).toBe('help');
  });

  it.each(['ltr', 'rtl'] as const)('goes into a submenu and back in %s', async (dir) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    const [into, back] =
      dir === 'ltr' ? ['{ArrowRight}', '{ArrowLeft}'] : ['{ArrowLeft}', '{ArrowRight}'];
    el('#file').focus();
    await press(page, '{ArrowDown}');
    expect(focused()).toBe('new');
    await press(page, '{ArrowDown}{ArrowDown}');
    expect(focused()).toBe('share');
    await press(page, into);
    expect(focused()).toBe('mail');
    // They may still grow.
    await vi.waitFor(() => {
      const parent = el('#file-menu').getBoundingClientRect();
      const child = el('#share-menu').getBoundingClientRect();
      if (dir === 'ltr') expect(child.left).toBeGreaterThan(parent.right - 10);
      else expect(child.right).toBeLessThan(parent.left + 10);
    });
    await press(page, back);
    expect(focused()).toBe('share');
    expect([isOpen('#file-menu'), isOpen('#share-menu')]).toEqual([true, false]);
    await press(page, into + into);
    expect(focused()).toBe('ruler');
    expect([isOpen('#file-menu'), isOpen('#share-menu')]).toEqual([false, false]);
  });

  it('keeps the focus while the mouse only lies there, until it moves', async () => {
    const page = await Page.open(Host);
    // Safari says so when something opens under it.
    const send = (type: string) =>
      el('#new').dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 9, clientY: 9 }));
    el('#file').focus();
    await press(page, '{ArrowUp}');
    expect(focused()).toBe('exit');
    send('mouseover');
    await page.settle();
    expect(focused()).toBe('exit');
    send('mousemove');
    await page.settle();
    expect(focused()).toBe('new');
    el('#exit').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await page.settle();
    expect(focused()).toBe('exit');
  });

  it('chooses with the keyboard and the mouse alike, once', async () => {
    const page = await Page.open(Host);
    const { log } = page.host;
    el('#file').focus();
    await press(page, '{Enter}{Enter}');
    expect(log).toEqual(['new']);
    expect(isOpen('#file-menu')).toBe(false);
    expect(focused()).toBe('file');
    await press(page, '{ArrowDown} ');
    expect(log).toEqual(['new', 'new']);
    await page.click('#file');
    await page.click('#new');
    expect(log).toEqual(['new', 'new', 'new']);
    await press(page, '{ArrowUp}{ArrowUp}{ArrowRight}{Enter}');
    expect(log).toEqual(['new', 'new', 'new', 'mail']);
    expect(isOpen('#file-menu')).toBe(false);
  });

  it('follows a link with the keyboard', async () => {
    const page = await Page.open(Host);
    el('#file').focus();
    await press(page, '{ArrowUp}{Enter}');
    expect(location.hash).toBe('#exit');
  });

  it('presses an item of the bar without a menu', async () => {
    const page = await Page.open(Host);
    await page.click('#help');
    expect(page.host.log).toEqual(['help']);
    await press(page, '{Enter}');
    await press(page, ' ');
    expect(page.host.log).toEqual(['help', 'help', 'help']);
  });

  it('does nothing for a disabled item', async () => {
    const page = await Page.open(Host);
    el('#file').focus();
    await press(page, '{ArrowDown}{ArrowDown}');
    expect(focused()).toBe('open');
    await press(page, '{Enter}');
    el('#open').click();
    expect(page.host.log).toEqual([]);
    expect(isOpen('#file-menu')).toBe(true);
  });

  it('says what is checked', async () => {
    const page = await Page.open(Host);
    expect([el('#ruler').role, el('#ruler').ariaChecked]).toEqual(['menuitemcheckbox', 'false']);
    expect([el('#small').role, el('#small').ariaChecked]).toEqual(['menuitemradio', 'true']);
    expect(el('#small').classList).toContain('selected');
    expect(el('#new').ariaChecked).toBeNull();
    el('#view').focus();
    await press(page, '{ArrowDown}{Enter}');
    expect(el('#ruler').ariaChecked).toBe('true');
    expect(getComputedStyle(el('#ruler .menu-item-check')).visibility).toBe('visible');
  });

  it('goes to what is typed', async () => {
    const page = await Page.open(Host);
    el('#file').focus();
    await press(page, 'h');
    expect(focused()).toBe('help');
    await press(page, '{ArrowRight}{ArrowDown}e');
    expect(focused()).toBe('exit');
  });

  it('opens submenus under the mouse', async () => {
    const page = await Page.open(Host);
    await page.click('#file');
    await userEvent.hover(el('#share'));
    await vi.waitFor(() => expect(isOpen('#share-menu')).toBe(true));
    await userEvent.hover(el('#mail'));
    await userEvent.hover(el('#new'));
    await vi.waitFor(() => expect(isOpen('#share-menu')).toBe(false));
    await userEvent.hover(el('#view'));
    await page.settle();
    expect([isOpen('#file-menu'), isOpen('#view-menu')]).toEqual([false, true]);
  });

  it('shows a submenu in place of its parent on small windows, with a way back', async () => {
    await browserPage.viewport(400, 700);
    const page = await Page.open(Host);
    await page.click('#file');
    await page.click('#share');
    expect(isOpen('#share-menu')).toBe(true);
    expect(el('#new').checkVisibility()).toBe(false);
    expect(focused()).toBe('mail');
    // Away from the parent, whose items take focus when the mouse is over them.
    await userEvent.hover(el('#text'));
    el('#share-menu .menu-back .menu-item').focus();
    await press(page, '{Enter}');
    expect(isOpen('#share-menu')).toBe(false);
    expect(el('#new').checkVisibility()).toBe(true);
    expect(focused()).toBe('share');
    expect(page.host.log).toEqual([]);
  });

  it('keeps the dialog around it open on Escape', async () => {
    const page = await Page.open(DialogHost);
    await page.click('#file');
    await press(page, '{Escape}');
    expect(isOpen('#file-menu')).toBe(false);
    expect(el('#dialog').matches(':modal')).toBe(true);
    await press(page, '{Escape}');
    await vi.waitFor(() => expect(el('#dialog').matches(':modal')).toBe(false));
  });

  it('gets a submenu later', async () => {
    @Component({
      imports: IMPORTS,
      template: `
        <div bsMenubar>
          <div>
            <button id="file" [bsMenubarItem]="fileMenu">File</button>
            <div id="file-menu" bsMenubarMenu #fileMenu="bsMenubarMenu">
              <div class="submenu">
                <button id="share" [bsMenubarItem]="allowed() ? shareMenu : undefined">
                  Share
                </button>
                <div id="share-menu" bsMenubarMenu #shareMenu="bsMenubarMenu">
                  <button id="mail" bsMenubarItem>Mail</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `,
    })
    class Later {
      readonly allowed = signal(false);
    }
    const error = vi.spyOn(console, 'error');
    onTestFinished(() => error.mockRestore());
    const page = await Page.open(Later);
    expect(error).not.toHaveBeenCalled();
    page.host.allowed.set(true);
    await page.settle();
    el('#file').focus();
    await press(page, '{Enter}{ArrowRight}');
    expect(isOpen('#share-menu')).toBe(true);
    expect(document.querySelectorAll('#share-menu .menu-back')).toHaveLength(1);
    expect(document.querySelectorAll('#file-menu > .menu-back')).toHaveLength(0);
  });

  it('leaves nothing behind when it goes', async () => {
    const page = await Page.open(Host);
    await page.click('#file');
    page.fixture.destroy();
    await page.click(document.body);
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(Host);
    await page.click('#file');
    await userEvent.hover(el('#share'));
    await vi.waitFor(() => expect(isOpen('#share-menu')).toBe(true));
    await expectAccessible();
  });
});
