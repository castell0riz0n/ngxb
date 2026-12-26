import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideBsConfig } from '@whiteink/ngxb';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsDialog } from '../dialog/public-api';
import { BsCopy, BsCopyButton } from './public-api';

@Component({
  imports: [BsCopy, BsCopyButton, BsDialog],
  template: `
    <h1>Trip</h1>
    <form (submit)="submits = submits + 1; $event.preventDefault()">
      <button
        id="own"
        class="btn-solid theme-primary"
        #c="bsCopy"
        [bsCopy]="text()"
        copiedDuration="100"
        (copySuccess)="events.push('ok ' + $event)"
        (copyError)="events.push('' + $event)"
      >
        {{ c.copied() ? 'Done' : 'Copy the link' }}
      </button>
    </form>
    <div class="input-group">
      <input class="form-control" aria-label="Link" value="x" />
      <button id="last" class="btn-outline theme-secondary" bsCopy="x">Copy</button>
    </div>
    <bs-copy-button
      text="AB-12"
      [aria-label]="label()"
      size="sm"
      (copySuccess)="events.push('icon ' + $event)"
      (copyError)="events.push('icon failed')"
    />
    <dialog bsDialog aria-label="Code" [(open)]="isOpen">
      <button id="inside" bsCopy="CD-34" (copySuccess)="events.push('inside ' + $event)">C</button>
    </dialog>
  `,
})
class Host {
  readonly text = signal('https://a.test/ش');
  readonly label = signal<string | undefined>(undefined);
  readonly isOpen = signal(false);
  readonly events: string[] = [];
  submits = 0;
}

/** What a browser would put in the clipboard, whichever way the text goes there. */
function watch({ isMissing = false, refuse = false, refuseOld = false } = {}): string[] {
  const written: string[] = [];
  const writeText = vi.fn(async (text: string) => {
    if (refuse) throw new Error('No');
    written.push(text);
  });
  vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue(
    (isMissing ? undefined : { writeText }) as unknown as Clipboard,
  );
  vi.spyOn(document, 'execCommand').mockImplementation(() => {
    const area = document.activeElement as HTMLTextAreaElement;
    if (refuseOld) return false;
    written.push(`old ${area.value.slice(area.selectionStart, area.selectionEnd)}`);
    return true;
  });
  return written;
}

const statusAfter = (element: Element) => element.nextElementSibling!;

