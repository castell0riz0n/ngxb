import { readInert, tidy } from './html';

const BLOCKS =
  'p, h1, h2, h3, h4, h5, h6, ul, ol, li, table, tbody, tr, td, th, div, blockquote, pre, hr, figure';
/** It says so also when the style is one that browsers do not know. */
const WORD_LIST = /mso-list:\s*l\d+\s+level(\d+)/i;

/**
 * What was copied in Word, Google Docs or on a page, so that the schema can read it: tags in place of
 * styles, and lists where Word has only paragraphs with a sign before them.
 */
export function cleanPasted(html: string, takesFiles: boolean): string {
  // From an editor like this one, so there is nothing to clean.
  if (html.includes('data-pm-slice')) return html;
  const { body } = readInert(html);
  // Pictures of a page that is gone, and those that nobody sends.
  for (const image of body.querySelectorAll('img'))
    if (/^blob:/i.test(image.src) || (!takesFiles && /^data:/i.test(image.src))) image.remove();
  readWordLists(body);
  readGoogleLists(body);
  readLines(body);
  readStyles(body);
  dropBlankLines(body);
  tidy(body);
  return body.innerHTML;
}

function unwrap(element: Element): void {
  element.replaceWith(...element.childNodes);
}

function readWordLists(body: HTMLElement): void {
  /** The list that is written now, and those in it, from the outside in. */
  let open: { level: number; list: HTMLElement }[] = [];
  for (const item of body.querySelectorAll<HTMLElement>('p[style*="mso-list" i]')) {
    const level = Number(WORD_LIST.exec(item.getAttribute('style')!)?.[1]);
    if (!level) continue;
    if (!open.length || item.previousElementSibling !== open[0].list) open = [];
    const sign = item.querySelector('[style*="mso-list:ignore" i], [style*="mso-list: ignore" i]');
    const name = sign?.textContent?.trim() ?? '';
    sign?.remove();
    // Bullets are signs, or an `o`. Numbers can also be letters: `a)`, `iv.`
    const tag = /^\(?[\p{L}\p{N}]+[.)-]/u.test(name) ? 'ol' : 'ul';
    while (open.length && open.at(-1)!.level > level) open.pop();
    const last = open.at(-1);
    if (last?.level === level && last.list.localName !== tag) open.pop();
    if (open.at(-1)?.level !== level) {
      const list = body.ownerDocument.createElement(tag);
      if (item.dir) list.dir = item.dir;
      const start = Number.parseInt(name, 10);
      if (tag === 'ol' && start > 1) list.setAttribute('start', `${start}`);
      const around = open.at(-1)?.list.lastElementChild;
      if (around) around.append(list);
      else item.before(list);
      open.push({ level, list });
    }
    const entry = body.ownerDocument.createElement('li');
    entry.append(...item.childNodes);
    open.at(-1)!.list.append(entry);
    item.remove();
  }
}

function readGoogleLists(body: HTMLElement): void {
  for (const list of body.querySelectorAll<HTMLElement>('ul, ol')) {
    // It writes a list in a list beside the item, not in it.
    const item = list.previousElementSibling;
    if (list.parentElement!.matches('ul, ol') && item?.localName === 'li') item.append(list);
    const first = list.querySelector<HTMLElement>(':scope > li');
    if (!list.dir && first?.dir) list.dir = first.dir;
  }
  for (const item of body.querySelectorAll('li[role="checkbox"]')) {
    item.parentElement!.classList.add('ngxb-tasks');
    item.classList.toggle('ngxb-done', item.getAttribute('aria-checked') === 'true');
    item.querySelector('img')?.remove();
  }
}

/** Many pages and mails have a `<div>` for each line. */
function readLines(body: HTMLElement): void {
  for (const div of body.querySelectorAll('div')) {
    if (div.querySelector(BLOCKS) || !div.textContent.trim()) continue;
    const paragraph = body.ownerDocument.createElement('p');
    for (const { name, value } of div.attributes) paragraph.setAttribute(name, value);
    paragraph.append(...div.childNodes);
    div.replaceWith(paragraph);
  }
}

/** Tags for what styles say. Fonts, sizes and colours are those of the app. */
function readStyles(body: HTMLElement): void {
  for (const element of body.querySelectorAll<HTMLElement>('[style], span[dir]')) {
    const { style } = element;
    if (element.matches(BLOCKS)) {
      if (!element.dir && style.direction === 'rtl') element.dir = 'rtl';
      const { textAlign } = style;
      element.removeAttribute('style');
      if (textAlign) element.style.textAlign = textAlign;
      continue;
    }
    // Word says it for every few words.
    const around = element.parentElement!.closest<HTMLElement>('[dir]')?.dir;
    if (element.localName === 'span' && element.dir.toLowerCase() === around?.toLowerCase())
      element.removeAttribute('dir');
    const { fontWeight, fontStyle, verticalAlign } = style;
    const line = `${style.textDecoration} ${style.textDecorationLine}`;
    const tags = [
      /^(bold(er)?|[6-9]\d\d)$/.test(fontWeight) && 'strong',
      fontStyle === 'italic' && 'em',
      // Every link has one, and not because somebody wanted it.
      line.includes('underline') && !element.closest('a') && !element.querySelector('a') && 'u',
      line.includes('line-through') && 's',
      verticalAlign === 'sub' && 'sub',
      verticalAlign === 'super' && 'sup',
    ].filter((tag) => tag !== false);
    element.removeAttribute('style');
    for (const tag of tags) {
      const mark = body.ownerDocument.createElement(tag);
      mark.append(...element.childNodes);
      element.append(mark);
    }
    // Google Docs puts all of a text into a `<b>` that is not bold.
    if (element.matches('b, strong') && /^(normal|[1-5]\d\d)$/.test(fontWeight)) unwrap(element);
  }
}

/** Between paragraphs, the styles of the app make room. */
function dropBlankLines(body: HTMLElement): void {
  for (const paragraph of body.querySelectorAll('p')) {
    if (paragraph.querySelector('img') || paragraph.textContent.trim()) continue;
    if (paragraph.parentElement!.matches('td, th, li')) paragraph.replaceChildren();
    else paragraph.remove();
  }
  for (const br of body.querySelectorAll('br'))
    if (br.previousElementSibling?.matches(BLOCKS) || br.nextElementSibling?.matches(BLOCKS))
      br.remove();
}

/** A picture that is written out in its address, as a file. */
export function fileOf(address: string): File | null {
  const [, type, isBase64, data] =
    /^data:(image\/[\w.+-]+)[^,]*?(;base64)?,(.*)$/is.exec(address) ?? [];
  if (!type) return null;
  try {
    const letters = isBase64 ? atob(data) : decodeURIComponent(data);
    const bytes = Uint8Array.from(letters, (letter) => letter.charCodeAt(0));
    return new File([bytes], `picture.${type.slice('image/'.length)}`, { type });
  } catch {
    // It is broken.
    return null;
  }
}
