import { Component, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsUploadFn } from '@whiteink/ngxb/file-upload';
import { el, Page } from '../../../testing/dom';
import { BsRichEditor } from './public-api';

@Component({
  imports: [BsRichEditor, ReactiveFormsModule],
  template: `
    <bs-rich-editor
      aria-label="Text"
      inputId="text"
      [formControl]="control"
      [uploadFn]="uploadFn()"
    />
  `,
})
class Host {
  readonly control = new FormControl('');
  readonly files: File[] = [];
  readonly uploadFn = signal<BsUploadFn<string> | undefined>(undefined);
  readonly send: BsUploadFn<string> = async (file) => `/${this.files.push(file)}.png`;
  readonly editor = viewChild.required<BsRichEditor<string>>(BsRichEditor);
}

const open = (value = '', takesFiles = false) =>
  Page.open(Host, (host) => {
    host.control.setValue(value);
    if (takesFiles) host.uploadFn.set(host.send);
  });
const text = () => el('#text');
const paste = async (page: Page<Host>, html: string) => {
  text().focus();
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/html', html);
  clipboardData.setData('text/plain', 'plain');
  text().dispatchEvent(
    new ClipboardEvent('paste', { clipboardData, cancelable: true, bubbles: true }),
  );
  await page.settle();
  return page.host.control.value!.replace(/ dir="auto"/g, '');
};
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/** As Word 365 on Windows writes them, without the thousand lines of its style sheet. */
const wordItem = (level: number, sign: string, words: string, more = '') =>
  `<p class=MsoListParagraphCxSpMiddle ${more} style='text-indent:-.25in;mso-list:l0 level${level} lfo1'><![if !supportLists]><span
  style='font-family:Symbol;mso-fareast-font-family:Symbol'><span style='mso-list:Ignore'>${sign}<span
  style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp;&nbsp; </span></span></span><![endif]>${words}<o:p></o:p></p>`;
const word = (body: string) =>
  `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head><meta name=Generator content="Microsoft Word 15"><style><!-- p.MsoNormal {margin:0in; color:red} --></style>
<!--[if gte mso 9]><xml><w:WordDocument></w:WordDocument></xml><![endif]--></head>
<body lang=EN-US style='tab-interval:.5in'><!--StartFragment-->${body}<!--EndFragment--></body></html>`;
const docs = (body: string) =>
  `<meta charset='utf-8'><b style="font-weight:normal;" id="docs-internal-guid-1f0e">${body}</b>`;
const run = (words: string, style = '') =>
  `<span style="font-size:11pt;font-family:Arial;color:#000000;background-color:transparent;font-weight:400;font-style:normal;text-decoration:none;vertical-align:baseline;white-space:pre-wrap;${style}">${words}</span>`;

