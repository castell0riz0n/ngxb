// Fails when the built library imports something it must not depend on.
import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import ts from 'typescript';

const DIST = 'dist/whiteink/ngxb';
const ALWAYS = /^(?:@whiteink\/ngxb|@angular\/(?:common|core|forms|platform-browser)|rxjs)(?:\/|$)/;
const ARIA = /^@angular\/(?:aria|cdk)\//;
/** The optional peers, and who may need them. */
const OPTIONAL = {
  aria: ARIA,
  grid: ARIA,
  listbox: ARIA,
  menubar: ARIA,
  table: ARIA,
  toolbar: ARIA,
  tree: ARIA,
  markdown: /^marked$/,
  'rich-editor': /^prosemirror-/,
};

const files = globSync(`${DIST}/**/*.{mjs,d.ts}`);
if (!files.length) {
  console.error(`Nothing to check in ${DIST}. Build the library first.`);
  process.exit(1);
}
const bad = files.flatMap((file) => {
  const optional = OPTIONAL[basename(file).match(/^whiteink-ngxb-(.+?)\.(?:mjs|d\.ts)$/)?.[1]];
  // Types of another library that people see would have to keep to its versions.
  const isAllowed = (id) =>
    ALWAYS.test(id) || (optional?.test(id) && (optional === ARIA || !file.endsWith('.d.ts')));
  return ts
    .preProcessFile(readFileSync(file, 'utf8'), true, true)
    .importedFiles.map(({ fileName }) => fileName)
    .filter((id) => !id.startsWith('.') && !isAllowed(id))
    .map((id) => `${file}: ${id}`);
});
if (bad.length) {
  console.error(`Forbidden import in:\n${bad.join('\n')}`);
  process.exit(1);
}
// The test of the Persian texts compares them with the settings of all components.
const known = readFileSync('projects/ngxb/testing/all-settings.ts', 'utf8');
const unknown = files
  .filter((file) => /declare module ['"]@whiteink\/ngxb['"]/.test(readFileSync(file, 'utf8')))
  .map((file) => basename(file, '.d.ts').replace('whiteink-ngxb-', '@whiteink/ngxb/'))
  .filter((id) => !known.includes(`'${id}'`));
if (unknown.length) {
  console.error(`Add to projects/ngxb/testing/all-settings.ts: ${unknown.join(', ')}`);
  process.exit(1);
}
// Who only wants the arrow keys in a table does not get the datepicker, too.
const grid = readFileSync(`${DIST}/fesm2022/whiteink-ngxb-grid.mjs`, 'utf8');
if (/@whiteink\/ngxb\/(?:table|datepicker)/.test(grid)) {
  console.error('The light grid must not import the data grid or the datepicker.');
  process.exit(1);
}
// Who needs one of the two editors does not install the parser of the other.
for (const [name, other] of [
  ['markdown', 'rich-editor'],
  ['rich-editor', 'markdown'],
]) {
  const code = readFileSync(`${DIST}/fesm2022/whiteink-ngxb-${name}.mjs`, 'utf8');
  if (code.includes(`@whiteink/ngxb/${other}`)) {
    console.error(`${name} must not import ${other}.`);
    process.exit(1);
  }
}
// Calendars are large, and these are for every app.
for (const name of ['directives', 'services']) {
  if (
    /@whiteink\/ngxb\/datepicker/.test(
      readFileSync(`${DIST}/fesm2022/whiteink-ngxb-${name}.mjs`, 'utf8'),
    )
  ) {
    console.error(`${name} must not import the datepicker.`);
    process.exit(1);
  }
}
console.log(`Checked ${files.length} files: no forbidden imports.`);
