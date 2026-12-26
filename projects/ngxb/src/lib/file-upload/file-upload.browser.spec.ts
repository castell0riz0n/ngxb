import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { form, FormField, required } from '@angular/forms/signals';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsFileUpload,
  BsUploadDropzone,
  BsUploadFile,
  BsUploadItem,
  BsUploadRejection,
} from './public-api';

type Value = BsUploadFile[] | BsUploadFile | null;

@Component({
  imports: [BsFileUpload, ReactiveFormsModule],
  template: `
    <h1>Trip</h1>
    <label for="photos" id="label">Photos</label>
    <p id="help">At most five.</p>
    <bs-file-upload
      inputId="photos"
      aria-describedby="help"
      [multiple]="multiple()"
      [accept]="accept()"
      [maxFileSize]="maxFileSize()"
      [maxFiles]="maxFiles()"
      [directory]="directory()"
      [disabled]="disabled()"
      [showInvalid]="showInvalid()"
      [(value)]="value"
      (fileAdded)="events.push('added ' + $event.name)"
      (fileRemoved)="events.push('removed ' + $event.name)"
      (fileRejected)="onReject($event)"
    />
  `,
})
class Host {
  readonly multiple = signal(true);
  readonly accept = signal('');
  readonly maxFileSize = signal<number | undefined>(undefined);
  readonly maxFiles = signal<number | undefined>(undefined);
  readonly directory = signal(false);
  readonly disabled = signal(false);
  readonly showInvalid = signal(false);
  readonly value = signal<Value>(null);
  readonly events: string[] = [];
  readonly upload = viewChild.required(BsFileUpload);
  onReject({ file, reason }: BsUploadRejection): void {
    this.events.push(`${reason} ${file.name}`);
  }
}

const file = (name: string, { type = '', size = 3 } = {}) =>
  new File(['x'.repeat(size)], name, { type });
const zone = () => el<HTMLButtonElement>('.dropzone');
const input = () => el<HTMLInputElement>('input[type=file]');
/** Those that are not on their way out. */
const rows = () => [...document.querySelectorAll<HTMLElement>('.files > li:not(.is-leaving)')];
const names = () => rows().map((row) => row.querySelector('.name')!.textContent);
const messages = () => [...document.querySelectorAll('.messages li')].map((li) => li.textContent);
const news = () => el('bs-file-upload [role=status]').textContent;

const choose = async (page: Page<unknown>, ...files: File[]) => {
  await userEvent.upload(input(), files);
  await page.settle();
};

const drag = (type: string, target: Element, files: File[] | null = [file('a.txt')]) => {
  const dataTransfer = new DataTransfer();
  if (files) for (const one of files) dataTransfer.items.add(one);
  else dataTransfer.setData('text/plain', 'x');
  const event = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer });
  target.dispatchEvent(event);
  return event;
};
const drop = async (page: Page<unknown>, ...files: File[]) => {
  drag('drop', zone(), files);
  // It has to look into the folders.
  await new Promise((resolve) => setTimeout(resolve));
  await page.settle();
};

