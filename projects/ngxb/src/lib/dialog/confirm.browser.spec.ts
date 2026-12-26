import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsConfirmOptions, BsDialogService } from './public-api';

@Component({ template: `<button id="opener" class="btn-solid theme-primary">Delete</button>` })
class Host {
  readonly dialogs = inject(BsDialogService);
}

const dialog = () => el<HTMLDialogElement>('dialog');
const buttons = () => [...dialog().querySelectorAll('button')];

describe('BsDialogService.confirm', () => {
  let page: Page<Host>;
  /** An answer in a box, because a Promise would be awaited on the way out of `ask`. */
  const open = async (options: Partial<BsConfirmOptions> = {}) => {
    page = await Page.open(Host);
    el('#opener').focus();
    const answer = page.host.dialogs.confirm({ title: 'Delete the trip?', ...options });
    await page.settle();
    return { answer };
  };
  afterEach(() => vi.waitFor(() => expect(dialog()).toBeNull()));

  it('says yes with the second button, and gives focus back', async () => {
    const { answer } = await open({ message: 'Its <b>photos</b> go too.' });
    expect(buttons().map((button) => button.textContent!.trim())).toEqual(['Cancel', 'OK']);
    expect(dialog().getAttribute('role')).toBe('alertdialog');
    const named = (name: string) => document.getElementById(dialog().getAttribute(name)!)!;
    expect(named('aria-labelledby').textContent).toBe('Delete the trip?');
    expect(named('aria-describedby').textContent).toBe('Its <b>photos</b> go too.');
    await page.click(buttons()[1]);
    expect(await answer).toBe(true);
    expect(document.activeElement).toBe(el('#opener'));
  });

  it.each([
    ['the first button', () => page.click(buttons()[0])],
    ['Escape', () => page.press('{Escape}')],
    ['a press outside', () => page.clickAt(5, innerHeight - 5)],
    ['dismissAll', async () => page.host.dialogs.dismissAll()],
  ])('says no with %s', async (_, act) => {
    const { answer } = await open();
    expect(dialog().hasAttribute('aria-describedby')).toBe(false);
    await act();
    expect(await answer).toBe(false);
  });

  it('keeps the first answer', async () => {
    const { answer } = await open();
    const [cancel, confirm] = buttons();
    confirm.click();
    cancel.click();
    expect(await answer).toBe(true);
  });

  it.each<[Partial<BsConfirmOptions>, number]>([
    [{}, 1],
    [{ variant: 'danger' }, 0],
    [{ variant: 'danger', focus: 'confirm' }, 1],
    [{ focus: 'cancel' }, 0],
  ])('with %o, starts at button %i', async (options, index) => {
    const { answer } = await open(options);
    expect(document.activeElement).toBe(buttons()[index]);
    await page.press('{Enter}');
    expect(await answer).toBe(index === 1);
  });

  it('has a size, a color and texts of its own', async () => {
    const { answer } = await open({
      size: 'sm',
      variant: 'danger',
      confirmText: 'Delete',
      cancelText: 'Keep',
    });
    expect(dialog().className).toContain('dialog-sm');
    expect(buttons().map((button) => button.textContent!.trim())).toEqual(['Keep', 'Delete']);
    expect(buttons()[1].className).toBe('btn-solid theme-danger');
    await page.press('{Escape}');
    await answer;
  });

  it('takes its texts from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ dialog: { labels: { confirm: 'تأیید', cancel: 'انصراف' } } })],
    });
    const { answer } = await open();
    expect(buttons().map((button) => button.textContent!.trim())).toEqual(['انصراف', 'تأیید']);
    await page.press('{Escape}');
    await answer;
  });

  it.each([
    ['light', 'ltr'],
    ['dark', 'rtl'],
  ])('is accessible in %s, with yes at the end in %s', async (theme, dir) => {
    const { documentElement: html } = document;
    html.setAttribute('data-bs-theme', theme);
    html.dir = dir;
    onTestFinished(() => {
      html.removeAttribute('data-bs-theme');
      html.dir = '';
    });
    // Not `danger`: Bootstrap's own white on red is 4.41:1, just below what axe asks for.
    const { answer } = await open({ message: 'Its photos go too.' });
    const [cancel, confirm] = buttons().map((button) => button.getBoundingClientRect().left);
    expect(cancel < confirm).toBe(dir === 'ltr');
    await expectAccessible();
    await page.press('{Escape}');
    await answer;
  });
});
