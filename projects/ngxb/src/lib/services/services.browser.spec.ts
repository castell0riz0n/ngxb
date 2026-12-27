import { Component, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { server, userEvent } from 'vitest/browser';
import { page as window_ } from 'vitest/browser';
import { el, Page } from '../../../testing/dom';
import {
  BsBreakpointService,
  BsBroadcastService,
  BsClipboardService,
  BsDownloadService,
  BsFullscreenService,
  BsHotkeysService,
  BsPrintService,
  BsScrollService,
} from './public-api';

afterEach(() => vi.restoreAllMocks());

describe('BsBreakpointService', () => {
  afterEach(() => window_.viewport(1280, 800));

  it.each([
    [500, 'xs', [true, false, false]],
    [800, 'md', [false, true, false]],
    [1100, 'lg', [false, false, true]],
    [1600, '2xl', [false, false, true]],
  ] as const)('at %i pixels', async (width, name, kinds) => {
    const size = TestBed.inject(BsBreakpointService);
    await window_.viewport(width, 700);
    await vi.waitFor(() => expect(size.currentBreakpoint()).toBe(name));
    expect([size.isMobile(), size.isTablet(), size.isDesktop()]).toEqual(kinds);
    await vi.waitFor(() => expect(size.viewportSize()).toEqual({ width, height: 700 }));
    expect(size.matches('(orientation: landscape)')()).toBe(width > 700);
  });
});

@Component({
  template: `
    <input id="field" aria-label="Field" />
    <div id="part" tabindex="0">Part</div>
    <button id="button">Button</button>
    <kbd>{{ hotkeys.shortcuts()[0]?.label }}</kbd>
  `,
})
class Keys {
  readonly hotkeys = inject(BsHotkeysService);
  readonly log: string[] = [];

  constructor() {
    const add = (keys: string, more = {}) =>
      this.hotkeys.register({ keys, ...more }, () => this.log.push(keys));
    add('g i');
    add('i');
    add('shift+?');
    add('Control+S', { allowInInputs: true });
  }
}

describe('BsHotkeysService', () => {
  it('runs single keys and sequences, but not in fields', async () => {
    const page = await Page.open(Keys);
    await page.click('#button');
    await page.press('gi');
    await page.press('i');
    await page.press('{Shift>}?{/Shift}');
    expect(page.host.log).toEqual(['g i', 'i', 'shift+?']);
    await page.click('#field');
    await page.press('i{Control>}s{/Control}');
    expect(el<HTMLInputElement>('#field').value).toBe('i');
    expect(page.host.log.slice(3)).toEqual(['Control+S']);
  });

  it('a part of the page can have its own, and the last one wins', async () => {
    const page = await Page.open(Keys);
    const end = page.host.hotkeys.register({ keys: 'i', within: el('#part') }, () =>
      page.host.log.push('part'),
    );
    await page.click('#part');
    await page.press('i');
    await page.click('#button');
    await page.press('i');
    end();
    await page.click('#part');
    await page.press('i');
    expect(page.host.log).toEqual(['part', 'i', 'i']);
  });

  it('forgets the shortcuts of a component that is gone', async () => {
    const page = await Page.open(Keys);
    const { hotkeys } = page.host;
    expect(hotkeys.getRegisteredShortcuts().map(({ keys }) => keys)).toContain('g i');
    page.fixture.destroy();
    expect(hotkeys.shortcuts()).toEqual([]);
  });
});

describe('BsScrollService', () => {
  @Component({
    template: `
      <div id="box" style="height: 100px; overflow: auto; border: 5px solid">
        <div style="height: 400px"></div>
        <p id="target">Here</p>
        <div style="height: 400px"></div>
      </div>
      <div style="height: 3000px"></div>
    `,
  })
  class Long {}

  it('scrolls the page or a part of it', async () => {
    await Page.open(Long);
    const scroll = TestBed.inject(BsScrollService);
    const box = el('#box');
    const at = () => el('#target').getBoundingClientRect().top;
    scroll.scrollToElement('#target', { container: box, offset: 10, behavior: 'instant' });
    expect(at() - box.getBoundingClientRect().top - box.clientTop).toBeCloseTo(10, 0);
    window.scrollTo(0, 500);
    scroll.scrollToTop('instant');
    expect(window.scrollY).toBe(0);
    expect(scroll.scrollToElement('#nothing')).toBe(false);
  });

  it('counts who keeps the page from scrolling', async () => {
    await Page.open(Long);
    const scroll = TestBed.inject(BsScrollService);
    const isStill = () => getComputedStyle(document.documentElement).overflowY === 'hidden';
    scroll.lock('menu');
    scroll.lock();
    scroll.unlock('menu');
    scroll.unlock('menu');
    expect([scroll.isLocked(), isStill()]).toEqual([true, true]);
    scroll.unlock();
    expect([scroll.isLocked(), isStill()]).toEqual([false, false]);
  });
});

describe('BsClipboardService', () => {
  it('tells for a moment that it copied, and never fails', async () => {
    const writeText = vi.fn(async (_: string) => {});
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as never);
    const clipboard = TestBed.inject(BsClipboardService);
    expect(await clipboard.writeText('AB', { resetAfterMs: 20 })).toEqual({ ok: true });
    expect([clipboard.isCopied(), clipboard.lastCopied()]).toEqual([true, 'AB']);
    await vi.waitFor(() => expect(clipboard.isCopied()).toBe(false));
    const error = new Error('No');
    writeText.mockRejectedValue(error);
    vi.spyOn(document, 'execCommand').mockReturnValue(false);
    expect(await clipboard.writeText('CD')).toEqual({ ok: false, error });
    expect(clipboard.lastCopied()).toBe('AB');
    expect(await clipboard.readText()).toMatchObject({ ok: false, text: '' });
  });
});

