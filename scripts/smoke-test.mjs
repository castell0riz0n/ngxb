// Installs the packed library into a new app outside the workspace, as people do: `ng new` with a
// server, `ng add` twice and `ng update`, and builds that. Without the optional peers, which only some
// entry points may miss, and with them.
import { execSync } from 'node:child_process';
import { globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

const DIST = 'dist/whiteink/ngxb';
/** What the README says needs an optional peer, and what these share. */
const ARIA = ['@angular/aria', '@angular/cdk'];
const ON_PEERS = {
  aria: ARIA,
  grid: ARIA,
  listbox: ARIA,
  markdown: ['marked'],
  menubar: ARIA,
  'rich-editor': ['prosemirror-'],
  table: ARIA,
  toolbar: ARIA,
  tree: ARIA,
};
const ADD = '--direction rtl --calendar jalali --theme slate-indigo --locale fa';
const { name, exports } = JSON.parse(readFileSync(join(DIST, 'package.json'), 'utf8'));
const entries = Object.keys(exports).flatMap((path) =>
  /\.(json|css)$/.test(path) ? [] : [name + path.slice(1)],
);

const folder = mkdtempSync(join(tmpdir(), 'ngxb-smoke-'));
const app = join(folder, 'app');
const env = { ...process.env, CI: '1', NG_CLI_ANALYTICS: 'false' };
const run = (command, cwd = app) => {
  try {
    return execSync(`${command} 2>&1`, { cwd, encoding: 'utf8', stdio: 'pipe', env });
  } catch (error) {
    throw new Error(`${command} failed:\n${error.stdout}`);
  }
};
const read = (file) => readFileSync(join(app, file), 'utf8');
const write = (file, text) => writeFileSync(join(app, file), text);

try {
  run(`npm pack --pack-destination "${folder}"`, resolve(DIST));
  const [pack] = globSync(join(folder, '*.tgz'));
  const { version } = JSON.parse(readFileSync('node_modules/@angular/cli/package.json', 'utf8'));
  run(
    `npx --yes @angular/cli@${version} new app --ssr --style css --skip-git --skip-install --defaults`,
    folder,
  );
  makeStrict();
  run('npm install --no-audit --no-fund --prefer-offline');

  run(`npx ng add "${pack}" ${ADD} --skip-confirmation`);
  const added = readAdded();
  if (!added.config.includes('calendar: BsCalendarJalali')) fail(`No settings:\n${added.config}`);
  if (!/<html[^>]* dir="rtl"/.test(added.index)) fail(`No direction:\n${added.index}`);
  if (!added.workspace.includes('bootstrap.min.css')) fail(`No styles:\n${added.workspace}`);
  run(`npx ng add ${name} ${ADD} --skip-confirmation`);
  for (const [file, text] of Object.entries(readAdded())) {
    if (text !== added[file]) fail(`ng add changed the ${file} the second time:\n${text}`);
  }
  console.log(`ng add of ${basename(pack)} works, and changes nothing the second time.`);

  // Bootstrap's CSS alone nearly fills the 500 kB that a new app may have without a warning.
  const workspace = JSON.parse(read('angular.json'));
  delete workspace.projects.app.architect.build.configurations.production.budgets;
  write('angular.json', JSON.stringify(workspace));

  // One service of sixteen.
  run(`npx ng generate ${name}:form booking`);
  writeApp(`import { BsNetworkService } from '${name}/services';`, 'inject(BsNetworkService)');
  succeeds('the generated form and one service');
  const code = globSync(join(app, 'dist/**/browser/*.js')).map((file) =>
    readFileSync(file, 'utf8'),
  );
  if (code.some((text) => text.includes('color-mode'))) {
    fail('An app with one service got the others, too.');
  }

  // All at once.
  const onPeers = Object.keys(ON_PEERS).map((part) => `${name}/${part}`);
  const others = entries.filter((entry) => !onPeers.includes(entry));
  writeAll(others);
  succeeds(`${others.length} entry points without the optional peers`);
  writeAll(onPeers);
  for (const missing of findMissing()) {
    if (
      !Object.values(ON_PEERS)
        .flat()
        .some((peer) => missing.startsWith(peer))
    )
      fail(`${missing} is missing too`);
  }
  run(`npx ng add ${name} --aria --markdown --rich-editor --skip-confirmation`);
  writeAll(entries);
  succeeds(`${entries.length} entry points with the optional peers`);
  run('npm ls');
  run(`npx ng update ${name} --migrate-only --from 1.0.0 --allow-dirty`);
  console.log('ng update finds the migrations.');
} finally {
  rmSync(folder, { recursive: true, force: true, maxRetries: 5 });
}

function fail(message) {
  throw new Error(message);
}

function readAdded() {
  return {
    config: read('src/app/app.config.ts'),
    index: read('src/index.html'),
    workspace: read('angular.json'),
    'package.json': read('package.json'),
  };
}

function makeStrict() {
  const text = read('tsconfig.json');
  // Also the types of the library have to be right.
  const strict = text.replace(/"skipLibCheck": true/, '"skipLibCheck": false');
  if (strict === text) fail(`skipLibCheck is not where it was:\n${text}`);
  write('tsconfig.json', strict);
}

function writeApp(imports, use) {
  write(
    'src/app/app.ts',
    `import { Component, inject } from '@angular/core';
import { BsDatepicker } from '${name}/datepicker';
import { Booking } from './booking';
${imports}
@Component({
  selector: 'app-root',
  imports: [BsDatepicker, Booking],
  template: '<h1>Smoke</h1><bs-datepicker [(value)]="date" /><app-booking />',
})
export class App {
  protected date: string | null = '2026-12-25';
  // So that nothing is left out as unused.
  protected readonly used = [inject, ${use}];
}
`,
  );
}

function writeAll(ids) {
  writeApp(
    ids.map((id, index) => `import * as entry${index} from '${id}';`).join('\n'),
    `console.debug(${ids.map((_, index) => `entry${index}`).join(', ')})`,
  );
}

/** Also draws the page on a server, where all of the code runs without a window. */
function succeeds(what) {
  const text = run('npx ng build');
  if (/warning/i.test(text)) fail(`The build with ${what} has warnings:\n${text}`);
  const page = readFileSync(join(app, 'dist/app/browser/index.html'), 'utf8');
  if (!page.includes('۱۴۰۵')) fail(`The page from the server has no Jalali year:\n${page}`);
  console.log(`Built an app with ${what}:`);
  console.log(text.match(/^Initial chunk[^]*?(?=\n\s*\n)|^.*Initial total.*$/gm)?.join('\n'));
}

/** The modules that are missing, if the build says so clearly. */
function findMissing() {
  let text;
  try {
    run('npx ng build');
  } catch (error) {
    text = error.message;
  }
  if (!text) fail('The build without the optional peers should have failed.');
  const missing = [...text.matchAll(/Cannot find module '([^']+)'|Could not resolve "([^"]+)"/g)];
  if (!missing.length) fail(`The build failed without naming a missing module:\n${text}`);
  return new Set(missing.map(([, first, second]) => first ?? second));
}