describe('[bsCopy]', () => {
  afterEach(() => vi.restoreAllMocks());

  it('copies, says so, and forgets it after a while', async () => {
    const written = watch();
    const page = await Page.open(Host);
    const status = statusAfter(el('#own'));
    expect([status.getAttribute('role'), status.textContent]).toEqual(['status', '']);
    await page.click('#own');
    expect(written).toEqual(['https://a.test/ش']);
    expect(page.host.events).toEqual(['ok https://a.test/ش']);
    expect(page.host.submits).toBe(0);
    await vi.waitFor(() => expect(el('#own').textContent).toContain('Copy the link'));
    expect(status.textContent).toBe('');

    page.host.text.set('new');
    await page.settle();
    el('#own').click();
    await vi.waitFor(() => expect(status.textContent).toBe('Copied'));
    await page.settle();
    expect(written[1]).toBe('new');
  });

  it.each([{ isMissing: true }, { refuse: true }])(
    'goes the old way with %o, and leaves focus where it was',
    async (how) => {
      const written = watch(how);
      const page = await Page.open(Host);
      el('#own').focus();
      await page.press('{Enter}');
      await vi.waitFor(() => expect(written).toEqual(['old https://a.test/ش']));
      expect(document.activeElement).toBe(el('#own'));
      expect(document.querySelector('textarea')).toBeNull();
    },
  );

  it('also goes the old way inside a dialog', async () => {
    const written = watch({ isMissing: true });
    const page = await Page.open(Host, (host) => host.isOpen.set(true));
    await page.click('#inside');
    expect(written).toEqual(['old CD-34']);
    page.host.isOpen.set(false);
    await vi.waitFor(() => expect(el<HTMLDialogElement>('dialog').open).toBe(false));
  });

  it('tells when both ways fail', async () => {
    watch({ refuse: true, refuseOld: true });
    const page = await Page.open(Host);
    await page.click('#own');
    expect(page.host.events).toEqual(['Error: No']);
    expect(statusAfter(el('#own')).textContent).toBe('');
  });

  it('leaves the corners of a group round', async () => {
    await Page.open(Host);
    expect(getComputedStyle(el('#last')).borderStartEndRadius).not.toBe('0px');
    expect(statusAfter(el('.input-group')).getAttribute('role')).toBe('status');
  });

  it('counts the time from the last press', async () => {
    watch();
    await Page.open(Host);
    const copy = () => el('#own').click();
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    copy();
    await wait(60);
    copy();
    await wait(60);
    expect(statusAfter(el('#own')).textContent).toBe('Copied');
  });

  it('keeps quiet when it is gone before the browser answers', async () => {
    let answer!: () => void;
    const clipboard = { writeText: () => new Promise<void>((resolve) => (answer = resolve)) };
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue(clipboard as unknown as Clipboard);
    const page = await Page.open(Host);
    const directive = page.fixture.debugElement.query(By.directive(BsCopy)).injector.get(BsCopy);
    const copied = directive.copy();
    page.fixture.destroy();
    answer();
    await expect(copied).resolves.toBeUndefined();
    expect(directive.copied()).toBe(false);
  });

  it('does not stick out of what scrolls around it', async () => {
    @Component({
      imports: [BsCopy],
      template: `
        <div style="height: 100px; overflow: auto">
          <div style="height: 5000px"></div>
          <button bsCopy="x">Copy</button>
        </div>
      `,
    })
    class Scrolled {}
    await Page.open(Scrolled);
    expect(document.documentElement.scrollHeight).toBeLessThan(5000);
  });

  it('leaves nothing behind', async () => {
    const isThere = signal(true);
    @Component({
      imports: [BsCopy],
      template: `
        @if (isThere()) {
          <button bsCopy="x">Copy</button>
        }
      `,
    })
    class Going {
      readonly isThere = isThere;
    }
    const page = await Page.open(Going);
    expect(document.querySelectorAll('[role=status]')).toHaveLength(1);
    isThere.set(false);
    await page.settle();
    expect(document.querySelectorAll('[role=status]')).toHaveLength(0);
  });
});

describe('bs-copy-button', () => {
  afterEach(() => vi.restoreAllMocks());
  const button = () => el('bs-copy-button button');
  const icon = () => button().querySelector('path')!.getAttribute('d');

  it('has a name, and an icon that changes', async () => {
    const written = watch();
    const page = await Page.open(Host);
    expect(button().ariaLabel).toBe('Copy');
    expect(el('bs-copy-button').hasAttribute('aria-label')).toBe(false);
    expect(button().className).toContain('btn-sm');
    const before = icon();
    await page.click(button());
    expect(written).toEqual(['AB-12']);
    expect(page.host.events).toEqual(['icon AB-12']);
    expect(icon()).not.toBe(before);
    page.host.label.set('Copy the code');
    await page.settle();
    expect(button().ariaLabel).toBe('Copy the code');
  });

  it('passes on that it failed', async () => {
    watch({ refuse: true, refuseOld: true });
    const page = await Page.open(Host);
    await page.click(button());
    expect(page.host.events).toEqual(['icon failed']);
  });

  it('takes its texts from the settings', async () => {
    watch();
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ copyButton: { labels: { copy: 'کپی', copied: 'کپی شد' } } })],
    });
    const page = await Page.open(Host);
    expect(button().ariaLabel).toBe('کپی');
    await page.click(button());
    expect(statusAfter(button()).textContent).toBe('کپی شد');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    onTestFinished(() => document.documentElement.removeAttribute('data-bs-theme'));
    await Page.open(Host);
    await expectAccessible();
  });
});
