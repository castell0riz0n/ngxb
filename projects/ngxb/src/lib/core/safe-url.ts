/** As browsers read it: they leave out control characters, and spaces around it. */
const clean = (url: string): string => url.replace(/[\u0000-\u0020]+/g, '');
const schemeOf = (url: string): string | undefined =>
  /^([^/?#:]*):/.exec(clean(url))?.[1].toLowerCase();

/** Whether an address that somebody wrote may be a link: to a page, a mail address or a phone. */
export function ɵisSafeLink(url: string): boolean {
  const scheme = schemeOf(url);
  return scheme === undefined || ['http', 'https', 'mailto', 'tel'].includes(scheme);
}

/** Whether it may be a picture. An SVG inside of an address could hold scripts. */
export function ɵisSafeImage(url: string): boolean {
  const scheme = schemeOf(url);
  if (scheme === 'data') {
    return /^data:image\/(png|jpeg|gif|webp|avif|bmp)[;,]/i.test(clean(url));
  }
  return scheme === undefined || ['http', 'https', 'blob'].includes(scheme);
}
