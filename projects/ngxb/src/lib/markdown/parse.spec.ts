import { parseMarkdown } from './parse';
import type { MarkdownNode } from './parse';

const parse = (text: string, options: Partial<Parameters<typeof parseMarkdown>[1]> = {}) =>
  parseMarkdown(text, { html: 'escape', breaks: false, math: false, idPrefix: '', ...options });
const nodes = (text: string, options = {}) => parse(text, options).nodes;
const inline = (text: string) => (nodes(text)[0] as { children: MarkdownNode[] }).children;
const text = (value: string) => ({ type: 'text', text: value });

describe('the text of Markdown', () => {
  it('says signs as people see them, once', () => {
    expect(inline('a &amp; b &lt;i&gt; &copy; "q" < 5 & 6')).toEqual([
      text('a & b <i> © "q" < 5 & 6'),
    ]);
    expect(inline('می&zwnj;روم')).toEqual([text('می\u200cروم')]);
    expect(inline('می&#x200c;روم می‌روم')).toEqual([text('می\u200cروم می\u200cروم')]);
    expect(inline('&amp;lt; &nothing;')).toEqual([text('&lt; &nothing;')]);
  });

  it('leaves code alone', () => {
    expect(inline('`a &amp; <b>`')).toEqual([{ type: 'code', text: 'a &amp; <b>' }]);
    expect(nodes('```ts title\nif (a < b && c) {}\n```')).toEqual([
      { type: 'fence', code: 'if (a < b && c) {}', lang: 'ts' },
    ]);
  });

  it('knows emphasis, breaks and escapes', () => {
    expect(inline('**a** _b_ ~~c~~ \\*d\\*  \ne')).toEqual([
      { type: 'strong', children: [text('a')] },
      text(' '),
      { type: 'em', children: [text('b')] },
      text(' '),
      { type: 'del', children: [text('c')] },
      text(' *d*'),
      { type: 'br' },
      text('e'),
    ]);
  });
});

describe('links and pictures', () => {
  it('reads addresses and titles', () => {
    expect(inline('[a](https://a.test/?x&amp;y "t &quot;")')).toEqual([
      {
        type: 'link',
        href: 'https://a.test/?x&y',
        title: 't "',
        children: [text('a')],
      },
    ]);
    expect(inline('https://a.test/?x=1&y=2')).toMatchObject([{ href: 'https://a.test/?x=1&y=2' }]);
    expect(inline('![a *b*](c.png)')).toEqual([
      { type: 'image', src: 'c.png', alt: 'a b', title: null, isLinked: false },
    ]);
    expect(inline('[**![a](b.png)**](c)')).toMatchObject([
      { children: [{ children: [{ type: 'image', isLinked: true }] }] },
    ]);
  });

  it.each([
    'javascript:alert(1)',
    'java&#10;script:alert(1)',
    'data:text/html,x',
    '&#106;avascript:x',
  ])('keeps only the text of a link to %s', (url) => {
    expect(JSON.stringify(nodes(`[a](<${url}>)`))).not.toContain('"link"');
    expect(JSON.stringify(nodes(`![a](<${url}>)`))).not.toContain('"image"');
  });
});

