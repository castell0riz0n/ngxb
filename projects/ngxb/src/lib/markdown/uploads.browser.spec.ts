import { Component, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsUploadContext, BsUploadFn } from '@whiteink/ngxb/file-upload';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsMarkdownEditor } from './public-api';

interface Stored {
  url: string;
}
interface Upload {
  file: File;
  context: BsUploadContext<Stored>;
  succeed: (url: string) => void;
  fail: () => void;
}

@Component({
  imports: [BsMarkdownEditor, ReactiveFormsModule],
  template: `
    <h1>Trip</h1>
    @if (isThere()) {
      <bs-markdown-editor
        aria-label="Text"
        inputId="text"
        [formControl]="control"
        [uploadFn]="uploadFn()"
        [accept]="accept()"
        [maxFileSize]="10"
        (uploadStart)="log('start', $event)"
        (uploadSuccess)="log('success', $event)"
        (uploadError)="log('error', $event)"
        (uploadCancel)="log('cancel', $event)"
        (fileRejected)="log($event.reason, $event.file)"
      />
    }
  `,
})
class Host {
  readonly control = new FormControl('');
  readonly isThere = signal(true);
  readonly accept = signal('image/*');
  readonly uploads: Upload[] = [];
  readonly events: string[] = [];
  readonly values: (string | null)[] = [];
  readonly uploadFn = signal<BsUploadFn<Stored> | undefined>(
    (file, context) =>
      new Promise((resolve, reject) =>
        this.uploads.push({ file, context, succeed: (url) => resolve({ url }), fail: reject }),
      ),
  );
  readonly editor = viewChild.required<BsMarkdownEditor<Stored>>(BsMarkdownEditor);
  constructor() {
    this.control.valueChanges.subscribe((value) => this.values.push(value));
  }
  log(name: string, { name: file }: { name: string }): void {
    this.events.push(`${name} ${file}`);
  }
}

const open = (value = '', setup: (host: Host) => void = () => {}) =>
  Page.open(Host, (host) => {
    host.control.setValue(value);
    host.values.length = 0;
    setup(host);
  });
const field = () => el<HTMLTextAreaElement>('#text');
const picture = (name = 'a.png', size = 1) =>
  new File(['x'.repeat(size)], name, { type: 'image/png' });
const rows = () =>
  [...document.querySelectorAll('bs-upload-rows li')].map((row) => row.textContent!.trim());
const data = (files: File[], texts: Record<string, string> = {}) => {
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  for (const [type, text] of Object.entries(texts)) transfer.setData(type, text);
  return transfer;
};
const paste = (clipboardData: DataTransfer) => {
  const event = new ClipboardEvent('paste', { clipboardData, cancelable: true, bubbles: true });
  field().dispatchEvent(event);
  return event;
};
const drag = (type: string, dataTransfer: DataTransfer) => {
  const event = new DragEvent(type, { dataTransfer, cancelable: true, bubbles: true });
  field().dispatchEvent(event);
  return event;
};
const caretAt = (position: number) => {
  field().focus();
  field().setSelectionRange(position, position);
};

