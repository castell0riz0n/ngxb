// GitHub Pages knows only files: gives every page of the built demo one, with its own title and
// description for those who share a link, and one for wrong addresses.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const OUTPUT = 'dist/demo-app/browser';
const index = readFileSync(`${OUTPUT}/index.html`, 'utf8');
// Angular can load the styles late. A first visit would then show the app without Bootstrap.
if (index.includes('media="print"')) throw new Error('The styles of the demo load late.');
const { entries } = JSON.parse(readFileSync('ngxb-manifest.json', 'utf8'));
const read = (file) => readFileSync(`projects/demo-app/src/app/${file}`, 'utf8');

const pages = [
  {
    id: 'theme-studio',
    title: 'Theme studio',
    text: 'Make a theme for Bootstrap 6 and the components, see it at work, and copy its CSS.',
  },
  ...[...read('pages.ts').matchAll(/^ +id: '(.+)',\n +title: '(.+)',$/gm)].map(([, id, title]) => {
    const entry = entries.find(({ name }) => name === id.replace('services/', ''));
    return { id, title, text: entry && `${entry.description.replaceAll('`', '')}.` };
  }),
  ...['school', 'harbour'].flatMap((demo) =>
    [
      ...read(`${demo}/sections.ts`).matchAll(
        /^ +id: '(.+)',\n +title: '(.+)',\n +description: '(.+)',$/gm,
      ),
    ].map(([, id, title, text]) => ({ id, title: `${title}, ${demo} demo`, text })),
  ),
];

const escape = (text) => text.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`);
for (const { id, title, text } of pages) {
  let page = index.replace(/<title>.*?<\/title>/, `<title>${escape(title)} · NGXB</title>`);
  if (text) {
    page = page.replace(
      /(<meta\s+name="description"\s+content=")[^"]*/,
      (_, start) => start + escape(text),
    );
  }
  // A page with others below it is a folder too, and either may be what is looked for.
  const files = pages.some((other) => other.id.startsWith(`${id}/`)) ? [id, `${id}/index`] : [id];
  for (const file of files) {
    mkdirSync(dirname(`${OUTPUT}/${file}`), { recursive: true });
    writeFileSync(`${OUTPUT}/${file}.html`, page);
  }
}
writeFileSync(`${OUTPUT}/404.html`, index);
console.log(`Wrote ${pages.length} pages and 404.html.`);
