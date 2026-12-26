/**
 * The element that is marked as a part, cut out of a template. Prettier formats the templates, so
 * the element ends at the first line that is no further in than its first one.
 */
export function markupOf(html: string, part: string): string {
  const mark = ` data-part="${part}"`;
  const lines = html.split('\n');
  const marked = lines.findIndex((line) => ` ${line.trim()}`.includes(mark));
  if (marked < 0) return '';
  let start = marked;
  while (!lines[start].trim().startsWith('<')) start--;
  const indent = lines[start].search(/\S/);
  const name = lines[start].trim().match(/^<([\w-]+)/)![1];
  let end = start;
  const isOver = (line: string) =>
    line.search(/\S/) <= indent && (line.includes(`</${name}`) || line.trim() === '/>');
  const isShort = lines[start].includes(`</${name}>`) || lines[start].endsWith('/>');
  if (!isShort) while (!isOver(lines[++end]));
  return lines
    .slice(start, end + 1)
    .map((line) => line.slice(indent).replace(/ ?data-part="[\w-]+"/, ''))
    .filter((line) => line.trim())
    .join('\n');
}

/** The lines that import a part. */
export function importOf(code: string, part: string): string {
  const pattern = /import (?:type )?\{[^}]*\} from '(@whiteink\/ngxb\/[\w-]+)';/g;
  return [...code.matchAll(pattern)]
    .filter(([, from]) => from === `@whiteink/ngxb/${part}`)
    .map(([line]) => line)
    .join('\n');
}
