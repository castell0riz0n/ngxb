import { Component, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsUploadContext, BsUploadFn } from '@whiteink/ngxb/file-upload';
import { expectAccessible } from '../../../testing/a11y';
import { clipboardEvent, el, Page } from '../../../testing/dom';
import { BsRichEditor } from './public-api';

interface Upload {
  context: BsUploadContext<string>;
  succeed: (url: string) => void;
  fail: () => void;
}

@Component({
  imports: [BsRichEditor, ReactiveFormsModule],
  template: `
    <h1>Trip</h1>
    @if (isThere()) {
      <bs-rich-editor
        aria-label="Text"
        inputId="text"
        [formControl]="control"
        [uploadFn]="uploadFn"
        (uploadCancel)="canceled.push($event.name)"
      />
    }
  `,
})
class Host {
  readonly control = new FormControl('');
  readonly isThere = signal(true);
  readonly uploads: Upload[] = [];
  readonly canceled: string[] = [];
  readonly uploadFn: BsUploadFn<string> = (_, context) =>
    new Promise((succeed, fail) => this.uploads.push({ context, succeed, fail }));
  readonly editor = viewChild.required<BsRichEditor<string>>(BsRichEditor);
}

const open = (value = '') => Page.open(Host, (host) => host.control.setValue(value));
const text = () => el('#text');
const places = () => [...text().querySelectorAll<HTMLElement>('.ngxb-upload')];
const picture = () => new File(['x'], 'a.png', { type: 'image/png' });
const paper = () => new File(['x'], 'b.pdf', { type: 'application/pdf' });
const end = async (page: Page<Host>, element = text().lastElementChild!) => {
  text().focus();
  getSelection()!.selectAllChildren(element);
  getSelection()!.collapseToEnd();
  // ProseMirror reads the caret 20 ms after it gets the focus. Nobody pastes sooner.
  await new Promise((resolve) => setTimeout(resolve, 50));
  await page.settle();
};

describe('BsRichEditor with files', () => {
  it('shows a picture that is pasted, and has it in the value only later', async () => {
    const page = await open('one');
    const { control, uploads } = page.host;
    await end(page);
    const clipboardData = new DataTransfer();
    clipboardData.items.add(picture());
    text().dispatchEvent(clipboardEvent('paste', clipboardData));
    await page.settle();
    expect(places()).toHaveLength(1);
    expect(places()[0].querySelector('img')!.src).toMatch(/^blob:/);
    expect(control.value).toBe('one');
    expect(control.errors).toEqual({ bsUploading: true });
    await expectAccessible();
    // People go on writing meanwhile.
    await page.press('!');
    expect(control.value).toBe('<p dir="auto">one!</p>');
    uploads[0].context.progress(1, 2);
    await page.settle();
    expect((places()[0].lastElementChild as HTMLElement).style.inlineSize).toBe('50%');
    uploads[0].succeed('/a.png');
    await expect
      .poll(() => control.value)
      .toBe('<p dir="auto">one!</p><figure class="figure"><img src="/a.png" alt=""></figure>');
    await page.settle();
    expect(places()).toHaveLength(0);
    expect(control.errors).toBeNull();
    page.host.editor().run('undo');
    expect(control.value).not.toContain('figure');
  });

  it('makes a link of a file that is dropped, where it is dropped', async () => {
    const page = await open('<p dir="auto">one</p><p dir="auto">two</p>');
    const { control, uploads } = page.host;
    await end(page);
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(paper());
    const box = text().firstElementChild!.getBoundingClientRect();
    text().firstElementChild!.dispatchEvent(
      new DragEvent('drop', {
        dataTransfer,
        clientX: box.left + 1,
        clientY: box.top + 5,
        cancelable: true,
        bubbles: true,
      }),
    );
    await page.settle();
    uploads[0].succeed('/b.pdf');
    await expect
      .poll(() => control.value)
      .toBe('<p dir="auto"><a href="/b.pdf" download="">b.pdf</a>one</p><p dir="auto">two</p>');
  });

  it('stops when its place goes, by hand or from the app', async () => {
    const page = await open('one');
    const { control, uploads, canceled } = page.host;
    await end(page);
    page.host.editor().upload([paper()]);
    await page.settle();
    await page.press('{Control>}a{/Control}x');
    expect(uploads[0].context.signal.aborted).toBe(true);
    expect(control.errors).toBeNull();
    page.host.editor().upload([picture()]);
    await page.settle();
    control.setValue('new');
    await page.settle();
    expect(uploads[1].context.signal.aborted).toBe(true);
    expect(canceled).toEqual(['b.pdf', 'a.png']);
    expect(control.value).toBe('new');
  });

  it('can be tried again and taken away', async () => {
    const page = await open('one');
    const { control, uploads } = page.host;
    page.host.editor().upload([picture()]);
    await page.settle();
    uploads[0].fail();
    await expect.poll(() => places()[0]?.classList.contains('has-failed')).toBe(true);
    expect(control.errors).toEqual({ bsUploadFailed: { count: 1 } });
    await expectAccessible();
    await page.click('[aria-label="Try a.png again"]');
    expect(places()[0].classList).not.toContain('has-failed');
    uploads[1].fail();
    await expect.poll(() => document.querySelector('[aria-label="Remove a.png"]')).not.toBeNull();
    await page.click('[aria-label="Remove a.png"]');
    expect(places()).toHaveLength(0);
    expect(control.errors).toBeNull();
  });

  it('stops everything when it goes', async () => {
    const page = await open('one');
    page.host.editor().upload([picture()]);
    await page.settle();
    page.host.isThere.set(false);
    await page.settle();
    expect(page.host.uploads[0].context.signal.aborted).toBe(true);
    page.host.uploads[0].succeed('/a.png');
    await page.settle();
    expect(page.host.control.value).toBe('one');
  });
});
