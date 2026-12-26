import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsSplitter } from './public-api';

@Component({
  imports: [BsSplitter],
  template: `
    <div [dir]="dir()">
      <bs-splitter
        style="inline-size: 512px; block-size: 212px"
        [orientation]="orientation()"
        [(size)]="size"
        [min]="min()"
        max="80"
        [aria-label]="label()"
      >
        <div bsSplitterStart id="first">First</div>
        <div id="second">Second</div>
      </bs-splitter>
    </div>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
  readonly size = signal(50);
  readonly min = signal(20);
  readonly label = signal<string | undefined>(undefined);
}

@Component({
  imports: [BsSplitter],
  template: `
    <bs-splitter orientation="vertical" style="inline-size: 400px; block-size: 400px">
      <bs-splitter bsSplitterStart style="block-size: 100%">
        <div bsSplitterStart>One</div>
        <div>Two</div>
      </bs-splitter>
      <div>Three</div>
    </bs-splitter>
  `,
})
class NestedHost {}

const bar = () => el('[role=separator]');
const first = () => el('#first').parentElement!;

function drag(x: number, y: number, end: 'pointerup' | 'pointercancel' | 'Escape' = 'pointerup') {
  const { left, top } = bar().getBoundingClientRect();
  const send = (type: string, dx: number, dy: number) =>
    bar().dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 7,
        clientX: left + 6 + dx,
        clientY: top + 6 + dy,
      }),
    );
  send('pointerdown', 0, 0);
  send('pointermove', x / 2, y / 2);
  send('pointermove', x, y);
  if (end === 'Escape')
    bar().dispatchEvent(new KeyboardEvent('keydown', { key: end, bubbles: true }));
  else send(end, x, y);
}

describe('BsSplitter', () => {
  it('shares the room between two parts', async () => {
    const page = await Page.open(Host, (host) => host.size.set(30));
    // Without the bar, which is 12 pixels wide.
    expect(first().offsetWidth).toBe(150);
    expect(el('#second').parentElement!.offsetWidth).toBe(350);
    expect(bar().getAttribute('aria-valuenow')).toBe('30');
    expect(bar().getAttribute('aria-controls')).toBe(first().id);
    expect(bar().getAttribute('aria-orientation')).toBe('vertical');

    page.host.orientation.set('vertical');
    await page.settle();
    expect(first().offsetHeight).toBe(60);
    expect(first().offsetWidth).toBe(512);
    expect(bar().getAttribute('aria-orientation')).toBe('horizontal');
    await expectAccessible();
  });

  it.each([
    ['ltr', 50, 60],
    ['rtl', 50, 40],
  ] as const)('follows the pointer in %s', async (dir, way, size) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    drag(way, 0);
    await page.settle();
    expect(page.host.size()).toBeCloseTo(size);
    expect(first().offsetWidth).toBe(size * 5);
  });

  it('follows the pointer downwards, and stops at its limits', async () => {
    const page = await Page.open(Host, (host) => host.orientation.set('vertical'));
    drag(0, 20);
    expect(page.host.size()).toBeCloseTo(60);
    drag(0, 500);
    expect(page.host.size()).toBe(80);
    drag(0, -500);
    expect(page.host.size()).toBe(20);
  });

  it('goes back with Escape, or when the browser takes the finger', async () => {
    const page = await Page.open(Host);
    drag(100, 0, 'Escape');
    expect(page.host.size()).toBe(50);
    drag(100, 0, 'pointercancel');
    expect(page.host.size()).toBe(50);
  });

  it('moves with the keyboard, in both directions', async () => {
    const page = await Page.open(Host);
    await userEvent.tab();
    expect(document.activeElement).toBe(bar());
    await page.press('{ArrowRight}');
    expect(page.host.size()).toBe(55);
    await page.press('{ArrowLeft}{ArrowLeft}');
    expect(page.host.size()).toBe(45);
    await page.press('{ArrowDown}');
    expect(page.host.size()).toBe(45);
    await page.press('{Home}');
    expect(page.host.size()).toBe(20);
    await page.press('{End}{ArrowRight}');
    expect(page.host.size()).toBe(80);

    page.host.dir.set('rtl');
    await page.press('{ArrowRight}');
    expect(page.host.size()).toBe(75);
    page.host.orientation.set('vertical');
    await page.settle();
    await page.press('{ArrowUp}');
    expect(page.host.size()).toBe(70);
  });

  it('does not show more than its limits, whatever the app says', async () => {
    const page = await Page.open(Host, (host) => host.size.set(3));
    expect(bar().getAttribute('aria-valuenow')).toBe('20');
    expect(page.host.size()).toBe(3);
  });

  it('has a name that the app and the settings can change', async () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ splitter: { label: 'Teile' } })],
    });
    const page = await Page.open(Host);
    expect(bar().getAttribute('aria-label')).toBe('Teile');
    page.host.label.set('Width of the list');
    await page.settle();
    expect(bar().getAttribute('aria-label')).toBe('Width of the list');
    expect(el('bs-splitter').hasAttribute('aria-label')).toBe(false);
  });

  it('leaves the next click alone once it is gone after a drag', async () => {
    const page = await Page.open(Host);
    drag(50, 0);
    await page.settle();
    // The click that a browser sends after a drag.
    bar().click();
    page.fixture.destroy();
    const button = document.body.appendChild(document.createElement('button'));
    const heard = vi.fn();
    button.addEventListener('click', heard);
    button.click();
    button.remove();
    expect(heard).toHaveBeenCalledOnce();
  });

  it('has a bar of its own inside another one', async () => {
    await Page.open(NestedHost);
    const [inner, outer] = [...document.querySelectorAll<HTMLElement>('[role=separator]')];
    const sizeOf = (bar: Element, part?: string) => {
      const { width, height, cursor } = getComputedStyle(bar, part);
      return [Math.round(parseFloat(width)), Math.round(parseFloat(height)), cursor];
    };
    expect(sizeOf(outer)).toEqual([400, 12, 'row-resize']);
    expect(sizeOf(outer, '::after').slice(0, 2)).toEqual([40, 4]);
    expect(sizeOf(inner)[0]).toBe(12);
    expect(sizeOf(inner)[2]).toBe('col-resize');
    expect(sizeOf(inner, '::after').slice(0, 2)).toEqual([4, 40]);
  });
});
