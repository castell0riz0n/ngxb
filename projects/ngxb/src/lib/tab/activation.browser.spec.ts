import { Component, signal } from '@angular/core';
import { el, Page } from '../../../testing/dom';
import { BsTab, BsTabList } from './public-api';

@Component({
  imports: [BsTab, BsTabList],
  template: `
    <div class="nav" bsTabList [activation]="activation()" [(active)]="active">
      <button id="one" bsTab="one">One</button>
      <a id="two" href="#two" bsTab="two">Two</a>
      <button id="three" bsTab="three">Three</button>
    </div>
  `,
})
class Host {
  readonly activation = signal<'automatic' | 'manual'>('manual');
  readonly active = signal<string | undefined>('one');
}

describe('[bsTabList] with activation="manual"', () => {
  it('moves with the arrows, and shows with Enter or Space', async () => {
    const page = await Page.open(Host);
    el('#one').focus();
    await page.press('{ArrowRight}');
    expect(document.activeElement).toBe(el('#two'));
    expect(page.host.active()).toBe('one');
    await page.press(' ');
    expect(page.host.active()).toBe('two');
    await page.press('{End}');
    expect(page.host.active()).toBe('two');
    await page.press('{Enter}');
    expect(page.host.active()).toBe('three');
    await page.press('{ArrowLeft}');
    await page.press('{Enter}');
    expect(page.host.active()).toBe('two');
    expect(location.hash).toBe('');
  });

  it('can change back', async () => {
    const page = await Page.open(Host, (host) => host.activation.set('automatic'));
    el('#one').focus();
    await page.press('{ArrowRight}');
    expect(page.host.active()).toBe('two');
  });
});
