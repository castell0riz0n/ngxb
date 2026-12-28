import { PlatformLocation } from '@angular/common';
import { Component, input, signal, Type, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsMarkdown, BsMarkdownConfig, BsMarkdownHeading, BsMarkdownHtml } from './public-api';

const canvas = Object.assign(document.createElement('canvas'), { width: 40, height: 40 });
const PICTURE = canvas.toDataURL();
const EVERYTHING = `# Trip

Read **this** or [that](https://a.test) with \`npm i\`.

## سفر

سلام \`npm\` world.

- [x] tickets
- [ ] map

3. three
4. four

> [!WARNING]
> Bring a coat.

> سلام

| Day | قیمت |
|:-:|-:|
| 1 | 12 |

\`\`\`ts
const a = 1 < 2;
\`\`\`

![a dot](${PICTURE} "Dot")

---
`;

@Component({
  imports: [BsMarkdown],
  template: `
    <bs-markdown
      [value]="value()"
      [dir]="dir()"
      [html]="html()"
      [sanitizer]="sanitizer()"
      [idPrefix]="idPrefix()"
      [anchors]="anchors()"
      [zoomImages]="zoom()"
      [breaks]="breaks()"
      [linkTarget]="target()"
      (tocChange)="tocs.push($event)"
    />
  `,
})
class Host {
  readonly value = signal<string | null>(EVERYTHING);
  readonly dir = signal<'auto' | 'ltr' | 'rtl'>('auto');
  readonly html = signal<BsMarkdownHtml>('escape');
  readonly sanitizer = signal<((html: string) => string | SafeHtml) | undefined>(undefined);
  readonly idPrefix = signal('');
  readonly anchors = signal(true);
  readonly zoom = signal(false);
  readonly breaks = signal(false);
  readonly target = signal<'_blank' | undefined>(undefined);
  readonly tocs: BsMarkdownHeading[][] = [];
  readonly markdown = viewChild.required(BsMarkdown);
}

const open = (value: string, setup: (host: Host) => void = () => {}) =>
  Page.open(Host, (host) => {
    host.value.set(value);
    setup(host);
  });
const configure = (markdown: BsMarkdownConfig) =>
  TestBed.configureTestingModule({ providers: [provideBsConfig({ markdown })] });
const prose = () => el('.prose');
const probed: string[] = [];
const directionOf = (selector: string) => getComputedStyle(el(selector)).direction;
const left = (selector: string) => {
  const range = document.createRange();
  range.selectNodeContents(el(selector));
  return range.getBoundingClientRect().left;
};

