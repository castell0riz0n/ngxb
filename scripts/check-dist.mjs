// Fails when the built library imports something it must not depend on.
import { globSync, readFileSync } from 'node:fs';

const DIST = 'dist/whiteink/ngxb';
const FORBIDDEN =
  /(?:from|import)\s*\(?\s*['"](?:bootstrap|@floating-ui|vanilla-calendar-pro)(?:['"/])/;

const files = globSync(`${DIST}/**/*.{mjs,d.ts}`);
if (!files.length) {
  console.error(`Nothing to check in ${DIST}. Build the library first.`);
  process.exit(1);
}
const bad = files.filter((file) => FORBIDDEN.test(readFileSync(file, 'utf8')));
if (bad.length) {
  console.error(`Forbidden import in:\n${bad.join('\n')}`);
  process.exit(1);
}
// Who only wants the arrow keys in a table does not get the datepicker, too.
const grid = readFileSync(`${DIST}/fesm2022/whiteink-ngxb-grid.mjs`, 'utf8');
if (/@whiteink\/ngxb\/(?:table|datepicker)/.test(grid)) {
  console.error('The light grid must not import the data grid or the datepicker.');
  process.exit(1);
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
