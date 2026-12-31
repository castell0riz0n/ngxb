// Runs the built schematics on invented apps. Build the library first.
import { HostTree } from '@angular-devkit/schematics';
import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { before, test } from 'node:test';

const DIST = resolve('dist/whiteink/ngxb/schematics');
const runner = new SchematicTestRunner('ngxb', `${DIST}/collection.json`);
const angular = createRequire(import.meta.url).resolve('@schematics/angular/package.json');
const cli = resolve(angular, '../collection.json');
let standalone;

async function makeApp(options = {}) {
  const tree = await runner.runExternalSchematic(cli, 'workspace', {
    name: 'test',
    version: '22.3.0',
    newProjectRoot: 'projects',
  });
  return runner.runExternalSchematic(cli, 'application', { name: 'shop', ...options }, tree);
}
const copy = (tree) => {
  const other = new UnitTestTree(new HostTree());
  for (const path of tree.files) other.create(path, tree.readContent(path));
  return other;
};
const read = (tree) => Object.fromEntries(tree.files.map((path) => [path, tree.readContent(path)]));
const add = (tree, options = {}) => runner.runSchematic('ng-add', options, tree);
const stylesOf = (tree) =>
  JSON.parse(tree.readContent('/angular.json')).projects.shop.architect.build.options.styles;
const dependenciesOf = (tree) => JSON.parse(tree.readContent('/package.json')).dependencies;
const CONFIG = '/projects/shop/src/app/app.config.ts';
const INDEX = '/projects/shop/src/index.html';
const count = (text, part) => text.split(part).length - 1;

before(async () => (standalone = await makeApp()));

test('ng add with the defaults only needs the CSS', async () => {
  const start = read(standalone);
  const tree = await add(copy(standalone));
  assert.deepEqual(stylesOf(tree), [
    'node_modules/bootstrap/dist/css/bootstrap.min.css',
    'projects/shop/src/styles.css',
  ]);
  assert.equal(dependenciesOf(tree).bootstrap, '6.0.0-alpha.2');
  assert.equal(dependenciesOf(tree)['@angular/aria'], undefined);
  assert.equal(dependenciesOf(tree).marked, undefined);
  assert.equal(dependenciesOf(tree)['prosemirror-view'], undefined);
  for (const path of [CONFIG, INDEX]) assert.equal(tree.readContent(path), start[path]);
});

test('ng add for Persian', async () => {
  const options = {
    direction: 'rtl',
    calendar: 'jalali',
    locale: 'fa',
    theme: 'signal',
    aria: true,
    markdown: true,
    richEditor: true,
  };
  const tree = await add(copy(standalone), options);
  const config = tree.readContent(CONFIG);
  assert.match(config, /providers: \[[^\]]*\bprovidePersian\(\)/);
  assert.match(config, /import \{ providePersian \} from '@whiteink\/ngxb\/persian';/);
  assert.doesNotMatch(config, /provideBsConfig/);
  assert.match(tree.readContent(INDEX), /<html dir="rtl" lang="fa" data-ngxb-theme="signal">/);
  assert.deepEqual(stylesOf(tree).slice(0, 2), [
    'node_modules/bootstrap/dist/css/bootstrap.min.css',
    'node_modules/@whiteink/ngxb/themes/theme-signal.css',
  ]);
  const { ['@angular/core']: core, ...others } = dependenciesOf(tree);
  assert.equal(others['@angular/aria'], core);
  assert.equal(others['@angular/cdk'], core);
  assert.equal(others.marked, '^18.0.0');
  assert.equal(Object.keys(others).filter((name) => name.startsWith('prosemirror-')).length, 10);

  // Once more, and nothing is there twice.
  const once = read(tree);
  assert.deepEqual(read(await add(tree, options)), once);
  // Another theme takes the place of the first.
  const other = await add(tree, { theme: 'slate-indigo' });
  assert.equal(count(JSON.stringify(stylesOf(other)), '/themes/'), 1);
  assert.equal(count(other.readContent(INDEX), 'data-ngxb-theme'), 1);
  assert.equal(count(other.readContent(CONFIG), 'providePersian('), 1);
  // Nor does it get settings beside those that are there.
  const changed = await add(tree, { direction: 'rtl', calendar: 'hijri' });
  assert.equal(count(changed.readContent(CONFIG), 'provideBsConfig('), 0);
});

test('ng add for Persian with other digits, and with another calendar', async () => {
  const persian = { direction: 'rtl', calendar: 'jalali', locale: 'fa-u-nu-latn' };
  const latin = (await add(copy(standalone), persian)).readContent(CONFIG);
  assert.match(latin, /providePersian\(\{ locale: 'fa-u-nu-latn' \}\)/);
  const other = (await add(copy(standalone), { ...persian, locale: 'ckb' })).readContent(CONFIG);
  assert.match(
    other,
    /provideBsConfig\(\{ direction: 'rtl', locale: 'ckb', datepicker: \{ calendar: BsCalendarJalali \} \}\)/,
  );
  assert.match(other, /import \{ provideBsConfig \} from '@whiteink\/ngxb';/);
  assert.match(other, /import \{ BsCalendarJalali \} from '@whiteink\/ngxb\/datepicker';/);
});