describe('bs-markdown', () => {
  it('draws what people write', async () => {
    const page = await Page.open(Host);
    expect(el('h1').textContent).toContain('Trip');
    expect(prose().querySelector('p')!.textContent!.trim()).toBe('Read this or that with npm i.');
    expect(el<HTMLAnchorElement>('p a').href).toBe('https://a.test/');
    expect(
      [...document.querySelectorAll<HTMLInputElement>('li input')].map((i) => i.checked),
    ).toEqual([true, false]);
    expect(el<HTMLOListElement>('ol').start).toBe(3);
    expect(el('.alert').ariaLabel).toBe('Warning');
    expect(el('.alert').classList).toContain('theme-warning');
    expect(el('th').getAttribute('scope')).toBe('col');
    expect(el('pre').textContent).toBe('const a = 1 < 2;');
    expect(el('img').title).toBe('Dot');
    page.host.value.set(null);
    await page.settle();
    expect(prose().textContent!.trim()).toBe('');
  });

  it('puts no spaces where there are none', async () => {
    await open('a**b**_c_`d`[e](f)~~g~~, h  \ni');
    expect(el('p').textContent!.trim()).toBe('abcdeg, hi');
  });

  it('tells the headings, and leads to them', async () => {
    const page = await open('# One\n\n## Two `x`\n\n[go](#two-x)', (host) =>
      host.idPrefix.set('t-'),
    );
    const toc = [
      { id: 't-one', level: 1, text: 'One' },
      { id: 't-two-x', level: 2, text: 'Two x' },
    ];
    expect(page.host.tocs).toEqual([toc]);
    expect(page.host.markdown().toc()).toEqual(toc);
    expect(el('h2').id).toBe('t-two-x');
    const { pathname, search } = TestBed.inject(PlatformLocation);
    const here = pathname + search;
    expect(el('h2 a').getAttribute('href')).toBe(`${here}#t-two-x`);
    expect(el('h2 a').ariaLabel).toBe('Link to Two x');
    expect(el('p a').getAttribute('href')).toBe(`${here}#t-two-x`);
    page.host.value.update((value) => value + ' more');
    await page.settle();
    expect(page.host.tocs).toHaveLength(1);
    page.host.anchors.set(false);
    await page.settle();
    expect(document.querySelector('h2 a')).toBeNull();
  });

  it('gives the headings to a list above it', async () => {
    @Component({
      imports: [BsMarkdown],
      template: `<p>{{ text.toc().length }}</p>
        <bs-markdown #text="bsMarkdown" value="# a" />`,
    })
    class Contents {}
    await Page.open(Contents);
    expect(el('p').textContent).toBe('1');
  });

  it('opens other sites in a tab when it should', async () => {
    await open('[a](https://a.test) [b](/b)', (host) => host.target.set('_blank'));
    const [a, b] = document.querySelectorAll('a');
    expect([a.target, a.rel]).toEqual(['_blank', 'noopener noreferrer']);
    expect([b.target, b.rel]).toEqual(['', '']);
  });

  it('shows a picture larger', async () => {
    const page = await open(`![a dot](${PICTURE}) [![b](${PICTURE})](c)`, (host) =>
      host.zoom.set(true),
    );
    expect(document.querySelectorAll('.zoom')).toHaveLength(1);
    await page.click('.zoom');
    expect(el<HTMLImageElement>('dialog img').src).toBe(PICTURE);
    await page.press('{Escape}');
    await vi.waitFor(() => expect(document.querySelector('dialog[open]')).toBeNull());
  });
});

describe('directions of bs-markdown', () => {
  it('are found for each block', async () => {
    await open(
      'سلام world\n\n# hello سلام\n\n- سلام\n- hello\n\n> سلام\n\n| سلام | b |\n|-|-|\n| a | b |\n\n`npm` سلام\n\n```\na\n```',
    );
    expect(directionOf('p')).toBe('rtl');
    expect(directionOf('h1')).toBe('ltr');
    expect(directionOf('ul')).toBe('rtl');
    expect(directionOf('li + li')).toBe('ltr');
    expect(directionOf('blockquote')).toBe('rtl');
    expect(getComputedStyle(el('blockquote')).borderRightWidth).toBe('4px');
    expect(directionOf('table')).toBe('rtl');
    // The first column is on the right, and its cells stand in one line.
    expect(el('th').offsetLeft).toBeGreaterThan(el('th + th').offsetLeft);
    expect(getComputedStyle(el('td')).textAlign).toBe('right');
    expect(directionOf('.table-responsive + p')).toBe('rtl');
    expect([directionOf('pre'), directionOf('p code')]).toEqual(['ltr', 'ltr']);
  });

  it.each(['ltr', 'rtl'] as const)('can all be %s, but never that of code', async (dir) => {
    await open('سلام\n\nhello `a`\n\n- hello\n\n```\na\n```', (host) => host.dir.set(dir));
    expect(['p', 'p + p', 'ul', 'li'].map(directionOf)).toEqual([dir, dir, dir, dir]);
    expect([directionOf('pre'), directionOf('p code')]).toEqual(['ltr', 'ltr']);
    expect(getComputedStyle(el('pre')).textAlign).toBe('start');
    expect(left('pre') - el('bs-markdown').getBoundingClientRect().left).toBeLessThan(30);
  });
});

