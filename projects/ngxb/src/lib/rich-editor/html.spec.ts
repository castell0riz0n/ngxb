import { SecurityContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DomSanitizer } from '@angular/platform-browser';
import { directionOf, parseHtml, prettify, textOf, toHtml } from './html';
import { createSchema } from './schema';

const schema = createSchema({
  colors: ['fg-emphasis-danger'],
  highlights: ['bg-subtle-info'],
});
const read = (html: string) => parseHtml(schema, html, 'auto');
const normal = (html: string) => toHtml(read(html));
/** The sanitizer writes some letters as numbers, so what counts is what a browser makes of it. */
const drawn = (html: string) => {
  const box = document.createElement('div');
  box.innerHTML = html;
  return box.innerHTML;
};

/** Every feature, as the editor writes it. */
const PARTS = [
  '<h2 dir="rtl" class="text-center">عنوان</h2>',
  '<p dir="auto">a <strong>b</strong> <em>c</em> <u>d</u> <s>e</s> H<sub>2</sub>O x<sup>2</sup> <code dir="ltr">f()</code></p>',
  '<p dir="rtl">می‌روم <span dir="ltr">SKU-12 (b)</span> و <bdi>Ada</bdi></p>',
  '<p dir="ltr" class="ngxb-justify">a<br>b</p>',
  '<p dir="auto"><span class="fg-emphasis-danger">a</span> <mark>b</mark> <mark class="bg-subtle-info">c</mark></p>',
  '<p dir="auto"><a href="https://a.test/?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">a</a> <a href="/b">b</a> <a href="/c.pdf" download="">c.pdf</a></p>',
  '<ul dir="rtl"><li>یک<ol dir="auto" start="3"><li>two</li></ol></li><li>دو</li></ul>',
  '<ul dir="auto" class="ngxb-tasks"><li>a</li><li class="ngxb-done">b</li></ul>',
  '<blockquote dir="auto"><p>a</p><p class="text-end">b</p></blockquote>',
  '<pre dir="ltr"><code class="language-ts">a  &lt; b\n  c</code></pre>',
  '<pre dir="ltr"><code>a</code></pre>',
  '<hr>',
  '<figure class="figure"><img src="/a.png" alt="A"></figure>',
  '<figure dir="rtl" class="figure text-center"><a href="https://a.test"><img src="https://a.test/a.png" alt="" width="200" height="100"></a><figcaption dir="auto" class="figure-caption">متن</figcaption></figure>',
  '<div class="table-responsive"><table dir="rtl" class="table"><tbody><tr><th colspan="2" dir="auto" scope="col">a</th></tr><tr><th dir="auto" scope="row">b</th><td rowspan="2" dir="ltr" class="text-end">c</td></tr><tr><td dir="auto"><p>d</p><p>e</p></td></tr></tbody></table></div>',
  '<p dir="auto"><br></p><p dir="auto">a</p>',
];

