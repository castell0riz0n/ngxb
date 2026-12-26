// Installs the packed library into a new, strict app outside the workspace, and builds that:
// without the optional peers, which only the entry points on Angular Aria may miss, and with them.
import { execSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const DIST = 'dist/whiteink/ngxb';
const PEERS = ['@angular/aria', '@angular/cdk'];
/** What the README says needs them, and what these share. */
const ON_PEERS = ['aria', 'grid', 'listbox', 'menubar', 'table', 'toolbar', 'tree'];
const { dependencies, devDependencies } = readJson('package.json');
const { name, exports } = readJson(join(DIST, 'package.json'));
const versions = { ...dependencies, ...devDependencies };

const app = mkdtempSync(join(tmpdir(), 'ngxb-package-'));
const run = (command, cwd = app) =>
  execSync(command, { cwd, encoding: 'utf8', stdio: 'pipe', env: { ...process.env, CI: '1' } });
const npmInstall = (packages) =>
  run(
    `npm install --no-audit --no-fund --prefer-offline ${packages.map((p) => `"${p}"`).join(' ')}`,
  );

try {
  const [{ filename }] = JSON.parse(
    run(`npm pack --json --pack-destination "${app}"`, resolve(DIST)),
  );
  writeApp();
  const base = ['common', 'compiler', 'core', 'forms', 'platform-browser', 'build', 'cli'];
  npmInstall([
    ...[...base, 'compiler-cli'].map((part) => withVersion(`@angular/${part}`)),
    ...['bootstrap', 'rxjs', 'tslib', 'typescript'].map(withVersion),
    `./${filename}`,
  ]);

  const entries = Object.keys(exports).flatMap((path) =>
    /\.(json|css)$/.test(path) ? [] : [name + path.slice(1)],
  );
  const onPeers = ON_PEERS.map((part) => `${name}/${part}`);
  const others = entries.filter((entry) => !onPeers.includes(entry));

  succeeds(others, 'without the optional peers');
  for (const missing of failures(onPeers)) {
    if (!PEERS.some((peer) => missing.startsWith(peer))) fail(`${missing} is missing too`);
  }
  npmInstall(PEERS.map(withVersion));
  succeeds(entries, 'with the optional peers');
} finally {
  rmSync(app, { recursive: true, force: true });
}

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function withVersion(id) {
  return `${id}@${versions[id]}`;
}

function fail(message) {
  throw new Error(message);
}

function writeApp() {
  const write = (file, content) =>
    writeFileSync(join(app, file), typeof content === 'string' ? content : JSON.stringify(content));
  mkdirSync(join(app, 'src'));
  write('package.json', { name: 'app', version: '0.0.0', private: true });
  write(
    'src/index.html',
    '<!doctype html><html lang="en"><head><title>App</title></head><body><app-root></app-root></body></html>',
  );
  write('tsconfig.json', {
    compilerOptions: {
      strict: true,
      noImplicitOverride: true,
      noPropertyAccessFromIndexSignature: true,
      // Also the types of the library have to be right.
      skipLibCheck: false,
      types: [],
      target: 'ES2022',
      module: 'preserve',
    },
    angularCompilerOptions: { strictTemplates: true },
    files: ['src/main.ts'],
  });
  write('angular.json', {
    version: 1,
    cli: { analytics: false },
    projects: {
      app: {
        projectType: 'application',
        root: '',
        architect: {
          build: {
            builder: '@angular/build:application',
            options: {
              browser: 'src/main.ts',
              index: 'src/index.html',
              tsConfig: 'tsconfig.json',
              styles: ['node_modules/bootstrap/dist/css/bootstrap.min.css'],
            },
          },
        },
      },
    },
  });
}

/** Builds an app that uses all of these entry points. Gives what the build said, and whether it worked. */
function build(entries) {
  writeFileSync(
    join(app, 'src/main.ts'),
    `import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { BsDatepicker } from '${name}/datepicker';
${entries.map((id, index) => `import * as entry${index} from '${id}';`).join('\n')}
@Component({
  selector: 'app-root',
  imports: [BsDatepicker],
  template: '<bs-datepicker [(value)]="date" />',
})
class App {
  protected date: string | null = null;
}
// So that nothing is left out as unused.
console.log(${entries.map((_, index) => `entry${index}`).join(', ')});
bootstrapApplication(App);
`,
  );
  try {
    return { ok: true, text: run('npx ng build 2>&1') };
  } catch (error) {
    return { ok: false, text: `${error.stdout}${error.stderr}` };
  }
}

function succeeds(entries, how) {
  const { ok, text } = build(entries);
  if (!ok || /warning/i.test(text)) fail(`The build ${how} failed:\n${text}`);
  console.log(`Built an app with ${entries.length} entry points ${how}.`);
}

/** The modules that are missing, if each of these entry points says clearly that one is. */
function failures(entries) {
  const { ok, text } = build(entries);
  if (ok) fail('The build without the optional peers should have failed.');
  const missing = [...text.matchAll(/Cannot find module '([^']+)'|Could not resolve "([^"]+)"/g)];
  if (!missing.length) fail(`The build failed without naming a missing module:\n${text}`);
  return new Set(missing.map(([, first, second]) => first ?? second));
}
