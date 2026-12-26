import { Component, signal } from '@angular/core';
import { provideBsConfig } from '@whiteink/ngxb';
import { TestBed } from '@angular/core/testing';
import { page as window_, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, parkMouse } from '../../../testing/dom';
import { BsCommand, BsCommandItem, BsCommandPalette } from './public-api';

@Component({
  imports: [BsCommandPalette],
  template: `
    <div [dir]="dir()">
      <button id="before" class="btn-outline">Before</button>
      <bs-command
        #palette="bsCommand"
        [commands]="commands()"
        [shortcut]="shortcut()"
        [loading]="loading()"
        [filtered]="filtered()"
        [(open)]="open"
        [(query)]="query"
        (run)="log.push('run ' + $event.id)"
      />
      <kbd>{{ palette.shortcutLabel() }}</kbd>
      <dialog id="other"><button>OK</button></dialog>
    </div>
  `,
})
class Host {
  readonly log: string[] = [];
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly shortcut = signal<string | undefined>(undefined);
  readonly loading = signal(false);
  readonly filtered = signal(false);
  readonly open = signal(false);
  readonly query = signal('');
  readonly commands = signal<BsCommand[]>([
    { id: 'berths', label: 'Berth plan', group: 'Pages', keywords: ['Schiffe'], hint: 'G B' },
    { id: 'cargo', label: 'Cargo', group: 'Pages', disabled: true },
    { id: 'cafe', label: 'Café menu', group: 'Pages', iconClass: 'bi bi-cup' },
    { id: 'print', label: 'Print the plan', action: () => this.log.push('action print') },
  ]);
}

@Component({
  imports: [BsCommandItem, BsCommandPalette],
  template: `
    <bs-command [commands]="commands" [open]="true" [query]="'e'">
      <ng-template bsCommandItem let-command let-active="active" let-query="query">
        <span>{{ command.label }}, {{ query }}{{ active ? ', active' : '' }}</span>
      </ng-template>
    </bs-command>
  `,
})
class OwnRows {
  readonly commands: BsCommand[] = [
    { id: '1', label: 'One' },
    { id: '2', label: 'Three' },
  ];
}

const field = () => el<HTMLInputElement>('bs-command input');
const dialog = () => el<HTMLDialogElement>('bs-command dialog');
const rows = () => [...document.querySelectorAll<HTMLElement>('bs-command [role=option]')];
const names = () =>
  rows().map((row) => row.querySelector('[bshighlight], span')!.textContent!.trim());
const active = () => document.getElementById(field().getAttribute('aria-activedescendant') ?? '');
const status = () => el('bs-command [role=status]').textContent;
const press = (key: string, init: KeyboardEventInit = {}, target: Element = document.body) =>
  !target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );

async function opened(setup?: (host: Host) => void) {
  const page = await Page.open(Host, setup);
  el('#before').focus();
  page.host.open.set(true);
  await page.settle();
  await vi.waitFor(() => expect(document.activeElement).toBe(field()));
  return page;
}

