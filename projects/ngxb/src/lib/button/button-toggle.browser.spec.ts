import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsButtonToggle } from './public-api';

@Component({
  imports: [BsButtonToggle],
  template: `
    <h1>Text</h1>
    <form (submit)="sent.set(true); $event.preventDefault()">
      <button class="btn-outline" id="bold" bsButtonToggle [(pressed)]="bold">Bold</button>
      <button class="btn-outline" id="off" bsButtonToggle disabled>Off</button>
    </form>
  `,
})
class Host {
  readonly bold = signal(false);
  readonly sent = signal(false);
}

const state = (selector: string) => [
  el(selector).classList.contains('active'),
  el(selector).ariaPressed,
];

describe('button[bsButtonToggle]', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('says whether it is pressed, also before the first click', async () => {
    const page = await Page.open(Host);
    expect(state('#bold')).toEqual([false, 'false']);
    page.host.bold.set(true);
    await page.settle();
    expect(state('#bold')).toEqual([true, 'true']);
  });

  it('changes with a click, Space and Enter', async () => {
    const page = await Page.open(Host);
    await page.click('#bold');
    expect(page.host.bold()).toBe(true);
    expect(state('#bold')).toEqual([true, 'true']);
    el('#bold').focus();
    await page.press(' ');
    expect(page.host.bold()).toBe(false);
    await page.press('{Enter}');
    expect(page.host.bold()).toBe(true);
  });

  it('does not submit a form', async () => {
    const page = await Page.open(Host);
    await page.click('#bold');
    expect(page.host.sent()).toBe(false);
  });

  it('stays as it is while disabled', async () => {
    const page = await Page.open(Host);
    el('#off').click();
    await page.settle();
    expect(state('#off')).toEqual([false, 'false']);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await Page.open(Host);
    await expectAccessible();
  });

  it('looks different while pressed', async () => {
    const page = await Page.open(Host);
    const colour = () => getComputedStyle(el('#bold')).backgroundColor;
    const before = colour();
    page.host.bold.set(true);
    await page.settle();
    await vi.waitFor(() => expect(colour()).not.toBe(before));
  });
});