describe('BsBroadcastService', () => {
  // Another context, as another tab would be.
  const other = (name: string) => {
    const channel = new BroadcastChannel(name);
    const heard: unknown[] = [];
    channel.onmessage = ({ data }) => heard.push(data);
    return { channel, heard };
  };

  it('talks to other tabs, and not to itself', async () => {
    const broadcast = TestBed.inject(BsBroadcastService);
    const { channel, heard } = other('app');
    const last = broadcast.toSignal('app', 'nothing');
    broadcast.send('app', { logout: true });
    await vi.waitFor(() => expect(heard).toEqual([{ logout: true }]));
    expect(last()).toBe('nothing');
    channel.postMessage('dark');
    await vi.waitFor(() => expect(last()).toBe('dark'));
    channel.close();
  });

  it('works without channels', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const last = TestBed.inject(BsBroadcastService).toSignal('app', 0);
    TestBed.inject(BsBroadcastService).send('app', 1);
    const [key, newValue] = setItem.mock.calls[0];
    window.dispatchEvent(new StorageEvent('storage', { key, newValue }));
    expect(last()).toBe(1);
    expect(localStorage.getItem(key)).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe('BsDownloadService', () => {
  it('saves a file that Excel can read', async () => {
    const blobs: Blob[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      blobs.push(blob as Blob);
      return 'blob:x';
    });
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    const download = TestBed.inject(BsDownloadService);
    download.downloadCsv([{ نام: 'سارا' }], 'people.csv');
    download.downloadJson({ a: 1 }, 'a.json', false);
    expect(names).toEqual(['people.csv', 'a.json']);
    const bytes = new Uint8Array(await blobs[0].arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(await blobs[1].text()).toBe('{"a":1}');
  });
});

describe('BsPrintService', () => {
  @Component({
    template: `
      <div dir="rtl">
        <section id="invoice" class="card">
          <input aria-label="Name" value="old" />
          <input type="checkbox" aria-label="Paid" />
        </section>
      </div>
      <ng-template #sheet
        ><p>{{ text() }}</p></ng-template
      >
    `,
  })
  class Invoice {
    readonly text = signal('From a template');
    readonly sheet = viewChild.required<TemplateRef<unknown>>('sheet');
  }

  /** What stands in the frame when it is printed. */
  function watch() {
    const seen: { html: string; dir: string; title: string; border: string; name?: string }[] = [];
    const append = document.body.append.bind(document.body);
    vi.spyOn(document.body, 'append').mockImplementation((...nodes) => {
      append(...nodes);
      const frame = nodes[0] as HTMLIFrameElement;
      const target = frame.contentWindow!;
      target.print = () => {
        const { body, documentElement, title } = target.document;
        seen.push({
          html: body.innerHTML,
          dir: documentElement.dir,
          title,
          border: target.getComputedStyle(body.firstElementChild!).borderTopWidth,
          name: body.querySelector('input')?.value,
        });
        target.dispatchEvent(new Event('afterprint'));
      };
    });
    return seen;
  }

  it('prints an element as it looks and with what was typed', async () => {
    const page = await Page.open(Invoice);
    await userEvent.fill(el('input'), 'Sara');
    const seen = watch();
    await TestBed.inject(BsPrintService).print(el('#invoice'), { title: 'Invoice 12' });
    expect(seen).toMatchObject([{ dir: 'rtl', title: 'Invoice 12', border: '1px', name: 'Sara' }]);
    await TestBed.inject(BsPrintService).print(page.host.sheet());
    expect(seen[1].html).toContain('From a template');
    expect(document.querySelector('iframe[sandbox]')).toBeNull();
  });

  it('runs no scripts of the HTML that it gets', async () => {
    const seen = watch();
    const text =
      '<img src="data:," onerror="parent.wasRun = true"><script>parent.wasRun = 1</script>';
    await TestBed.inject(BsPrintService).print(text, { dir: 'ltr', styles: 'p { color: red }' });
    expect(seen.length).toBe(1);
    expect((window as { wasRun?: unknown }).wasRun).toBeUndefined();
  });

  // Firefox opens a dialog, also without a window, and stands still until someone closes it.
  it.skipIf(server.browser === 'firefox')('can really print from a frame without scripts', () => {
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-same-origin allow-modals');
    document.body.append(frame);
    expect(() => frame.contentWindow!.print()).not.toThrow();
    frame.remove();
  });
});

it('BsFullscreenService says when the browser refuses', async () => {
  vi.spyOn(HTMLElement.prototype, 'requestFullscreen').mockRejectedValue(new TypeError('No'));
  const screen = TestBed.inject(BsFullscreenService);
  expect(await screen.enter()).toBe(false);
  expect(screen.isFullscreen()).toBe(false);
  await screen.exit();
});
