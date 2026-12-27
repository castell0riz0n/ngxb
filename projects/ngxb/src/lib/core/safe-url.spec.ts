import { ɵisSafeImage as isSafeImage, ɵisSafeLink as isSafeLink } from './safe-url';

describe('addresses', () => {
  it.each([
    'https://a.test/?x=a:b',
    'HTTP://a.test',
    '//a.test/b',
    '/a/b:c',
    'a.html',
    '?a=b:c',
    '#a:b',
    'mailto:a@b.test',
    'tel:+98',
    '',
  ])('%s may be a link', (url) => expect(isSafeLink(url)).toBe(true));

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'java\nscript:alert(1)',
    'java\tscript:alert(1)',
    '\u0001javascript:alert(1)',
    'vbscript:x',
    'data:text/html,<script>alert(1)</script>',
    'file:///etc/passwd',
    'blob:https://a.test/1',
  ])('%s may not', (url) => expect(isSafeLink(url)).toBe(false));

  it.each(['https://a.test/a.png', 'a.png', 'data:image/png;base64,AAAA', 'blob:https://a.test/1'])(
    '%s may be a picture',
    (url) => expect(isSafeImage(url)).toBe(true),
  );
  it.each(['javascript:alert(1)', 'data:image/svg+xml,<svg/>', 'data:text/html,x', 'mailto:a@b.c'])(
    '%s may not be one',
    (url) => expect(isSafeImage(url)).toBe(false),
  );
});