test('ng add in an app with NgModules', async () => {
  const tree = await add(await makeApp({ standalone: false }), { direction: 'rtl' });
  const module = tree.files.find((path) => /app[.-]module\.ts$/.test(path));
  assert.match(
    tree.readContent(module),
    /providers: \[[^\]]*provideBsConfig\(\{ direction: 'rtl' \}\)/,
  );
});

test('ng add leaves a Bootstrap that a stylesheet imports', async () => {
  const tree = copy(standalone);
  tree.overwrite('/projects/shop/src/styles.css', "@import 'bootstrap/dist/css/bootstrap.css';");
  await add(tree, { theme: 'signal' });
  assert.deepEqual(stylesOf(await add(tree)), [
    'projects/shop/src/styles.css',
    'node_modules/@whiteink/ngxb/themes/theme-signal.css',
  ]);
});

test('the icons of Bootstrap are not its CSS', async () => {
  const tree = copy(standalone);
  const icons = "@import 'bootstrap-icons/font/bootstrap-icons.css';";
  tree.overwrite('/projects/shop/src/styles.css', icons);
  assert.equal(stylesOf(await add(tree)).length, 2);
});

test('ng add stops with Bootstrap 5, or when it cannot know which app', async () => {
  const old = copy(standalone);
  const json = JSON.parse(old.readContent('/package.json'));
  json.dependencies.bootstrap = '^5.3.9';
  old.overwrite('/package.json', JSON.stringify(json));
  await assert.rejects(add(old), /uses Bootstrap \^5\.3\.9/);

  const two = await runner.runExternalSchematic(
    cli,
    'application',
    { name: 'office' },
    copy(standalone),
  );
  await assert.rejects(add(two), /There are 2 apps/);
  await add(two, { project: 'shop' });
  await assert.rejects(add(two, { project: 'nothing' }), /no app with the name "nothing"/);
});

test('ng generate form', async () => {
  const tree = await runner.runSchematic('form', { name: 'trips/newBooking' }, copy(standalone));
  const text = tree.readContent('/projects/shop/src/app/trips/new-booking.ts');
  assert.match(text, /selector: 'app-new-booking'/);
  assert.match(text, /export class NewBooking /);
  assert.match(text, /<form bsForm /);
  assert.doesNotMatch(text, /<%|%>/);
});

test('the migrations load, and there is none yet', () => {
  const migrations = new SchematicTestRunner('ngxb', `${DIST}/migrations.json`);
  assert.deepEqual(migrations.engine.createCollection('ngxb').listSchematicNames(), []);
});

test('a migration renames CSS variables and imports', async () => {
  const migrations = new SchematicTestRunner(
    'ngxb',
    resolve('projects/ngxb/schematics/test/fixture/migrations.json'),
  );
  const tree = new UnitTestTree(new HostTree());
  const code = `import { Component } from '@angular/core';
import type { BsOldType } from '@whiteink/ngxb/old';
import { BsOld, BsKept, type BsOldType as Mine } from "@whiteink/ngxb/old";
import * as all from '@whiteink/ngxb/moved';
import '@whiteink/ngxb/moved';
export { BsOld } from '@whiteink/ngxb/old';
export * from '@whiteink/ngxb/moved';
import { BsOld as Other } from './mine';

const text = "BsOld from '@whiteink/ngxb/old'";
`;
  tree.create('/src/app.ts', code);
  tree.create(
    '/src/a.css',
    'a { --ngxb-old: 1; --ngxb-older: var(--ngxb-old); --my--ngxb-old: 2 }',
  );
  tree.create('/node_modules/x/a.css', '--ngxb-old');
  tree.create('/src/broken.ts', "import { from '@whiteink/ngxb/old'; class {");
  await migrations.runSchematic('update-2', {}, tree);

  assert.equal(
    tree.readContent('/src/app.ts'),
    `import { Component } from '@angular/core';
import type { BsNewType as BsOldType } from '@whiteink/ngxb/old';
import { BsNew as BsOld } from "@whiteink/ngxb/new";
import { BsKept, type BsNewType as Mine } from "@whiteink/ngxb/old";
import * as all from '@whiteink/ngxb/here';
import '@whiteink/ngxb/here';
export { BsNew as BsOld } from '@whiteink/ngxb/new';
export * from '@whiteink/ngxb/here';
import { BsOld as Other } from './mine';

const text = "BsOld from '@whiteink/ngxb/old'";
`,
  );
  assert.equal(
    tree.readContent('/src/a.css'),
    'a { --ngxb-new: 1; --ngxb-older: var(--ngxb-new); --my--ngxb-old: 2 }',
  );
  assert.equal(tree.readContent('/node_modules/x/a.css'), '--ngxb-old');
  const once = read(tree);
  await migrations.runSchematic('update-2', {}, tree);
  assert.deepEqual(read(tree), once);
});
