import { Component, signal, ViewEncapsulation } from '@angular/core';
import { BsColumn, BsDataGrid } from '@whiteink/ngxb/table';
import { BsTree } from '@whiteink/ngxb/tree';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { Page } from '../../../testing/dom';

@Component({
  imports: [BsColumn, BsDataGrid, BsTree],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['./focus-fill.css', './theme-signal.css'],
  template: `
    <div
      data-ngxb-theme="signal"
      data-ngxb-focus="fill"
      class="p-3"
      [attr.data-bs-theme]="scheme()"
      [style.color-scheme]="scheme()"
      [dir]="dir()"
    >
      <h1 tabindex="-1">Controls</h1>
      <button type="button" class="btn-solid theme-primary" data-fill>Solid</button>
      <button type="button" class="btn-outline theme-danger" data-fill>Outline</button>
      <a href="#here" data-fill>A link with <small class="fg-3">small print</small></a>
      <ul class="nav nav-pills">
        <li class="nav-item"><a class="nav-link active" href="#here" data-fill>Here</a></li>
      </ul>
      <label>Name <input class="form-control" data-field /></label>
      <label>
        Berth
        <select class="form-control form-control-caret" data-field>
          <option>One</option>
        </select>
      </label>
      <label><input type="checkbox" class="check" data-fill /> Off</label>
      <label><input type="checkbox" class="check" checked data-fill /> On</label>
      <label><input type="radio" class="radio" name="one" checked data-fill /> Radio</label>
      <label
        ><span class="switch" data-switch><input type="checkbox" role="switch" /></span> S</label
      >
      <div class="form-range">
        <input type="range" class="form-range-input" aria-label="Range" data-range />
      </div>
      <bs-data-grid aria-label="Ships" [data]="ships" [paginate]="false">
        <ng-container bsColumn="name" header="Name" sortable />
      </bs-data-grid>
      <bs-tree aria-label="Quays" [nodes]="quays" [nodeLabel]="nameOf" />
      <div tabindex="0" role="group" aria-label="Scrolls" data-box>Large</div>
    </div>
  `,
})
class Host {
  readonly scheme = signal<'light' | 'dark'>('light');
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly ships = [{ name: 'Aurora' }];
  readonly quays = [{ name: 'North' }];
  readonly nameOf = ({ name }: { name: string }) => name;
}

const YELLOW = 'rgb(255, 214, 10)';
const INK = 'rgb(11, 22, 38)';
/** Buttons fade from one colour to the next. */
const settled = () =>
  Promise.allSettled(document.getAnimations().map((animation) => animation.finished));

describe.each([
  ['light', 'ltr'],
  ['light', 'rtl'],
  ['dark', 'ltr'],
  ['dark', 'rtl'],
] as const)('focus-fill.css in %s, %s', (scheme, dir) => {
  const open = () =>
    Page.open(Host, (host) => {
      host.scheme.set(scheme);
      host.dir.set(dir);
    });

  it('shows with a filled colour, and no outline, where the keyboard is', async () => {
    await open();
    // Otherwise Tab goes on from where the test before this one has left it.
    document.querySelector('h1')!.focus();
    const seen: string[] = [];
    for (let step = 0; step < 20; step++) {
      await userEvent.tab();
      await settled();
      const target = document.activeElement as HTMLElement;
      if (target === document.body) break;
      const box = target.closest<HTMLElement>('[data-switch]') ?? target;
      const style = getComputedStyle(box);
      const name = target.textContent?.trim() || target.getAttribute('type') || target.tagName;
      const outline = `${style.outlineStyle} ${style.outlineColor}`;
      expect(outline, name).toMatch(/^none|, 0\)$/);
      if (target.matches('[data-field]')) {
        expect(style.backgroundColor, name).not.toBe(YELLOW);
        // Twice the line, and the colour of the text.
        expect(style.borderColor, name).toBe(style.color);
        expect(style.boxShadow, name).toContain(`${style.color} 0px 0px 0px 1px inset`);
        seen.push('field');
      } else if (target.matches('[data-box]')) {
        expect(style.boxShadow, name).toContain('inset');
        expect(style.backgroundColor, name).not.toBe(YELLOW);
        seen.push('box');
      } else if (target.matches('[data-range]')) {
        expect(style.getPropertyValue('--bs-range-thumb-bg').trim(), name).toBe('#ffd60a');
        seen.push('range');
      } else {
        expect(style.backgroundColor, name).toBe(YELLOW);
        if (box === target) expect(style.color, name).toBe(INK);
        expect(style.boxShadow, name).toContain(INK);
        await expectAccessible(['scrollable-region-focusable']);
        seen.push(target.matches('[data-fill]') ? 'fill' : 'part');
      }
    }
    // Browsers differ in which links and boxes the Tab key stops at.
    expect(new Set(seen)).toEqual(new Set(['fill', 'field', 'range', 'part', 'box']));
  });
});

it('leaves a button that was clicked as it is', async () => {
  const page = await Page.open(Host);
  await page.click('.btn-solid');
  await settled();
  const style = getComputedStyle(document.querySelector('.btn-solid')!);
  expect(style.backgroundColor).not.toBe(YELLOW);
});
