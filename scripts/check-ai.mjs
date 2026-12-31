// What an AI agent reads must be true: every name in the skills exists, and every example compiles.
import { execFileSync } from 'node:child_process';
import { globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const { package: NAME, entries, guides } = JSON.parse(readFileSync('ngxb-manifest.json', 'utf8'));
const exports = entries.flatMap((entry) => entry.exports);
const problems = [];

// ---- The skills ----

const selectors = exports.flatMap(({ selector }) => selector ?? []).join(' ');
const tags = new Set(selectors.match(/\bbs-[\w-]+/g));
const attributes = new Set(selectors.match(/\bbs[A-Z]\w*/g));
const members = (kind) => exports.flatMap((it) => (it[kind] ?? []).map(({ name }) => name));
const inputs = new Set([...members('inputs'), ...attributes]);
const models = exports.flatMap((it) => (it.inputs ?? []).filter(({ model }) => model));
const outputs = new Set([...members('outputs'), ...models.map(({ name }) => `${name}Change`)]);
const names = new Set(
  exports.flatMap(({ name, exportAs }) => [name, ...(exportAs?.split(', ') ?? [])]),
);
/** What the errors of a form are called. */
const ERRORS =
  /^bs(Date[A-Z]\w*|Uploading|UploadFailed|Required(One|Some|Box)?|NationalId|LegalId|BankCard|Sheba|Iran(Mobile|Landline|PostalCode))$/;
/** Of Angular and HTML. */
const OTHERS = [
  'innerHTML',
  'formControl',
  'formControlName',
  'formField',
  'formGroup',
  'formRoot',
  'ngModel',
  'submit',
  'class',
  'click',
  'dir',
  'href',
];

/** The bindings of an element that no part of the library on it has. */
function* strangers(element) {
  const [, tag, rest] = element;
  const own = exports.filter(({ selector = '' }) =>
    selector
      .split(/[^\w-]+/)
      .some((it) => /^bs/.test(it) && (it === tag || ` ${rest}`.includes(it))),
  );
  if (!own.length) return;
  const has = (kind, name) => own.some((it) => it[kind]?.some((member) => member.name === name));
  for (const [, open, name] of rest.matchAll(/(?:^|\s)(\[\(?|\()?([a-z][\w-]*)[)\]]*(?==|\s|$)/g)) {
    // Without brackets it may be an attribute of HTML. None of those has a capital letter.
    if ((!open && !/[A-Z]/.test(name)) || OTHERS.includes(name) || name.startsWith('bs')) continue;
    if (!has(open === '(' ? 'outputs' : 'inputs', name)) yield `${name} on <${tag} …>`;
  }
}

const themes = globSync('projects/ngxb/src/lib/themes/*.css').map(
  (path) => `@whiteink/ngxb/themes/${path.split(/[\\/]/).pop()}`,
);
for (const path of globSync('skills/*/SKILL.md')) {
  const text = readFileSync(path, 'utf8');
  const wrong = (what) => problems.push(`${path}: there is no ${what}.`);
  if (!/^---\nname: [\w-]+\ndescription: .+\n---\n/.test(text.replaceAll('\r', '')))
    problems.push(`${path} needs a name and a description at the top.`);
  // A block with imports belongs to the elements before it.
  const imported = [...text.matchAll(/import { ([^}]+) } from '(@whiteink[^']+)'/g)];
  for (const [, tag] of text.matchAll(/^ *<(bs-[\w-]+)/gm)) {
    const ofTag = ({ selector = '' }) => selector.split(', ').includes(tag);
    const entry = imported.find(([, , from]) =>
      entries.some((it) => it.import === from && it.exports.some(ofTag)),
    );
    const its = entry && entries.find((it) => it.import === entry[2]).exports.find(ofTag).name;
    if (its && !imported.some(([, list]) => list.split(', ').includes(its)))
      problems.push(`${path}: <${tag}> needs the import of ${its}.`);
  }
  // Code between backticks, in blocks and in the text.
  const code = [...text.matchAll(/```\w*\n([^]*?)```|`([^`\n]+)`/g)].map((m) => m[1] ?? m[2]);
  for (const part of code) {
    for (const [, list, from] of part.matchAll(/import { ([^}]+) } from '(@whiteink[^']+)'/g)) {
      const entry = entries.find((it) => it.import === from);
      for (const name of list.split(', '))
        if (!entry?.exports.some((it) => it.name === name)) wrong(`${name} in ${from}`);
    }
    for (const [from] of part.matchAll(/@whiteink\/ngxb(\/[\w-]+(\/[\w-]+\.css)?)?/g))
      if (!entries.some((it) => it.import === from) && !themes.includes(from)) wrong(from);
    for (const [, tag] of part.matchAll(/<(bs-[\w-]+)/g)) if (!tags.has(tag)) wrong(`<${tag}>`);
    for (const [name] of part.matchAll(/(?<![\w-])bs[A-Z]\w*/g))
      if (!inputs.has(name) && !names.has(name) && !ERRORS.test(name)) wrong(name);
    for (const [name] of part.matchAll(/\bBs[A-Z]\w*/g)) if (!names.has(name)) wrong(name);
    for (const element of part.matchAll(/<([a-z][\w-]*)\s((?:"[^"]*"|[^">])*?)\/?>/g))
      for (const name of strangers(element)) wrong(name);
    for (const [, name] of part.matchAll(/(?<![\w.\]])\[\(?([a-z][\w-]*)\)?\](?==|$)/g))
      if (!inputs.has(name) && !OTHERS.includes(name)) wrong(`input ${name}`);
    for (const [, name] of part.matchAll(/(?:^|\s)\(([a-z]\w*)\)(?==|$)/g))
      if (!outputs.has(name) && !OTHERS.includes(name)) wrong(`output ${name}`);
  }
}

// ---- The examples, as an app would paste them ----

const folder = 'dist/ai-examples';
rmSync(folder, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });
let count = 0;
for (const { name, examples = [] } of [...entries, ...guides])
  for (const { id, source } of examples) {
    writeFileSync(join(folder, `${name}.${id}.ts`), source);
    count++;
  }
writeFileSync(
  join(folder, 'tsconfig.json'),
  JSON.stringify({
    extends: '../../tsconfig.json',
    compilerOptions: {
      noEmit: true,
      noUnusedLocals: true,
      types: [],
      paths: { [NAME]: ['../whiteink/ngxb'], [`${NAME}/*`]: ['../whiteink/ngxb/*'] },
    },
    angularCompilerOptions: { strictTemplates: true },
    include: ['*.ts'],
    references: [],
  }),
);
const cli = createRequire(import.meta.url).resolve('@angular/compiler-cli/package.json');
try {
  execFileSync(process.execPath, [join(dirname(cli), 'bundles/src/bin/ngc.js'), '-p', folder], {
    encoding: 'utf8',
    stdio: 'pipe',
  });
} catch ({ stdout, stderr }) {
  problems.push(`The examples do not compile.\n${stdout}${stderr}`);
}

if (problems.length) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
rmSync(folder, { recursive: true });
console.log(`The names in the skills exist, and ${count} examples compile.`);
