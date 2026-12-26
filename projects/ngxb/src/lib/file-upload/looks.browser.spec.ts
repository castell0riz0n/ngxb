import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsFileUpload, BsUploadContext, BsUploadFn, BsUploadIcon } from './public-api';

/** A real picture of 3 by 2 pixels. */
async function picture(name = 'a.png', type = 'image/png'): Promise<File> {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [3, 2];
  canvas.getContext('2d')!.fillRect(0, 0, 3, 2);
  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((made) => resolve(made!)));
  return new File([blob], name, { type });
}

@Component({
  imports: [BsFileUpload],
  template: `
    <h1>Trip</h1>
    <bs-file-upload
      aria-label="Photos"
      [multiple]="multiple()"
      [showPreview]="showPreview()"
      [previewZoom]="previewZoom()"
      [summary]="summary()"
      [autoUpload]="autoUpload()"
      [uploadFn]="uploadFn()"
    />
  `,
})
class Host {
  readonly multiple = signal(true);
  readonly showPreview = signal(true);
  readonly previewZoom = signal(false);
  readonly summary = signal(false);
  readonly autoUpload = signal(true);
  readonly uploadFn = signal<BsUploadFn | undefined>(undefined);
  readonly upload = viewChild.required(BsFileUpload);
}

const file = (name: string, size = 100) => new File(['x'.repeat(size)], name);
const choose = async (page: Page<unknown>, ...files: File[]) => {
  await userEvent.upload(el('input[type=file]'), files);
  await page.settle();
};
const rows = () => [...document.querySelectorAll<HTMLElement>('.files > li:not(.is-leaving)')];
const image = (index = 0) => rows()[index].querySelector('img');

describe('the pictures of bs-file-upload', () => {
  /** The addresses that are not given back yet. */
  const open = new Set<string>();
  beforeEach(() => {
    open.clear();
    const { createObjectURL, revokeObjectURL } = URL;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      const url = createObjectURL.call(URL, blob);
      open.add(url);
      return url;
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url) => {
      open.delete(url);
      revokeObjectURL.call(URL, url);
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('shows a picture small, and gives its memory back', async () => {
    const page = await Page.open(Host);
    await choose(page, await picture(), await picture('b.png'), file('c.txt'));
    await vi.waitFor(() => expect(image()!.naturalWidth).toBe(3));
    expect(image()!.alt, 'its name stands beside it').toBe('');
    expect(image(2)).toBeNull();
    expect(open.size).toBe(2);
    const upload = page.host.upload();
    const [first] = upload.files();
    upload.remove(first.id);
    expect(open.has(first.previewUrl!)).toBe(false);
    expect(open.size).toBe(1);
    upload.clear();
    expect(open.size).toBe(0);

    await choose(page, await picture());
    upload.writeValue(null);
    expect(open.size).toBe(0);
    page.host.multiple.set(false);
    await choose(page, await picture());
    await choose(page, await picture());
    expect(open.size, 'only that of the last one').toBe(1);
    page.fixture.destroy();
    expect(open.size).toBe(0);
  });

  it.each([
    ['a.svg', 'image/svg+xml'],
    ['a.html', 'text/html'],
  ])('makes none of %s of type "%s"', async (name, type) => {
    const page = await Page.open(Host);
    await choose(page, new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], name, { type }));
    expect(open.size).toBe(0);
    expect(image()).toBeNull();
  });

  it('makes none without showPreview', async () => {
    const page = await Page.open(Host, (host) => host.showPreview.set(false));
    await choose(page, await picture());
    expect(open.size).toBe(0);
  });

  it('shows the usual icon for a broken one', async () => {
    const page = await Page.open(Host);
    await choose(page, new File(['no picture'], 'a.png', { type: 'image/png' }));
    await vi.waitFor(() => expect(image()).toBeNull());
    await page.settle();
    expect(rows()[0].textContent).toContain('PNG');
    expect(open.size).toBe(0);
  });

  it('shows it larger in a dialog', async () => {
    const page = await Page.open(Host, (host) => host.previewZoom.set(true));
    await choose(page, await picture('sea.png'));
    const button = el('button[aria-label="Show sea.png larger"]');
    button.focus();
    await page.press('{Enter}');
    const dialog = el<HTMLDialogElement>('dialog');
    expect(dialog.open).toBe(true);
    const name = document.getElementById(dialog.getAttribute('aria-labelledby')!)!;
    expect(name.textContent).toBe('sea.png');
    expect(dialog.querySelector('img')!.alt).toBe('sea.png');
    await expectAccessible();
    await page.click('dialog button[aria-label=Close]');
    await vi.waitFor(() => expect(document.querySelector('dialog')).toBeNull());
    expect(document.activeElement).toBe(button);
  });
});