describe('what people should not write into bs-markdown', () => {
  const ATTACKS = [
    '<script>window.pwned = 1</script>',
    '<img src=x onerror="window.pwned = 1">',
    'a <img src=x onerror="window.pwned = 1"> b',
    '<svg onload="window.pwned = 1"><a href="javascript:window.pwned=1"><text>x</text></a></svg>',
    '<iframe srcdoc="<script>parent.pwned = 1</script>"></iframe>',
    '<a href="javascript:window.pwned=1">x</a>',
    '<a href="java&#9;script:window.pwned=1">x</a>',
    '<style>* { display: none }</style>',
    '<form action="https://a.test"><button>x</button></form>',
    '<details ontoggle="window.pwned = 1" open>x</details>',
    '[x](javascript:window.pwned=1)',
    '[x](java&#x0A;script:window.pwned=1)',
    '[x](data:text/html,<script>window.pwned=1</script>)',
    '![x](x" onerror="window.pwned=1)',
    '![x](javascript:window.pwned=1)',
    '```"><img src=x onerror=window.pwned=1>\nx\n```',
    '# <img src=x onerror=window.pwned=1>',
    '| <img src=x onerror=window.pwned=1> |\n|-|\n| a |',
    '<div><p title="</div><img src=x onerror=window.pwned=1>">x</p></div>',
    '<math><mtext><table><mglyph><style><img src=x onerror=window.pwned=1></style></mglyph></table></mtext></math>',
  ];

  it.each(ATTACKS.flatMap((value) => [['escape', value] as const, ['sanitize', value] as const]))(
    'does nothing with html="%s": %s',
    async (html, value) => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      await open(value, (host) => host.html.set(html));
      // Temporary: after which link does Chromium on GitHub hear no clicks any more?
      const links = [...document.querySelectorAll<HTMLElement>('a:not(.anchor)')];
      const hrefs = links.map((link) => link.getAttribute('href') ?? link.outerHTML);
      if (links.length) {
        const hears = async () => {
          const button = document.createElement('button');
          button.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 9999';
          button.textContent = 'probe';
          let heard = false;
          button.onclick = () => (heard = true);
          document.body.append(button);
          await userEvent.click(button, { force: true, timeout: 5_000 }).catch(() => {});
          button.remove();
          return heard;
        };
        const before = await hears();
        const frame = location.href;
        for (const link of links) link.click();
        await new Promise((resolve) => setTimeout(resolve, 200));
        const after = await hears();
        probed.push(
          `PROBE ${JSON.stringify({ html, value, hrefs, before, after, stays: frame === location.href, focus: document.hasFocus() })}`,
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect((window as { pwned?: number }).pwned).toBeUndefined();
      const drawn = [...prose().querySelectorAll('*')];
      expect(
        drawn.filter(
          (e) =>
            /^(script|iframe|style|form|svg|object)$/i.test(e.localName) &&
            !e.closest('bs-copy-button'),
        ),
      ).toEqual([]);
      const attributes = drawn.flatMap((e) => [...e.attributes]);
      expect(attributes.filter(({ name }) => name.startsWith('on'))).toEqual([]);
      expect(attributes.filter(({ value }) => /^\s*java\s*script:/i.test(value))).toEqual([]);
      vi.restoreAllMocks();
    },
  );

  it('tells what the probe found', () => {
    expect.fail(`\n${probed.join('\n')}`);
  });

  it('can be drawn as far as it is harmless, or as the app says', async () => {
    const page = await open('a <u>b</u>', (host) => host.html.set('sanitize'));
    expect(el('u').textContent).toBe('b');
    const seen: string[] = [];
    page.host.sanitizer.set((html) => {
      seen.push(html);
      return TestBed.inject(DomSanitizer).bypassSecurityTrustHtml('<u style="color: red">c</u>');
    });
    await page.settle();
    expect(seen[0]).toContain('<u>b</u>');
    expect(el('u').style.color).toBe('red');
  });
});

describe('code in bs-markdown', () => {
  it('can be copied, and says its language', async () => {
    const written: string[] = [];
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({
      writeText: async (text: string) => void written.push(text),
    } as Clipboard);
    const page = await open('```ts\na < b\n```');
    expect(el('.lang').textContent).toBe('ts');
    await page.click('bs-copy-button button');
    expect(written).toEqual(['a < b']);
    vi.restoreAllMocks();
  });

  it('is coloured by a function of the app, now or later', async () => {
    let answer!: (html: string) => void;
    configure({
      highlight: (code, lang) =>
        lang === 'now'
          ? `<b class="k" onclick="x">${code}</b>`
          : new Promise((resolve) => (answer = resolve)),
    });
    const page = await open('```now\na\n```');
    expect(el('pre code').innerHTML).toBe('<b class="k">a</b>');
    page.host.value.set('```late\na\n```');
    await page.settle();
    expect(el('pre code').innerHTML).toBe('a');
    const first = answer;
    page.host.value.set('```late\nb\n```');
    await page.settle();
    first('<i>old</i>');
    answer('<i>b</i>');
    await vi.waitFor(() => expect(el('pre code').innerHTML).toBe('<i>b</i>'));
  });

  it('stays plain when that fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    configure({
      highlight: (_, lang) => {
        if (lang === 'a') throw new Error('Unknown');
        return Promise.reject(new Error('Unknown'));
      },
    });
    await open('```a\n1\n```\n\n```b\n2\n```');
    await vi.waitFor(() => expect(warn).toHaveBeenCalledTimes(2));
    expect(document.querySelectorAll('pre')[1].textContent).toBe('2');
    vi.restoreAllMocks();
  });

  it('can be a component of the app', async () => {
    @Component({ template: `<p class="chart">{{ lang() }}: {{ code() }}</p>` })
    class Chart {
      readonly code = input.required<string>();
      readonly lang = input.required<string>();
    }
    configure({ blocks: { chart: Chart as Type<Chart> } });
    await open('```chart\n1 2\n```\n\n```constructor\nx\n```');
    expect(el('.chart').textContent).toBe('chart: 1 2');
    expect(document.querySelectorAll('pre')).toHaveLength(1);
  });

  it('draws formulas', async () => {
    configure({ math: (tex, isBlock) => `<em>${isBlock ? 'block' : 'line'} ${tex}</em>` });
    await open('a $x$ b\n\n$$\ny\n$$');
    expect([...document.querySelectorAll('bs-markdown-math em')].map((e) => e.textContent)).toEqual(
      ['line x', 'block y'],
    );
  });
});

describe('bs-markdown for everybody', () => {
  it('takes its texts from the settings', async () => {
    configure({ labels: { callouts: { warning: 'هشدار' } as never, copyCode: 'کپی' } });
    await Page.open(Host);
    expect(el('.callout').textContent).toBe('هشدار');
    expect(el('bs-copy-button button').ariaLabel).toBe('کپی');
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
    await Page.open(Host, (host) => host.zoom.set(true));
    await expectAccessible();
  });

  it('leaves little beside the elements, which Safari and Firefox go through at each new one', async () => {
    await open('A\n\n'.repeat(100));
    const { childNodes, children } = el('.prose');
    expect(children).toHaveLength(100);
    expect(childNodes.length).toBeLessThan(400);
  });

  it('is quick with a long text', async () => {
    const page = await open('');
    const start = performance.now();
    page.host.value.set(
      Array.from({ length: 1000 }, (_, i) => `## H ${i}\n\nA **b** _c_ ${i}.\n`).join('\n'),
    );
    await page.settle();
    const first = performance.now() - start;
    page.host.value.update((value) => value + 'x');
    const again = performance.now();
    await page.settle();
    expect(first).toBeLessThan(3000);
    expect(performance.now() - again).toBeLessThan(1000);
  });
});
