import { Component, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsUploadFn } from '@whiteink/ngxb/file-upload';
import { page as browser } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsRichEditor, BsRichEditorMedia } from './public-api';

/** Two to one. */
const PICTURE = (() => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [200, 100];
  return canvas.toDataURL();
})();

@Component({
  imports: [BsRichEditor, BsRichEditorMedia, ReactiveFormsModule],
  template: `
    <div style="width: 900px" [dir]="page()">
      <bs-rich-editor
        aria-label="Text"
        inputId="text"
        toolbar="full"
        [formControl]="control"
        [readonly]="readonly()"
        [uploadFn]="uploadFn()"
      >
        @if (hasMedia()) {
          <ng-template bsRichEditorMedia let-insert="insert" let-close="close">
            <button
              id="own"
              type="button"
              (click)="insert({ url: '/m.png', alt: 'M', width: 40, height: 20 }); close()"
            >
              Library
            </button>
            <button
              id="paper"
              type="button"
              (click)="insert({ url: '/m.pdf', name: 'm.pdf', kind: 'file' }); close()"
            >
              Papers
            </button>
          </ng-template>
        }
      </bs-rich-editor>
    </div>
  `,
})
class Host {
  readonly control = new FormControl('');
  readonly page = signal<'ltr' | 'rtl'>('ltr');
  readonly readonly = signal(false);
  readonly hasMedia = signal(false);
  readonly uploadFn = signal<BsUploadFn<string> | undefined>(undefined);
  readonly editor = viewChild.required<BsRichEditor<string>>(BsRichEditor);
}

const open = (value = '', setup: (host: Host) => void = () => {}) =>
  Page.open(Host, (host) => {
    host.control.setValue(value);
    setup(host);
  });
const text = () => el('#text');
const button = (label: string) => el(`[role="toolbar"] button[aria-label="${label}"]`);
const field = (label: string) =>
  [...document.querySelectorAll('bs-image-form label')]
    .find((it) => it.textContent!.trim().startsWith(label))!
    .querySelector('input')!;
const fill = (label: string, value: string) => browser.elementLocator(field(label)).fill(value);
const press = async (page: Page<Host>, name: string) =>
  page.click(
    [...document.querySelectorAll<HTMLElement>('bs-image-form button')].find(
      (it) => it.textContent!.trim() === name,
    )!,
  );
const FIGURE = `<figure class="figure"><img src="${PICTURE}" alt="A" width="200" height="100"></figure>`;
const settle = async (page: Page<Host>) => {
  await new Promise((resolve) => setTimeout(resolve));
  await page.settle();
};
/** As long as a person's click. Just after the focus, ProseMirror needs 20 ms to find the picture. */
const choose = async (page: Page<Host>) => {
  await browser.elementLocator(text().querySelector('img')!).click({ delay: 80 });
  await page.settle();
};
const isAsking = () => !!document.querySelector('bs-image-form');