describe('What is pasted into BsRichEditor', () => {
  it('keeps the meaning of a text from Word, and none of its styles', async () => {
    const page = await open();
    expect(
      await paste(
        page,
        word(`<h1 style='margin-top:0in'>Report<o:p></o:p></h1>
<p class=MsoNormal style='margin-bottom:0in'><b>Bold</b> and <i>slanted</i> and <span
style='color:red;font-size:20.0pt'>red</span>.<o:p></o:p></p>
<p class=MsoNormal><o:p>&nbsp;</o:p></p>
<p class=MsoNormal align=center style='text-align:center'>Middle<o:p></o:p></p>
<p class=MsoNormal dir=RTL style='text-align:right;direction:rtl;unicode-bidi:embed'><span
lang=FA dir=RTL style='font-family:"B Nazanin"'>کد سفارش </span><span dir=LTR>SKU-12</span><o:p></o:p></p>`),
      ),
    ).toBe(
      '<h1>Report</h1><p><strong>Bold</strong> and <em>slanted</em> and red.</p>' +
        '<p class="text-center">Middle</p><p dir="rtl">کد سفارش <span dir="ltr">SKU-12</span></p>',
    );
  });

  it('makes lists of the paragraphs that Word has for them', async () => {
    const page = await open();
    expect(
      await paste(
        page,
        word(
          wordItem(1, '·', 'One') +
            wordItem(2, 'o', 'In it') +
            wordItem(2, 'o', 'Also') +
            wordItem(1, '·', 'Two') +
            '<p class=MsoNormal>Between</p>' +
            wordItem(1, '3.', 'Three') +
            wordItem(2, 'a)', 'A letter') +
            wordItem(1, '4.', 'Four'),
        ),
      ),
    ).toBe(
      '<ul><li>One<ul><li>In it</li><li>Also</li></ul></li><li>Two</li></ul><p>Between</p>' +
        '<ol start="3"><li>Three<ol><li>A letter</li></ol></li><li>Four</li></ol>',
    );
  });

  it('knows a list of Word from right to left', async () => {
    const page = await open();
    expect(
      await paste(
        page,
        word(wordItem(1, '۱-', 'آرد', 'dir=RTL') + wordItem(1, '۲-', 'آب', 'dir=RTL')),
      ),
    ).toBe('<ol dir="rtl"><li>آرد</li><li>آب</li></ol>');
  });

  it('reads the styles of Google Docs', async () => {
    const page = await open();
    expect(
      await paste(
        page,
        docs(
          `<h2 dir="ltr" style="line-height:1.38;">${run('Title')}</h2>` +
            `<p dir="ltr" style="line-height:1.38;">${run('Bold', 'font-weight:700')}${run(' and ')}${run('both', 'font-style:italic;text-decoration:underline')}${run('2', 'font-size:0.6em;vertical-align:super')}</p><br />` +
            `<p dir="rtl" style="text-align: right;">${run('سلام')}</p>` +
            `<p dir="ltr"><a href="https://a.test/" style="text-decoration:none;">${run('a link', 'color:#1155cc;text-decoration:underline')}</a></p>` +
            `<ul style="margin:0"><li dir="ltr" style="list-style-type:disc" aria-level="1"><p dir="ltr" role="presentation">${run('One')}</p></li>` +
            `<ul><li dir="ltr" aria-level="2"><p dir="ltr" role="presentation">${run('In it')}</p></li></ul></ul>`,
        ),
      ),
    ).toBe(
      '<h2 dir="ltr">Title</h2><p dir="ltr"><strong>Bold</strong> and <em><u>both</u></em><sup>2</sup></p>' +
        '<p dir="rtl">سلام</p><p dir="ltr"><a href="https://a.test/">a link</a></p>' +
        '<ul dir="ltr"><li>One<ul dir="ltr"><li>In it</li></ul></li></ul>',
    );
  });

  it('reads the tasks and the table of Google Docs', async () => {
    const page = await open();
    const item = (isDone: boolean, words: string) =>
      `<li dir="ltr" role="checkbox" aria-checked="${isDone}"><img src="${PNG}" width="17" aria-roledescription="checkbox"><p dir="ltr">${run(words)}</p></li>`;
    expect(
      await paste(
        page,
        docs(
          `<ul>${item(true, 'Flour')}${item(false, 'Salt')}</ul><div dir="ltr" align="left"><table style="border:none"><colgroup><col width="1"></colgroup><tbody>` +
            `<tr style="height:0pt"><td style="border:solid"><p dir="ltr">${run('A')}</p></td><td><p><br></p></td></tr></tbody></table></div>`,
        ),
      ),
    ).toMatch(
      /^<ul dir="ltr" class="ngxb-tasks"><li class="ngxb-done">Flour<\/li><li>Salt<\/li><\/ul><div class="table-responsive"><table dir="ltr" class="table"><tbody><tr><td>A<\/td><td>.*<\/td><\/tr>/,
    );
  });

  it('takes no styles, classes or scripts from a page', async () => {
    const page = await open();
    expect(
      await paste(
        page,
        `<meta charset='utf-8'><h2 class="fixed-top" style="font-weight: 700; color: rgb(0, 0, 0);">News</h2>` +
          `<div style="direction: rtl; text-align: start;">خبر</div>` +
          `<p id="x" onclick="a()" style="text-align: justify;">Some <span style="font-weight: 600;">thick</span> words</p><script>a()</script><iframe src="//a"></iframe>`,
      ),
    ).toBe(
      '<h2>News</h2><p dir="rtl">خبر</p><p class="ngxb-justify">Some <strong>thick</strong> words</p>',
    );
  });

  it('keeps everything of what was copied in the editor itself', async () => {
    const value = `<p dir="ltr">a <mark>b</mark></p><figure class="figure"><img src="${PNG}" alt="A"></figure>`;
    const page = await open(value);
    text().focus();
    await page.press('{Control>}a{/Control}');
    const clipboardData = new DataTransfer();
    text().dispatchEvent(
      new ClipboardEvent('cut', { clipboardData, cancelable: true, bubbles: true }),
    );
    expect(page.host.control.value).toBe('');
    text().dispatchEvent(
      new ClipboardEvent('paste', { clipboardData, cancelable: true, bubbles: true }),
    );
    expect(page.host.control.value).toBe(value);
  });

  const WITH_PICTURE = `<p>one</p><p>two <img src="${PNG}"></p><p>three</p><img src="https://a.test/a.png" alt="A">`;
  const LAST = '<figure class="figure"><img src="https://a.test/a.png" alt="A"></figure>';

  it('leaves out pictures that are written out, if nobody can send them', async () => {
    const page = await open();
    expect(await paste(page, WITH_PICTURE)).toBe(`<p>one</p><p>two</p><p>three</p>${LAST}`);
  });

  it('sends pictures that are written out, and puts them where they were', async () => {
    const page = await open('', true);
    const { control, files } = page.host;
    // Not even for a moment.
    const values: string[] = [];
    control.valueChanges.subscribe((value) => values.push(value!));
    await paste(page, WITH_PICTURE);
    await expect
      .poll(() => control.value!.replace(/ dir="auto"/g, ''))
      .toBe(
        `<p>one</p><p>two</p><figure class="figure"><img src="/1.png" alt=""></figure><p>three</p>${LAST}`,
      );
    expect(files.map(({ name, type, size }) => [name, type, size])).toEqual([
      ['picture.png', 'image/png', 70],
    ]);
    expect(values.join()).not.toContain('data:');
  });

  it('sends a picture alone in an empty text, and in a cell', async () => {
    const page = await open('', true);
    const { control } = page.host;
    await paste(page, `<img src="${PNG}">`);
    await expect.poll(() => control.value).toContain('<img src="/1.png" alt="">');
    expect(control.value).not.toContain('data:');
    control.setValue('<table dir="ltr"><tbody><tr><td>a</td></tr></tbody></table>');
    await page.settle();
    text().focus();
    await paste(page, `<img src="${PNG}">`);
    await expect.poll(() => control.value).toContain('<img src="/2.png" alt="">');
  });
});