describe('bs-file-upload', () => {
  it('takes files from the picker', async () => {
    const page = await Page.open(Host);
    await choose(page, file('a.txt'), file('b.pdf', { size: 2048 }));
    expect(names()).toEqual(['a.txt', 'b.pdf']);
    expect(rows()[1].textContent).toContain('PDF');
    expect(rows()[1].querySelector('small')!.textContent).toBe('2 kB');
    expect(page.host.events).toEqual(['added a.txt', 'added b.pdf']);
    expect((page.host.value() as BsUploadFile[]).map(({ file }) => file.name)).toEqual([
      'a.txt',
      'b.pdf',
    ]);
    expect(news()).toBe('2 files added.');
    // The same one again.
    expect(input().value).toBe('');
    await choose(page, file('a.txt'));
    expect(names()).toEqual(['a.txt', 'b.pdf', 'a.txt']);
  });

  it('opens the picker with a press, a label and the keyboard', async () => {
    const page = await Page.open(Host);
    const open = vi.spyOn(input(), 'click').mockImplementation(() => {});
    await page.click(zone());
    await page.click('#label');
    zone().focus();
    await page.press('{Enter}');
    await page.press(' ');
    expect(open).toHaveBeenCalledTimes(4);
    page.host.disabled.set(true);
    await page.settle();
    expect(zone().disabled).toBe(true);
    el('#label').click();
    expect(open).toHaveBeenCalledTimes(4);
  });

  it('gives the picker what it needs', async () => {
    const page = await Page.open(Host, (host) => host.accept.set('image/*'));
    expect([input().accept, input().multiple]).toEqual(['image/*', true]);
    expect(input().hasAttribute('webkitdirectory')).toBe(false);
    page.host.directory.set(true);
    page.host.multiple.set(false);
    await page.settle();
    expect(input().multiple).toBe(false);
    expect(input().webkitdirectory).toBe(true);
  });

  it('takes what is dropped, and shows where', async () => {
    const page = await Page.open(Host);
    const isLit = () => zone().classList.contains('is-dragging');
    const host = el('bs-file-upload');
    drag('dragenter', zone());
    await page.settle();
    expect(isLit()).toBe(true);
    expect(drag('dragover', zone()).defaultPrevented).toBe(true);
    // Into something else of it: the new one is entered before the old one is left.
    drag('dragenter', host);
    drag('dragleave', zone());
    await page.settle();
    expect(isLit()).toBe(true);
    drag('dragleave', host);
    await page.settle();
    expect(isLit()).toBe(false);

    drag('dragenter', zone());
    await drop(page, file('a.txt'), file('b.txt'));
    expect(isLit()).toBe(false);
    expect(names()).toEqual(['a.txt', 'b.txt']);
  });

  it('leaves a dragged text alone', async () => {
    const page = await Page.open(Host);
    drag('dragenter', zone(), null);
    expect(drag('dragover', zone(), null).defaultPrevented).toBe(false);
    expect(drag('drop', zone(), null).defaultPrevented).toBe(false);
    await page.settle();
    expect(zone().classList).not.toContain('is-dragging');
  });

  it('takes nothing when disabled, but keeps the browser from opening the file', async () => {
    const page = await Page.open(Host, (host) => host.disabled.set(true));
    drag('dragenter', zone());
    await page.settle();
    expect(zone().classList).not.toContain('is-dragging');
    expect(drag('dragover', el('bs-file-upload')).defaultPrevented).toBe(true);
    await drop(page, file('a.txt'));
    expect(rows()).toEqual([]);
  });

  it('says why it refuses a file, until the next ones', async () => {
    const page = await Page.open(Host, (host) => {
      host.accept.set('.txt');
      host.maxFileSize.set(1024);
      host.maxFiles.set(2);
    });
    expect(zone().getAttribute('aria-describedby')).toBe('help');
    await drop(
      page,
      file('a.txt'),
      file('b.exe'),
      file('c.txt', { size: 1025 }),
      file('d.txt', { size: 1024 }),
      file('e.txt'),
      file('f.txt'),
    );
    expect(names()).toEqual(['a.txt', 'd.txt']);
    const texts = [
      'b.exe is not of an accepted type.',
      'c.txt is larger than 1 kB.',
      'Only 2 files fit.',
    ];
    expect(messages()).toEqual(texts);
    expect(news()).toBe(['2 files added.', ...texts].join(' '));
    expect(page.host.events).toEqual([
      'added a.txt',
      'added d.txt',
      'type b.exe',
      'size c.txt',
      'count e.txt',
      'count f.txt',
    ]);
    const [own, help] = zone().getAttribute('aria-describedby')!.split(' ');
    expect(document.getElementById(own)!.textContent).toContain('b.exe');
    expect(help).toBe('help');

    await page.click(rows()[0].querySelector('button')!);
    await choose(page, file('g.txt'));
    expect(messages()).toEqual([]);
    expect(names()).toEqual(['d.txt', 'g.txt']);
  });

  it('keeps one file, where only one is wanted', async () => {
    const page = await Page.open(Host, (host) => host.multiple.set(false));
    await choose(page, file('a.txt'));
    expect((page.host.value() as BsUploadFile).name).toBe('a.txt');
    await drop(page, file('b.txt'), file('c.txt'));
    expect(names()).toEqual(['b.txt']);
    expect(messages()).toEqual(['Only one file fits.']);
    expect((page.host.value() as BsUploadFile).name).toBe('b.txt');
    expect(page.host.events).toEqual([
      'added a.txt',
      'removed a.txt',
      'added b.txt',
      'count c.txt',
    ]);
    await page.click(rows()[0].querySelector('button')!);
    expect(page.host.value()).toBeNull();
  });

  it('removes a file, and focus goes to its neighbor', async () => {
    const page = await Page.open(Host);
    await choose(page, file('a.txt'), file('b.txt'), file('c.txt'));
    const button = (index: number) => rows()[index].querySelector('button')!;
    expect(button(1).ariaLabel).toBe('Remove b.txt');
    await page.click(button(1));
    expect(names()).toEqual(['a.txt', 'c.txt']);
    expect(document.activeElement).toBe(button(1));
    await page.press('{Enter}');
    expect(document.activeElement).toBe(button(0));
    await page.press('{Enter}');
    expect(document.activeElement).toBe(zone());
    expect(page.host.value()).toEqual([]);
    expect(page.host.events.slice(3)).toEqual(['removed b.txt', 'removed c.txt', 'removed a.txt']);
    await vi.waitFor(() => expect(document.querySelector('.is-leaving')).toBeNull());
  });

  it('shows where a file was in its folder', async () => {
    const page = await Page.open(Host, (host) => host.accept.set('.txt'));
    const inFolder = file('a.txt');
    Object.defineProperty(inFolder, 'webkitRelativePath', { value: 'trip/day 1/a.txt' });
    const files = { value: [inFolder], configurable: true };
    Object.defineProperty(input(), 'files', files);
    input().dispatchEvent(new Event('change'));
    await page.settle();
    expect(names()).toEqual(['trip/day 1/a.txt']);
    expect(page.host.value()).toMatchObject([{ name: 'a.txt', path: 'trip/day 1/a.txt' }]);
  });

  it('forgets a drop when it is gone before the folders are read', async () => {
    const page = await Page.open(Host);
    const upload = page.host.upload();
    drag('drop', zone());
    page.fixture.destroy();
    await new Promise((resolve) => setTimeout(resolve));
    expect(upload.files()).toEqual([]);
  });

  it('shows a name as text', async () => {
    const page = await Page.open(Host);
    await choose(page, file('<img src=x onerror=alert(1)>.txt'));
    expect(names()).toEqual(['<img src=x onerror=alert(1)>.txt']);
    expect(document.querySelector('.files img')).toBeNull();
  });

  it('can be emptied by the app', async () => {
    const page = await Page.open(Host);
    await choose(page, file('a.txt'));
    page.host.value.set([]);
    await page.settle();
    expect(rows()).toEqual([]);
    expect(page.host.events, 'no word to the app').toEqual(['added a.txt']);

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    onTestFinished(() => warn.mockRestore());
    page.host.value.set(['id-1'] as unknown as Value);
    await page.settle();
    expect(warn).toHaveBeenCalledOnce();
  });

  it('can be used from code', async () => {
    const page = await Page.open(Host, (host) => host.accept.set('.txt'));
    const upload = page.host.upload();
    await choose(page, file('a.txt'), file('b.txt'), file('c.exe'));
    expect(upload.files().map(({ name }) => name)).toEqual(['a.txt', 'b.txt']);
    expect(upload.rejections()).toMatchObject([{ reason: 'type' }]);
    upload.remove(upload.files()[0].id);
    upload.remove('nobody');
    expect(page.host.value()).toHaveLength(1);
    upload.clear();
    await page.settle();
    expect([upload.files(), upload.rejections(), page.host.value()]).toEqual([[], [], []]);
    expect(page.host.events.slice(3)).toEqual(['removed a.txt', 'removed b.txt']);
    const open = vi.spyOn(input(), 'click').mockImplementation(() => {});
    upload.browse();
    expect(open).toHaveBeenCalledOnce();
    await page.settle();
    expect(news(), 'or the same words would not be read again').toBe('');
  });

  it('has the words on it in its name, too', async () => {
    @Component({
      imports: [BsFileUpload],
      template: `
        <b id="name">Photos</b>
        <bs-file-upload aria-labelledby="name" />
        <bs-file-upload aria-label="Photos" />
        <label for="tickets">Tickets</label>
        <bs-file-upload inputId="tickets" />
      `,
    })
    class Named {}
    await Page.open(Named);
    const [first, second, third] = document.querySelectorAll('.dropzone');
    const texts = (button: Element) =>
      button
        .getAttribute('aria-labelledby')
        ?.split(' ')
        .map((id) => document.getElementById(id)!.textContent.trim());
    expect(texts(first)).toEqual(['Photos', 'Drop files here or browse']);
    expect(texts(third)).toEqual(['Tickets', 'Drop files here or browse']);
    expect(second.ariaLabel).toBe('Photos, Drop files here or browse');
    await expectAccessible();
  });

  it('may have a place and rows of your own', async () => {
    @Component({
      imports: [BsFileUpload, BsUploadDropzone, BsUploadItem],
      template: `
        <bs-file-upload multiple>
          <ng-template bsUploadDropzone let-browse="browse" let-dragging="dragging">
            <button id="mine" (click)="browse()">{{ dragging ? 'Let go' : 'Choose' }}</button>
          </ng-template>
          <b *bsUploadItem="let item; let remove = remove" (click)="remove()">{{ item.name }}</b>
        </bs-file-upload>
      `,
    })
    class Own {}
    const page = await Page.open(Own);
    expect(zone()).toBeNull();
    const open = vi.spyOn(input(), 'click').mockImplementation(() => {});
    await page.click('#mine');
    expect(open).toHaveBeenCalledOnce();
    drag('dragenter', el('#mine'));
    await page.settle();
    expect(el('#mine').textContent).toBe('Let go');
    drag('dragleave', el('#mine'));
    await choose(page, file('a.txt'), file('b.txt'));
    expect(rows().map((row) => row.textContent!.trim())).toEqual(['a.txt', 'b.txt']);
    await page.click(rows()[0].querySelector('b')!);
    expect(rows().map((row) => row.textContent!.trim())).toEqual(['b.txt']);
  });

  it('takes its texts and its language from the settings', async () => {
    const labels = {
      dropzone: 'فایل را اینجا رها کنید یا',
      browse: 'انتخاب کنید',
      tooLarge: (name: string, max: string) => `${name}: ${max}`,
    };
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ fileUpload: { locale: 'de', labels } })],
    });
    const page = await Page.open(Host, (host) => host.maxFileSize.set(1536));
    expect(zone().textContent!.replace(/\s+/g, ' ').trim()).toBe(
      'فایل را اینجا رها کنید یا انتخاب کنید',
    );
    await choose(page, file('a.txt', { size: 2000 }));
    expect(messages()).toEqual(['a.txt: 1,5 kB']);
  });

  it.each([
    ['light', 'ltr'],
    ['dark', 'rtl'],
  ])('is accessible in %s, %s', async (theme, dir) => {
    const { documentElement: html } = document;
    html.setAttribute('data-bs-theme', theme);
    html.dir = dir;
    onTestFinished(() => {
      html.removeAttribute('data-bs-theme');
      html.dir = '';
    });
    const page = await Page.open(Host, (host) => host.accept.set('.txt'));
    await choose(page, file('a.txt'));
    await drop(page, file('a-very-long-name-'.repeat(20) + '.txt'), file('b.exe'));
    await expectAccessible();
    page.host.showInvalid.set(true);
    await page.settle();
    await expectAccessible();
    expect(zone().ariaInvalid).toBe('true');
    const [name, button] = ['.name', 'button'].map((part) =>
      rows()[1].querySelector(part)!.getBoundingClientRect(),
    );
    expect(dir === 'ltr' ? name.right <= button.left : name.left >= button.right).toBe(true);
    const range = document.createRange();
    range.selectNodeContents(rows()[0].querySelector('.name')!);
    const [text, size] = [range, rows()[0].querySelector('small')!].map((part) =>
      part.getBoundingClientRect(),
    );
    const side = dir === 'ltr' ? 'left' : 'right';
    expect(text[side], 'the name begins where the size does').toBeCloseTo(size[side], 0);
    const { scrollWidth, clientWidth } = html;
    expect(scrollWidth, 'nothing sticks out').toBe(clientWidth);
  });
});