describe('the icons of bs-file-upload', () => {
  it('takes them from templates, then from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          fileUpload: {
            icons: { remove: 'bi bi-trash', dropzone: 'bi bi-cloud', file: 'bi bi-file' },
            fileIcons: { '.pdf': 'bi bi-pdf', 'video/*': 'bi bi-film' },
          },
        }),
      ],
    });
    @Component({
      imports: [BsFileUpload, BsUploadIcon],
      template: `
        <bs-file-upload multiple aria-label="Files" [uploadFn]="fail">
          <ng-template bsUploadIcon="dropzone"><b class="own"></b></ng-template>
          <ng-template bsUploadIcon="error" let-file
            ><b class="oh">{{ file?.name }}</b></ng-template
          >
        </bs-file-upload>
      `,
    })
    class Icons {
      readonly fail = () => Promise.reject(new Error('No'));
    }
    const page = await Page.open(Icons);
    expect(document.querySelector('.dropzone .own')).not.toBeNull();
    expect(document.querySelector('.bi-cloud')).toBeNull();
    await choose(page, file('a.pdf'), new File([''], 'b', { type: 'video/mp4' }), file('c.txt'));
    const classes = rows().map((row) => row.querySelector('.kind i')!.className);
    expect(classes).toEqual(['bi bi-pdf', 'bi bi-film', 'bi bi-file']);
    expect(rows()[0].querySelector('button .bi-trash')).not.toBeNull();
    await vi.waitFor(() => expect(rows()[0].querySelector('.oh')?.textContent).toBe('a.pdf'));
  });
});

describe('the looks of bs-file-upload', () => {
  it.each([
    ['light', 'ltr'],
    ['dark', 'rtl'],
  ])('are accessible in %s, %s', async (theme, dir) => {
    const { documentElement: html } = document;
    html.setAttribute('data-bs-theme', theme);
    html.dir = dir;
    onTestFinished(() => {
      html.removeAttribute('data-bs-theme');
      html.dir = '';
    });
    const page = await Page.open(Host, (host) => {
      host.previewZoom.set(true);
      host.summary.set(true);
      host.uploadFn.set((_, context) => {
        context.progress(1);
        return new Promise(() => {});
      });
    });
    await choose(page, await picture(), file('b.pdf'));
    await vi.waitFor(() => expect(image()!.naturalWidth).toBe(3));
    const [small, name, remove] = ['.zoom', '.name bdi', 'button:last-child'].map((selector) =>
      rows()[0].querySelector(selector)!.getBoundingClientRect(),
    );
    expect(small.left < name.left).toBe(dir === 'ltr');
    expect(name.left < remove.left).toBe(dir === 'ltr');
    expect(document.querySelector('.summary')).not.toBeNull();
    await expectAccessible();
  });
});

describe('the summary of bs-file-upload', () => {
  it('counts all files by their sizes', async () => {
    const contexts: BsUploadContext[] = [];
    const ends: { resolve(value?: unknown): void; reject(reason?: unknown): void }[] = [];
    const page = await Page.open(Host, (host) => {
      host.summary.set(true);
      host.uploadFn.set((_, context) => {
        contexts.push(context);
        return new Promise((resolve, reject) => ends.push({ resolve, reject }));
      });
    });
    const text = () => document.querySelector('.summary')?.textContent!.trim();
    const isSign = () => !!document.querySelector('.summary .sign');
    expect(text()).toBeUndefined();
    await choose(page, file('a', 300), file('b', 100), file('c', 0));
    contexts[0].progress(150);
    await page.settle();
    expect(text()).toBe('37% uploaded');
    const upload = page.host.upload();
    upload.cancel(upload.files()[1].id);
    await page.settle();
    expect(text(), 'without the canceled one').toBe('49% uploaded');
    ends[2].reject();
    await vi.waitFor(() => expect(upload.files()[2].status).toBe('error'));
    await page.settle();
    expect(isSign(), 'one is still sent').toBe(false);
    ends[0].resolve();
    await vi.waitFor(() => expect(upload.files()[0].status).toBe('success'));
    await page.settle();
    expect(text()).toBe('99% uploaded');
    expect(isSign()).toBe(true);
    upload.retry(upload.files()[2].id);
    await page.settle();
    expect(isSign()).toBe(false);
    ends[3].resolve();
    await vi.waitFor(() => expect(upload.files()[2].status).toBe('success'));
    await page.settle();
    expect(text()).toBe('100% uploaded');
    await expectAccessible();
  });
});
