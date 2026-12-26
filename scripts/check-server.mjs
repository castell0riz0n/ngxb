// Draws every page of the demo on a server, where there is no window or document, and lets the app take
// each one over in Chromium. Needs the built library.
import { spawnSync } from 'node:child_process';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, relative } from 'node:path';
import { chromium } from 'playwright';

const OUTPUT = 'dist/demo-app-server/browser';

// The school of the demo shows every part at work.
const sources = globSync('projects/demo-app/src/app/school/**/*.ts')
  .map((file) => readFileSync(file, 'utf8'))
  .join();
const { exports } = JSON.parse(readFileSync('projects/ngxb/package.json', 'utf8'));
const unused = Object.keys(exports)
  .map((path) => path.slice(2))
  // The library itself, what its parts share, and its themes, which are CSS.
  .filter(
    (name) =>
      name &&
      name !== 'aria' &&
      !name.endsWith('.css') &&
      !sources.includes(`'@whiteink/ngxb/${name}'`),
  );
if (unused.length) {
  console.error(`The school does not use ${unused.join(', ')}.`);
  process.exit(1);
}

const { status, stdout, stderr } = spawnSync('npx ng build demo-app --configuration server', {
  shell: true,
  encoding: 'utf8',
});
const text = stdout + stderr;
// Angular goes on after an error in a page, and calls the build a success.
if (status || /error|warning/i.test(text)) {
  console.error(text);
  process.exit(1);
}
const pages = ['pages.ts', 'school/sections.ts', 'harbour/sections.ts'].flatMap((file) =>
  readFileSync(`projects/demo-app/src/app/${file}`, 'utf8').match(/^ +id: '/gm),
).length;
// With a heading, and nothing beside the app that would stay when it starts in the browser.
const drawn = globSync(`${OUTPUT}/**/index.html`).filter((file) => {
  const [page, rest] = readFileSync(file, 'utf8').split('</app-root>');
  return page.includes('<h1') && !/<(div|dialog)\b/.test(rest);
});
// And those in open.ts, with how much is open there. The button of a menu or a list counts too.
const OPEN = { open: 7, opened: 10 };
// The home page and the theme studio are in neither list.
const expected = 2 + pages + Object.keys(OPEN).length;
if (drawn.length !== expected) {
  console.error(`Only ${drawn.length} of ${expected} pages were drawn as they should.`);
  process.exit(1);
}
console.log(`Drew ${drawn.length} pages on the server.`);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer(({ url }, response) => {
  const { pathname, searchParams } = new URL(url, 'http://localhost');
  const file = join(OUTPUT, extname(pathname) ? pathname : `${pathname}/index.html`);
  if (!existsSync(file)) return response.writeHead(404).end();
  let body = readFileSync(file);
  // As if there were no server: the app draws the page by itself.
  if (searchParams.has('empty')) {
    body = String(body)
      .replace(/<app-root[^]*<\/app-root>/, '<app-root></app-root>')
      .replace(/<script id="ng-state"[^]*?<\/script>/, '');
  }
  response.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
  response.end(body);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch();

const isOpen = ':modal, :popover-open, [open], .show';
/** The elements of the page, and which are open. */
const read = (page) =>
  page.evaluate(
    (selector) =>
      [...document.querySelectorAll('body *:not(script)')].map((element) => {
        const classes = [...element.classList].filter((name) => !name.startsWith('ng-')).sort();
        const depth = document.evaluate('count(ancestor::*)', element).numberValue;
        return [depth, element.localName, ...classes, element.matches(selector)].join(' ');
      }),
    isOpen,
  );

async function check(id, viewport) {
  const context = await browser.newContext({ viewport });
  try {
    const problems = [];
    const page = await context.newPage();
    const isTakenOver = page.waitForEvent('console', {
      predicate: (message) => message.text().includes('Angular hydrated'),
      timeout: 15_000,
    });
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      // An example shows what an avatar does without its picture.
      if (message.location().url.endsWith('/missing.png')) return;
      if (['error', 'warning'].includes(message.type())) problems.push(message.text());
    });
    const address = `http://127.0.0.1:${server.address().port}/${id}`;
    const alone = await context.newPage();
    await Promise.all([page.goto(address), alone.goto(`${address}?empty`)]);
    const summary = (await isTakenOver).text();
    if (!summary.includes(' 0 component(s) were skipped')) problems.push(summary);

    // Nothing may be there twice, or be missing.
    const compare = async () => {
      const [actual, wanted] = await Promise.all([read(page), read(alone)]);
      const at = wanted.findIndex((line, index) => line !== actual[index]);
      if (at >= 0 || actual.length !== wanted.length) {
        return `Differs from the page without a server: ${actual.at(at)} instead of ${wanted.at(at)}`;
      }
      const count = await page.locator(`:is(${isOpen}):visible`).count();
      return OPEN[id] && count !== OPEN[id] ? `${count} of ${OPEN[id]} are open` : null;
    };
    // Before a toast goes by itself, after 5 seconds.
    const end = Date.now() + 4000;
    let difference;
    while ((difference = await compare()) && Date.now() < end) await page.waitForTimeout(100);
    if (difference) problems.push(difference);
    return problems;
  } catch (error) {
    return [error.message];
  } finally {
    await context.close();
  }
}

// A server cannot know the width. On a phone, menus and lists are sheets.
const jobs = drawn.flatMap((file) =>
  [1280, 390].map((width) => ({
    id: relative(OUTPUT, dirname(file)).replaceAll('\\', '/'),
    width,
  })),
);
let failed = 0;
// Two at a time, with two tabs each. Many more slow each other down.
await Promise.all(
  [0, 1].map(async () => {
    for (let job; (job = jobs.shift());) {
      const { id, width } = job;
      const problems = await check(id, { width, height: 800 });
      if (!problems.length) continue;
      failed++;
      console.error(`${id}, ${width} pixels wide: ${problems.join('\n  ')}`);
    }
  }),
);
await browser.close();
server.close();
if (failed) process.exit(1);
console.log(`The app took over ${drawn.length} pages, each at two widths.`);
