// GitHub Pages knows only files: gives every page of the built demo one, with its own title and
// description for those who share a link, and one for wrong addresses.
import { readFileSync, writeFileSync } from 'node:fs';

const OUTPUT = 'dist/demo-app/browser';
const index = readFileSync(`${OUTPUT}/index.html`, 'utf8');
const { entries } = JSON.parse(readFileSync('ngxb-manifest.json', 'utf8'));
const pages = [
  ...readFileSync('projects/demo-app/src/app/pages.ts', 'utf8').matchAll(
    /^ +id: '(.+)',\n +title: '(.+)',$/gm,
  ),
];

const escape = (text) => text.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`);
for (const [, id, title] of pages) {
  const description = entries.find(({ name }) => name === id)?.description.replaceAll('`', '');
  let page = index.replace(/<title>.*?<\/title>/, `<title>${escape(title)} · NGXB</title>`);
  if (description) {
    page = page.replace(
      /(<meta\s+name="description"\s+content=")[^"]*/,
      (_, start) => `${start}${escape(description)}.`,
    );
  }
  writeFileSync(`${OUTPUT}/${id}.html`, page);
}
writeFileSync(`${OUTPUT}/404.html`, index);
console.log(`Wrote ${pages.length} pages and 404.html.`);