describe('bs-command', () => {
  beforeEach(parkMouse);
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('data-bs-theme');
  });

  it('opens and closes with its shortcut, and gives the focus back', async () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Win32');
    const page = await Page.open(Host);
    expect(rows()).toEqual([]);
    expect(el('kbd').textContent).toBe('Ctrl+K');
    el('#before').focus();
    expect(press('k')).toBe(false);
    expect(press('k', { ctrlKey: true })).toBe(true);
    await page.settle();
    expect(page.host.open()).toBe(true);
    await vi.waitFor(() => expect(document.activeElement).toBe(field()));
    expect(rows().length).toBe(4);
    expect(press('k', { ctrlKey: true }, field())).toBe(true);
    await vi.waitFor(() => expect(document.activeElement).toBe(el('#before')));
    await page.settle();
    expect(rows()).toEqual([]);
  });

  it('is ⌘K on a Mac, any other shortcut, or none', async () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    const page = await Page.open(Host);
    expect(el('kbd').textContent).toBe('⌘K');
    expect(press('k', { ctrlKey: true })).toBe(false);
    page.host.shortcut.set('/');
    await page.settle();
    expect(press('k', { metaKey: true })).toBe(false);
    expect(press('/')).toBe(true);
    page.host.open.set(false);
    page.host.shortcut.set('');
    await page.settle();
    expect(press('/')).toBe(false);
  });

  it('takes the shortcut from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ command: { shortcut: '.', labels: { title: 'Befehle' } } })],
    });
    const page = await Page.open(Host);
    expect(press('.')).toBe(true);
    await page.settle();
    expect(dialog().getAttribute('aria-label')).toBe('Befehle');
  });

  it('stays away while another dialog is open', async () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Win32');
    const page = await Page.open(Host);
    el<HTMLDialogElement>('#other').showModal();
    expect(press('k', { ctrlKey: true })).toBe(false);
    expect(page.host.open()).toBe(false);
    el<HTMLDialogElement>('#other').close();
  });

  it('finds words in the name and the keywords, in any order and without accents', async () => {
    const page = await opened();
    const find = async (text: string) => {
      page.host.query.set(text);
      await page.settle();
      return names();
    };
    expect(await find('cafe')).toEqual(['Café menu']);
    expect(document.querySelectorAll('bs-command [role=group]').length).toBe(1);
    // One without a heading stands above those with one.
    expect(await find('plan')).toEqual(['Print the plan', 'Berth plan']);
    expect(await find('plan ber')).toEqual(['Berth plan']);
    expect(await find('schiff')).toEqual(['Berth plan']);
    // Those that begin with it come first.
    expect(await find('c')).toEqual(['Cargo', 'Café menu', 'Berth plan']);
    page.host.filtered.set(true);
    expect(await find('nothing like this')).toHaveLength(4);
  });

  it('tells how many there are, or that there are none', async () => {
    const page = await opened();
    expect(status()).toBe('');
    await page.press('plan');
    expect(page.host.query()).toBe('plan');
    expect(status()).toBe('2 results');
    await page.press('xyz');
    expect(status()).toBe('Nothing found');
    expect(active()).toBeNull();
    await page.press('{Enter}');
    expect(page.host.log).toEqual([]);
    page.host.loading.set(true);
    await page.settle();
    expect(status()).toBe('Loading…');
  });

  it('goes through them with the arrow keys, round the ends and past what cannot be used', async () => {
    const page = await opened();
    const at = () => active()?.textContent?.trim();
    expect(at()).toBe('Print the plan');
    await page.press('{ArrowDown}');
    expect(at()).toContain('Berth plan');
    await page.press('{ArrowDown}');
    expect(at()).toBe('Café menu');
    await page.press('{ArrowDown}');
    expect(at()).toBe('Print the plan');
    await page.press('{ArrowUp}');
    expect(at()).toBe('Café menu');
    await page.press('{PageUp}');
    expect(at()).toBe('Print the plan');
    await page.press('{PageDown}');
    expect(at()).toBe('Café menu');
    expect(rows().filter((row) => row.ariaSelected === 'true')).toEqual([active()]);
    // More of them arrive.
    page.host.commands.update((all) => [{ id: 'new', label: 'New' }, ...all]);
    await page.settle();
    expect(at()).toBe('Café menu');
  });

  it('runs one with Enter or a click, and closes', async () => {
    const page = await opened();
    await page.press('print{Enter}{Enter}');
    expect(page.host.log).toEqual(['run print', 'action print']);
    expect(page.host.open()).toBe(false);
    await vi.waitFor(() => expect(dialog().open).toBe(false));
    expect(page.host.query()).toBe('');
    expect(document.activeElement).toBe(el('#before'));

    page.host.open.set(true);
    await page.settle();
    // It cannot be used.
    rows()[2].click();
    expect(page.host.open()).toBe(true);
    await page.click(rows()[3]);
    expect(page.host.log.at(-1)).toBe('run cafe');
    expect(page.host.open()).toBe(false);
  });

  it('draws rows of your own', async () => {
    await Page.open(OwnRows);
    expect(rows().map((row) => row.textContent?.trim())).toEqual(['One, e, active', 'Three, e']);
  });

  it('closes with Escape, and keeps the focus in the field until then', async () => {
    const page = await opened();
    await userEvent.click(el('bs-command .menu-header'));
    expect(document.activeElement).toBe(field());
    await page.press('{Escape}');
    expect(page.host.open()).toBe(false);
    await vi.waitFor(() => expect(document.activeElement).toBe(el('#before')));
  });

  it('keeps what is chosen in view, below the field', async () => {
    await window_.viewport(500, 500);
    const page = await opened((host) =>
      host.commands.set(
        Array.from({ length: 60 }, (_, index) => ({ id: `${index}`, label: `Number ${index}` })),
      ),
    );
    await page.press('{ArrowUp}');
    const row = active()!.getBoundingClientRect();
    const box = dialog().getBoundingClientRect();
    expect(active()!.textContent).toContain('59');
    expect(row.bottom).toBeLessThanOrEqual(box.bottom);
    expect(field().getBoundingClientRect().top).toBeGreaterThanOrEqual(box.top);
    expect(box.bottom).toBeLessThan(500);
    await window_.viewport(1280, 720);
  });

  for (const theme of ['light', 'dark']) {
    for (const dir of ['ltr', 'rtl'] as const) {
      it(`is accessible in ${theme}, ${dir}`, async () => {
        document.documentElement.setAttribute('data-bs-theme', theme);
        const page = await opened((host) => host.dir.set(dir));
        await expectAccessible();
        const row = rows()[1].getBoundingClientRect();
        const hint = el('bs-command .hint').getBoundingClientRect();
        const middle = (row.left + row.right) / 2;
        expect(dir === 'ltr' ? hint.left > middle : hint.right < middle).toBe(true);
        page.host.query.set('nothing');
        await page.settle();
        await expectAccessible();
      });
    }
  }
});