describe('Signs at the beginning of a line in BsRichEditor', () => {
  it.each([
    ['# ', '<h1 dir="auto">a</h1>'],
    ['### ', '<h3 dir="auto">a</h3>'],
    ['- ', '<ul dir="auto"><li>a</li></ul>'],
    ['* ', '<ul dir="auto"><li>a</li></ul>'],
    ['1. ', '<ol dir="auto"><li>a</li></ol>'],
    ['۱. ', '<ol dir="auto"><li>a</li></ol>'],
    ['[[] ', '<ul dir="auto" class="ngxb-tasks"><li>a</li></ul>'],
    ['> ', '<blockquote dir="auto"><p>a</p></blockquote>'],
    ['```', '<pre dir="ltr"><code>a</code></pre>'],
    ['7. ', '<p dir="auto">7. a</p>'],
  ])('makes something of %s', async (sign, expected) => {
    const page = await open();
    text().focus();
    await page.press(sign);
    await page.press('a');
    expect(page.host.control.value).toBe(expected);
  });

  it('gives the signs back with Backspace', async () => {
    const page = await open();
    text().focus();
    await page.press('- ');
    await page.press('{Backspace}');
    await page.press('a');
    expect(page.host.control.value).toBe('<p dir="auto">- a</p>');
  });

  it('keeps the direction, and leaves a list alone', async () => {
    const page = await open('<p dir="rtl"></p>');
    text().focus();
    await page.press('- ');
    await page.press('آ');
    expect(page.host.control.value).toBe('<ul dir="rtl"><li>آ</li></ul>');
    await page.press('{Enter}');
    await page.press('- b');
    expect(page.host.control.value).toBe('<ul dir="rtl"><li>آ</li><li>- b</li></ul>');
  });
});