describe('bs-file-upload in a form', () => {
  it('is empty, touched, reset and disabled as any other control', async () => {
    @Component({
      imports: [BsFileUpload, ReactiveFormsModule],
      template: `
        <bs-file-upload multiple [formControl]="control" [valueMapper]="toName" />
        <button id="after">After</button>
      `,
    })
    class Reactive {
      readonly control = new FormControl<string[] | null>(null, Validators.required);
      readonly toName = ({ name }: BsUploadFile) => name;
    }
    const page = await Page.open(Reactive);
    const { control } = page.host;
    expect(control.hasError('required')).toBe(true);
    await choose(page, file('a.txt'), file('b.txt'));
    expect([control.value, control.valid, control.dirty]).toEqual([['a.txt', 'b.txt'], true, true]);
    zone().focus();
    rows()[0].querySelector('button')!.focus();
    // While the picker is open.
    const hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    zone().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    hasFocus.mockRestore();
    expect(control.touched).toBe(false);
    el('#after').focus();
    expect(control.touched).toBe(true);
    for (const row of rows()) await page.click(row.querySelector('button')!);
    expect(control.hasError('required')).toBe(true);

    await choose(page, file('c.txt'));
    control.reset();
    await page.settle();
    expect(rows()).toEqual([]);
    expect(control.value).toBeNull();
    control.disable();
    await page.settle();
    expect(zone().disabled).toBe(true);
  });

  it('forgets what it refused when the form is reset', async () => {
    @Component({
      imports: [BsFileUpload, ReactiveFormsModule],
      template: `<bs-file-upload accept=".txt" [formControl]="control" />`,
    })
    class Reactive {
      readonly control = new FormControl<BsUploadFile | null>(null);
    }
    const page = await Page.open(Reactive);
    await drop(page, file('a.exe'));
    expect(messages()).toHaveLength(1);
    page.host.control.reset();
    await page.settle();
    expect(messages()).toEqual([]);
  });

  it('works with a signal form', async () => {
    @Component({
      imports: [BsFileUpload, FormField],
      template: `
        <bs-file-upload [formField]="fields.pass" />
        <button id="after">After</button>
      `,
    })
    class Signals {
      readonly model = signal<{ pass: BsUploadFile | null }>({ pass: null });
      readonly fields = form(this.model, (path) => required(path.pass));
    }
    const page = await Page.open(Signals);
    const pass = () => page.host.fields.pass();
    expect(pass().valid()).toBe(false);
    await choose(page, file('a.txt'));
    expect(page.host.model().pass!.name).toBe('a.txt');
    expect([pass().valid(), names()]).toEqual([true, ['a.txt']]);
    zone().focus();
    el('#after').focus();
    expect(pass().touched()).toBe(true);
    pass().reset(null);
    await page.settle();
    expect([rows(), pass().valid()]).toEqual([[], false]);
  });

  it('works with ngModel', async () => {
    @Component({
      imports: [BsFileUpload, FormsModule],
      template: `<bs-file-upload [(ngModel)]="value" />`,
    })
    class Model {
      readonly value = signal<BsUploadFile | null>(null);
    }
    const page = await Page.open(Model);
    await choose(page, file('a.txt'));
    expect(page.host.value()!.name).toBe('a.txt');
    expect(names()).toEqual(['a.txt']);
    page.host.value.set(null);
    await page.settle();
    expect(rows()).toEqual([]);
  });
});