describe('the HTML of the rich editor', () => {
  it.each([...PARTS, PARTS.join('')])('comes back as it was: %s', (html) => {
    expect(normal(html)).toBe(html);
    expect(read(normal(html)).eq(read(html))).toBe(true);
  });

  it.each([...PARTS, PARTS.join('')])('passes the sanitizer of Angular: %s', (html) => {
    const sanitizer = TestBed.inject(DomSanitizer);
    expect(drawn(sanitizer.sanitize(SecurityContext.HTML, html)!)).toBe(drawn(html));
  });

  it('is empty when nothing is in it', () => {
    for (const html of ['', '<p></p>', '<p><br></p>', '<p dir="rtl"></p>', ' \n ', '<div></div>'])
      expect(normal(html)).toBe('');
  });

  it.each([
    ['a', '<p dir="auto">a</p>'],
    ['<div>a<div>b</div></div>', '<p dir="auto">a</p><p dir="auto">b</p>'],
    ['<b>a</b><i>b</i><del>c</del>', '<p dir="auto"><strong>a</strong><em>b</em><s>c</s></p>'],
    ['<ul><li>a<li>b</ul>', '<ul dir="auto"><li>a</li><li>b</li></ul>'],
    [
      '<ul dir="auto"><li dir="rtl"><p dir="auto">a</p></li></ul>',
      '<ul dir="auto"><li>a</li></ul>',
    ],
    [
      '<ul><li><input type="checkbox" checked> a</li><li><input type="checkbox"> b</li></ul>',
      '<ul dir="auto" class="ngxb-tasks"><li class="ngxb-done">a</li><li>b</li></ul>',
    ],
    [
      '<p>a <img src="/a.png"> b</p>',
      '<p dir="auto">a</p><figure class="figure"><img src="/a.png" alt=""></figure><p dir="auto">b</p>',
    ],
    [
      '<table><thead><tr><th>سلام</th></tr></thead><tbody><tr><td>b</td></tr></tbody></table>',
      '<div class="table-responsive"><table dir="rtl" class="table"><tbody><tr><th dir="auto" scope="col">سلام</th></tr><tr><td dir="auto">b</td></tr></tbody></table></div>',
    ],
    [
      '<p style="text-align: center; color: red; position: fixed">a</p>',
      '<p dir="auto" class="text-center">a</p>',
    ],
    ['<p dir="rtl" align="left">a</p>', '<p dir="rtl" class="text-end">a</p>'],
    [
      '<p class="fixed-top vh-100 text-end" id="b" onclick="c()">a</p>',
      '<p dir="auto" class="text-end">a</p>',
    ],
    ['<span class="fg-white d-none">a</span>', '<p dir="auto">a</p>'],
    [
      '<a href="https://a.test" target="_blank">a</a>',
      '<p dir="auto"><a href="https://a.test" target="_blank" rel="noopener noreferrer">a</a></p>',
    ],
    ['<p>a  b</p>', '<p dir="auto">a b</p>'],
  ])('makes the best of %s', (before, after) => {
    expect(normal(before)).toBe(after);
    expect(normal(after)).toBe(after);
  });

  it('leaves nothing that runs', () => {
    const { body } = new DOMParser().parseFromString(
      normal(`<script>a()</script><img src=x onerror=a()><svg onload=a()><a href="javascript:a()">b</a>
        <a href=" java\nscript:a()">b</a><iframe src="//a.test"></iframe><style>*{color:red}</style>
        <img src="javascript:a()"><a href="data:text/html,a">c</a><math><mtext><img src=x onerror=a()>
        <form action="//a.test"><input name=a><button>b</button></form><p style="background:url(//a.test)">d</p>
        <template><script>a()</script></template><object data=a></object><img src="data:image/svg+xml,a">`),
      'text/html',
    );
    expect(body.textContent).toContain('d');
    for (const element of body.querySelectorAll('*')) {
      expect(element.tagName).toMatch(/^(P|A|FIGURE|IMG)$/);
      for (const { name, value } of element.attributes) {
        expect(name).toMatch(/^(dir|class|href|src|alt)$/);
        expect(value).not.toMatch(/script|data:/);
      }
    }
  });

  it('keeps several spaces', () => {
    const doc = read('<p>x</p>').type.create(null, [
      schema.nodes.paragraph.create({ dir: 'auto' }, schema.text('a   b')),
    ]);
    expect(toHtml(doc)).toBe('<p dir="auto">a &nbsp; b</p>');
  });

  it('knows its text', () => {
    expect(textOf(read('<h1>a</h1><ul><li>b<br>c</li></ul><hr><p>می‌روم</p>'))).toBe(
      'a\nb\nc\nمی‌روم',
    );
  });
});

it('knows where a text begins', () => {
  expect(directionOf('12 - سلام a')).toBe('rtl');
  expect(directionOf('(a) سلام')).toBe('ltr');
  expect(directionOf('שלום')).toBe('rtl');
  expect(directionOf('12')).toBeNull();
});

it('makes the source readable, and changes nothing by that', () => {
  const html = PARTS.join('');
  const pretty = prettify(html);
  expect(pretty).toContain('<ul dir="rtl">\n  <li>یک\n    <ol');
  expect(pretty).toContain('a  &lt; b\n  c');
  expect(normal(pretty)).toBe(html);
});