describe('BsMarkdownEditor with files', () => {
  it('sends a picture, and puts it where the caret was', async () => {
    const page = await open('one two');
    const { control, uploads, events, values } = page.host;
    caretAt(4);
    expect(paste(data([picture()])).defaultPrevented).toBe(true);
    await page.settle();
    expect(field().value).toMatch(/^one !\[a\.png\]\(bs-upload-\d+\)two$/);
    expect(rows()).toEqual(['a.png']);
    expect(control.value).toBe('one two');
    expect(control.errors).toEqual({ bsUploading: true });
    await expectAccessible();
    // People go on writing meanwhile.
    caretAt(field().value.length);
    await page.press('!');
    expect(control.value).toBe('one two!');
    uploads[0].context.progress(1, 2);
    uploads[0].succeed('/files/a (1).png');
    await expect.poll(() => control.value).toBe('one ![a.png](/files/a%20%281%29.png)two!');
    await page.settle();
    expect(field().value).toBe(control.value);
    expect(field().selectionStart).toBe(field().value.length);
    expect(rows()).toEqual([]);
    expect(control.errors).toBeNull();
    expect(events).toEqual(['start a.png', 'success a.png']);
    expect(values.some((value) => value!.includes('bs-upload'))).toBe(false);
    expect(document.body.textContent).toContain('a.png is uploaded.');
  });

  it('undoes a picture, whose sign never comes back', async () => {
    const page = await open('a');
    caretAt(1);
    page.host.editor().upload([picture()]);
    await page.settle();
    caretAt(1);
    await page.press('b');
    page.host.uploads[0].succeed('/a.png');
    await expect.poll(() => field().value).toBe('ab![a.png](/a.png)');
    page.host.editor().undo();
    expect(page.host.control.value).toBe('a![a.png](/a.png)');
    page.host.editor().undo();
    expect(page.host.control.value).toBe('a');
    page.host.editor().redo();
    expect(page.host.control.value).toBe('a![a.png](/a.png)');
  });

  it('stops when the sign goes, by hand, by undo or from the app', async () => {
    const page = await open('a');
    const { uploads, events, control } = page.host;
    const start = async () => {
      caretAt(1);
      page.host.editor().upload([picture()]);
      await page.settle();
    };
    await start();
    await page.press('{Control>}a{/Control}x');
    expect(uploads[0].context.signal.aborted).toBe(true);
    expect([rows(), control.errors, control.value]).toEqual([[], null, 'x']);
    page.host.editor().undo();
    await page.settle();
    expect(field().value).toBe('a');

    await start();
    page.host.editor().undo();
    await page.settle();
    expect(uploads[1].context.signal.aborted).toBe(true);
    page.host.editor().redo();
    expect(field().value).toBe('a');

    await start();
    control.setValue('new');
    await page.settle();
    expect(uploads[2].context.signal.aborted).toBe(true);
    expect(field().value).toBe('new');
    expect(events.filter((event) => event.startsWith('cancel')).length).toBe(3);
  });

  it('can be canceled, tried again and taken away', async () => {
    const page = await open('a');
    const { uploads, control, events } = page.host;
    caretAt(1);
    page.host.editor().upload([picture('b.png'), picture('c.png')]);
    await page.settle();
    expect(field().value.split('\n').length).toBe(2);
    await page.click('[aria-label="Cancel b.png"]');
    expect(uploads[0].context.signal.aborted).toBe(true);
    expect(rows()).toEqual(['c.png']);
    expect(document.activeElement).toBe(field());
    uploads[1].fail();
    await expect.poll(rows).toEqual(['c.png could not be uploaded.']);
    await page.settle();
    expect(control.errors).toEqual({ bsUploadFailed: { count: 1 } });
    expect(document.querySelector('[role=alert]')!.textContent).toContain('c.png');
    await expectAccessible();
    await page.click('[aria-label="Try c.png again"]');
    expect(control.errors).toEqual({ bsUploading: true });
    uploads[2].fail();
    await expect.poll(rows).toEqual(['c.png could not be uploaded.']);
    await page.click('[aria-label="Remove c.png"]');
    expect(control.errors).toBeNull();
    expect(field().value.trim()).toBe('a');
    expect(events).toEqual([
      'start b.png',
      'start c.png',
      'cancel b.png',
      'error c.png',
      'start c.png',
      'error c.png',
    ]);
  });

  it('says why a file is not taken', async () => {
    const page = await open('');
    page.host.editor().upload([picture('big.png', 11), new File(['x'], 'a.txt')]);
    await page.settle();
    expect(rows()).toEqual([
      'big.png is larger than 10 bytes.',
      'a.txt is not of an accepted type.',
    ]);
    expect(page.host.events).toEqual(['size big.png', 'type a.txt']);
    expect(field().value).toBe('');
    page.host.accept.set('');
    await page.settle();
    page.host.editor().upload([new File(['x'], 'a [1].txt')]);
    await page.settle();
    expect(rows()).toEqual(['a [1].txt']);
    page.host.uploads[0].succeed('/a.txt');
    await expect.poll(() => field().value).toBe('[a \\[1\\].txt](/a.txt)');
  });

  it('takes what is dropped, and never leaves the page for a file', async () => {
    const page = await open('');
    const files = data([picture()]);
    drag('dragenter', files);
    const over = drag('dragover', files);
    expect(over.defaultPrevented).toBe(true);
    await page.settle();
    expect(el('bs-markdown-editor').classList).toContain('is-dragging');
    expect(drag('drop', files).defaultPrevented).toBe(true);
    await page.settle();
    expect(el('bs-markdown-editor').classList).not.toContain('is-dragging');
    expect(rows()).toEqual(['a.png']);
    page.host.uploadFn.set(undefined);
    await page.settle();
    expect(drag('drop', files).defaultPrevented).toBe(true);
    expect(rows()).toEqual(['a.png']);
    // A text is the matter of the browser.
    expect(drag('dragover', data([], { 'text/plain': 'a' })).defaultPrevented).toBe(false);
  });

  it('prefers a text to a picture of it', async () => {
    await open('');
    const event = paste(data([picture()], { 'text/plain': 'a table' }));
    expect(event.defaultPrevented).toBe(false);
    expect(rows()).toEqual([]);
  });

  it('waits for a method of input', async () => {
    const page = await open('');
    page.host.editor().upload([picture()]);
    await page.settle();
    field().dispatchEvent(new CompositionEvent('compositionstart'));
    page.host.uploads[0].succeed('/a.png');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(field().value).toContain('bs-upload');
    field().dispatchEvent(new CompositionEvent('compositionend'));
    expect(field().value).toBe('![a.png](/a.png)');
    expect(page.host.control.value).toBe('![a.png](/a.png)');
  });

  it('stops everything when it goes', async () => {
    const page = await open('');
    page.host.editor().upload([picture()]);
    await page.settle();
    page.host.isThere.set(false);
    await page.settle();
    expect(page.host.uploads[0].context.signal.aborted).toBe(true);
    page.host.uploads[0].succeed('/a.png');
    await page.settle();
    expect(page.host.events).toEqual(['start a.png']);
    expect(page.host.control.value).toBe('');
  });

  it('gives the address and nothing else to a button for pictures', async () => {
    const page = await open('', (host) => host.uploadFn.set(undefined));
    await page.click('[aria-label="Picture"]');
    expect(field().value).toBe('![](url)');
  });
});
