// Runs the end-to-end tests in Playwright's container, as GitHub does, since letters look different
// on every system. Needs Docker. With --update-snapshots it takes the screenshots again.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('node_modules/@playwright/test/package.json', 'utf8'));
const { status } = spawnSync(
  'docker',
  [
    ...['run', '--rm', '--init', '--ipc=host', '-v', `${process.cwd()}:/repo`, '-w', '/repo'],
    `mcr.microsoft.com/playwright:v${version}-noble`,
    ...['npx', 'playwright', 'test', ...process.argv.slice(2)],
  ],
  { stdio: 'inherit' },
);
process.exit(status ?? 1);