describe('Pictures of BsRichEditor', () => {
  it('puts one from the web behind the paragraph, and the caret behind it', async () => {
    const page = await open('<p dir="auto">one</p>');
    const { control } = page.host;
    await page.click(text().querySelector('p')!);
    await page.press('{End}');
    await page.click(button('Picture'));
    await expect.poll(() => document.activeElement).toBe(field('Address'));
    const isVisible = () => el('bs-image-form').checkVisibility({ opacityProperty: true });
    await expect.poll(isVisible).toBe(true);
    await expectAccessible();
    await fill('Address', 'javascript:a()');
    await page.press('{Enter}');
    expect(field('Address').getAttribute('aria-invalid')).toBe('true');
    expect(control.value).toBe('<p dir="auto">one</p>');
    await fill('Address', 'https://a.test/a.png');
    await fill('Description', 'A cat');
    await fill('Caption', 'گربه');
    await page.press('{Enter}');
    expect(isAsking()).toBe(false);
    expect(el('[role="dialog"]').checkVisibility()).toBe(false);
    expect(document.activeElement).toBe(text());
    const figure =
      '<figure class="figure"><img src="https://a.test/a.png" alt="A cat">' +
      '<figcaption dir="auto" class="figure-caption">گربه</figcaption></figure>';
    expect(control.value).toBe(`<p dir="auto">one</p>${figure}`);
    await page.press('two');
    expect(control.value).toBe(`<p dir="auto">one</p>${figure}<p dir="auto">two</p>`);
  });

  it('changes the one that is selected', async () => {
    const page = await open(`${FIGURE}<p dir="auto">one</p>`);
    const { control } = page.host;
    await choose(page);
    expect(button('Picture').classList).toContain('active');
    await page.click(button('Picture'));
    expect(field('Address').value).toBe(PICTURE);
    expect(field('Description').value).toBe('A');
    await fill('Description', 'B');
    await fill('Width', '100');
    await fill('Link', 'example.com');
    await expectAccessible();
    await press(page, 'Apply');
    expect(control.value).toBe(
      `<figure class="figure"><a href="https://example.com"><img src="${PICTURE}" alt="B" width="100" height="50"></a></figure><p dir="auto">one</p>`,
    );
    // It is still selected, so it can be moved to the middle.
    page.host.editor().run('alignCenter');
    expect(control.value).toContain('<figure class="figure text-center">');
    await page.click(button('Picture'));
    await fill('Link', '');
    await fill('Width', '');
    await press(page, 'Apply');
    expect(control.value).toContain(`<img src="${PICTURE}" alt="B"></figure>`);
    await page.click(button('Picture'));
    await press(page, 'Remove the picture');
    expect(control.value).toBe('<p dir="auto">one</p>');
    page.host.editor().run('undo');
    expect(control.value).toContain('<img');
  });

  it('refuses a link that would run a script', async () => {
    const page = await open(FIGURE);
    await choose(page);
    await page.click(button('Picture'));
    await fill('Link', 'javascript:a()');
    await press(page, 'Apply');
    expect(isAsking()).toBe(true);
    expect(field('Link').getAttribute('aria-invalid')).toBe('true');
    await page.press('{Escape}');
    expect(isAsking()).toBe(false);
    expect(page.host.control.value).toBe(FIGURE);
  });

  it.each(['ltr', 'rtl'] as const)('changes its size with the mouse in %s', async (dir) => {
    const page = await open(FIGURE, (host) => host.page.set(dir));
    await choose(page);
    const handles = text().querySelectorAll<HTMLElement>('.ngxb-handle');
    expect(handles).toHaveLength(2);
    const drag = (handle: HTMLElement, x: number, end = 'pointerup') => {
      const { left, top } = handle.getBoundingClientRect();
      const send = (type: string, clientX: number) =>
        handle.dispatchEvent(
          new PointerEvent(type, { clientX, clientY: top, bubbles: true, button: 0, pointerId: 1 }),
        );
      const before = page.host.control.value;
      send('pointerdown', left);
      send('pointermove', left + x);
      // One step for undo, not one for each move.
      expect(page.host.control.value).toBe(before);
      send(end, left + x);
    };
    // The side is one of the screen, whichever way the text goes.
    drag(handles[1], 50, 'pointercancel');
    expect(page.host.control.value).toContain('width="200" height="100"');
    drag(handles[1], 50);
    expect(page.host.control.value).toContain('width="250" height="125"');
    drag(text().querySelectorAll<HTMLElement>('.ngxb-handle')[0], 1000);
    expect(page.host.control.value).toContain('width="32" height="16"');
    page.host.editor().run('undo');
    expect(page.host.control.value).toContain('width="250" height="125"');
  });

  it('knows the size of a picture that says none', async () => {
    const page = await open(`<img src="${PICTURE}" alt="">`);
    const image = text().querySelector('img')!;
    await image.decode();
    await choose(page);
    const handle = text().querySelectorAll<HTMLElement>('.ngxb-handle')[1];
    const { left } = handle.getBoundingClientRect();
    for (const [type, clientX] of [
      ['pointerdown', left],
      ['pointermove', left - 100],
      ['pointerup', left - 100],
    ] as const)
      handle.dispatchEvent(
        new PointerEvent(type, { clientX, bubbles: true, button: 0, pointerId: 1 }),
      );
    expect(page.host.control.value).toContain('width="100" height="50"');
  });

  it('shows no handles before somebody is there', async () => {
    const page = await open(FIGURE);
    const isShown = () => text().querySelector('.ngxb-handle')?.checkVisibility() ?? false;
    expect(isShown()).toBe(false);
    await choose(page);
    expect(isShown()).toBe(true);
    await page.click(button('Picture'));
    await expect.poll(() => document.activeElement).toBe(field('Description'));
    expect(isShown()).toBe(true);
    const form = el('bs-image-form').parentElement!.parentElement!;
    expect(form.scrollWidth).toBe(form.clientWidth);
  });

  it('has no handles where nobody can write', async () => {
    const page = await open(FIGURE, (host) => host.readonly.set(true));
    await choose(page);
    expect(text().querySelector('.ngxb-handle')).toBeNull();
  });

  it('takes a file, and has a button for others only if it can send them', async () => {
    const page = await open('');
    await page.click(button('Picture'));
    const names = () =>
      [...document.querySelectorAll('bs-image-form button')].map((it) => it.textContent!.trim());
    expect(names()).not.toContain('Choose a file');
    expect(button('File')).toBeNull();
    page.host.uploadFn.set(async () => '/b.png');
    await page.settle();
    expect(names()).toContain('Choose a file');
    expect(button('File')).not.toBeNull();
    const accepts: string[] = [];
    const click = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
      if (this.type === 'file') accepts.push(this.accept);
      else click.call(this);
    };
    try {
      await press(page, 'Choose a file');
      button('File').click();
    } finally {
      HTMLInputElement.prototype.click = click;
    }
    expect(accepts).toEqual(['image/*', '']);
    expect(isAsking()).toBe(false);
  });

  it('has a place for the library of the app', async () => {
    const page = await open('<p dir="auto">one</p>', (host) => host.hasMedia.set(true));
    const { control } = page.host;
    await page.click(text().querySelector('p')!);
    await page.press('{End}');
    await page.click(button('Picture'));
    await page.click('#own');
    expect(isAsking()).toBe(false);
    const figure =
      '<figure class="figure"><img src="/m.png" alt="M" width="40" height="20"></figure>';
    expect(control.value).toBe(`<p dir="auto">one</p>${figure}`);
    await page.click(button('Picture'));
    await page.click('#paper');
    expect(control.value).toBe(
      `<p dir="auto">one</p>${figure}<p dir="auto"><a href="/m.pdf" download="">m.pdf</a></p>`,
    );
  });
});
