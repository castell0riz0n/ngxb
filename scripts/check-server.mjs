// Draws every page of the demo on a server, where there is no window or document. Needs the built library.
import { spawnSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';

const OUTPUT = 'dist/demo-app-server/browser';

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
const pages = readFileSync('projects/demo-app/src/app/pages.ts', 'utf8').match(/^ +id: '/gm).length;
// With a heading, and nothing beside the app that would stay when it starts in the browser.
const drawn = globSync(`${OUTPUT}/*/index.html`).filter((file) => {
  const [page, rest] = readFileSync(file, 'utf8').split('</app-root>');
  return page.includes('<h1') && !/<(div|dialog)\b/.test(rest);
});
// And the one in main.server.ts.
if (drawn.length !== pages + 1) {
  console.error(`Only ${drawn.length} of ${pages + 1} pages were drawn as they should.`);
  process.exit(1);
}
console.log(`Drew ${drawn.length} pages on the server.`);
