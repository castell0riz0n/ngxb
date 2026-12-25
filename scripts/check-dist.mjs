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
console.log(`Checked ${files.length} files: no forbidden imports.`);