describe('blocks', () => {
  it('gives headings an id of their own', () => {
    const { toc } = parse(
      '# Hello, *World*!\n\n## سلام دنیا\n\n## می‌روم\n\n# Hello world\n\n# !',
      {
        idPrefix: 'doc-',
      },
    );
    expect(toc).toEqual([
      { id: 'doc-hello-world', level: 1, text: 'Hello, World!' },
      { id: 'doc-سلام-دنیا', level: 2, text: 'سلام دنیا' },
      { id: 'doc-میروم', level: 2, text: 'می\u200cروم' },
      { id: 'doc-hello-world-1', level: 1, text: 'Hello world' },
      { id: 'doc-section', level: 1, text: '!' },
    ]);
  });

  it('knows lists, and which tasks are done', () => {
    expect(nodes('3. a\n4. b')).toMatchObject([
      { type: 'list', isOrdered: true, start: 3, items: [{ isDone: null }, { isDone: null }] },
    ]);
    expect(nodes('- [x] a\n- [ ] b\n\n  c')).toMatchObject([
      {
        type: 'list',
        isOrdered: false,
        items: [{ isDone: true }, { isDone: false, children: [{ type: 'paragraph' }, {}] }],
      },
    ]);
    expect(JSON.stringify(nodes('- [x] a'))).not.toContain('checkbox');
  });

  it('knows tables, with sides that follow the direction', () => {
    expect(nodes('| a | b | c |\n|:-|:-:|-:|\n| 1 | 2 | 3 |')).toMatchObject([
      {
        type: 'table',
        head: [{ align: null }, { align: 'center' }, { align: 'end' }],
        rows: [[{ children: [text('1')] }, {}, {}]],
      },
    ]);
  });

  it.each(['NOTE', 'tip', 'IMPORTANT', 'WARNING', 'CAUTION'])('knows the callout %s', (kind) => {
    expect(nodes(`> [!${kind}]\n> Read **this**`)).toMatchObject([
      {
        type: 'callout',
        kind: kind.toLowerCase(),
        children: [{ children: [text('Read '), { type: 'strong' }] }],
      },
    ]);
    expect(nodes(`> [!${kind}]\n>\n> a`, { breaks: true })).toMatchObject([
      { type: 'callout', children: [{ children: [text('a')] }] },
    ]);
  });

  it('leaves other quotes alone', () => {
    expect(nodes('> [!OTHER] a')).toMatchObject([{ type: 'quote' }]);
    expect(nodes('> [!NOTE] a')).toMatchObject([{ type: 'quote' }]);
    expect(nodes('>')).toMatchObject([{ type: 'quote' }]);
  });
});

describe('directions', () => {
  it.each([
    ['> `npm` سلام world', 'rtl'],
    ['> 12. Hello سلام', 'ltr'],
    ['- שלום\n- b', 'rtl'],
    ['| سلام |\n|-|\n| a |', 'rtl'],
    ['> 12 + 3', null],
  ])('of %s is %s', (source, direction) => {
    expect(nodes(source)).toMatchObject([{ direction }]);
  });

  it('knows a list whose items go both ways', () => {
    expect(nodes('- سلام\n- hello')).toMatchObject([{ isMixed: true }]);
    expect(nodes('- سلام\n- ۱۲')).toMatchObject([{ isMixed: false }]);
  });
});

describe('HTML in Markdown', () => {
  it('is text', () => {
    expect(inline('a <b onclick="x">c</b>')).toEqual([text('a <b onclick="x">c</b>')]);
    expect(nodes('<script>alert(1)</script>')).toEqual([
      { type: 'paragraph', children: [text('<script>alert(1)</script>')] },
    ]);
    expect(nodes('<!-- for\nme -->\n\na')).toHaveLength(1);
  });

  it('stays in one piece when it is wanted', () => {
    const source = 'a\n\n<details>\n<summary>s</summary>\n\n**b**\n\n</details>\n\nc <i>d</i>\n\ne';
    expect(nodes(source, { html: 'sanitize' })).toMatchObject([
      { type: 'paragraph' },
      {
        type: 'html',
        html: expect.stringMatching(/^<details>[^]*<strong>b<\/strong>[^]*<\/details>/),
      },
      { type: 'html', html: expect.stringContaining('<i>d</i>') },
      { type: 'paragraph' },
    ]);
  });

  it('may never be closed', () => {
    expect(nodes('<div>\n\na\n\nb', { html: 'sanitize' })).toHaveLength(1);
    expect(nodes('<br>\n\na', { html: 'sanitize' })).toMatchObject([{}, { type: 'paragraph' }]);
  });
});

describe('formulas', () => {
  const math = (tex: string, isBlock: boolean) => ({ type: 'math', tex, isBlock });
  it('are read only when someone draws them', () => {
    expect(inline('a $x_1$ b')).toEqual([text('a $x_1$ b')]);
    expect(nodes('a $x_1$ b', { math: true })).toMatchObject([
      { children: [text('a '), math('x_1', false), text(' b')] },
    ]);
    expect(nodes('$$\na < b\n$$', { math: true })).toEqual([math('a < b', true)]);
  });

  it('stay text inside of raw HTML', () => {
    expect(nodes('<i>a</i> $x<y$', { math: true, html: 'sanitize' })).toMatchObject([
      { type: 'html', html: expect.stringContaining('$x&lt;y$') },
    ]);
  });

  it('are no prices', () => {
    expect(nodes('It is $5 or $6.', { math: true })).toMatchObject([
      { children: [text('It is $5 or $6.')] },
    ]);
  });
});

it('reads nothing from nothing', () => {
  expect(parse('')).toEqual({ nodes: [], toc: [] });
});
