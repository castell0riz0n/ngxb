// Writes ngxb-manifest.json, which the MCP server reads, and skills/ngxb-components/SKILL.md:
// the types of the built library, the default values of its source, and the demo's examples.
// Build the library first. With --check it only tells whether the files are up to date.
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import ts from 'typescript';
import { printer, TYPES, withSortedUnions } from './types.mjs';

const NAME = '@whiteink/ngxb';
const SOURCE = 'projects/ngxb/src/lib';
const PAGES = 'projects/demo-app/src/app/pages';
const MANIFEST = 'ngxb-manifest.json';
const SKILL = 'skills/ngxb-components/SKILL.md';

/** In this order. */
const KINDS = 'component directive pipe service class function const interface type'.split(' ');

const read = (path) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const parse = (path, text = read(path)) =>
  ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
/** Without what is empty, which would only be noise. */
const compact = (object) =>
  Object.fromEntries(
    Object.entries(object).filter(([, value]) => value && !(Array.isArray(value) && !value.length)),
  );

const paths = globSync(`${TYPES}/*.d.ts`).map((path) => path.replaceAll('\\', '/'));
if (!paths.length) throw new Error(`Nothing in ${TYPES}. Build the library first.`);
const program = ts.createProgram(paths.sort(), {
  strict: true,
  skipLibCheck: true,
  noEmit: true,
  types: [],
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.Preserve,
  paths: {
    [NAME]: [resolve('dist/whiteink/ngxb')],
    [`${NAME}/*`]: [resolve('dist/whiteink/ngxb/*')],
  },
});
const checker = program.getTypeChecker();

// ---- Types as text ----

const sorted = (text) => {
  const file = ts.createSourceFile('type.ts', `type X = ${text};`, ts.ScriptTarget.Latest, true);
  const { type } = ts.transform(file, [withSortedUnions]).transformed[0].statements[0];
  return printer.printNode(ts.EmitHint.Unspecified, type, file).replace(/\s+/g, ' ');
};
const FORMAT = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.WriteArrowStyleSignature;
const typeText = (type) => sorted(checker.typeToString(type, undefined, FORMAT));
const docOf = (symbol) =>
  ts.displayPartsToString(symbol.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim();
const codeOf = (node) => {
  const file = node.getSourceFile();
  const keep = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed });
  const { transformed } = ts.transform(node, [withSortedUnions]);
  return keep.printNode(ts.EmitHint.Unspecified, transformed[0], file);
};

// ---- Default values, which only the source has ----

const defaults = new Map();
const isPlain = (node) =>
  ts.isLiteralExpression(node) ||
  ts.isPrefixUnaryExpression(node) ||
  ts.isArrayLiteralExpression(node) ||
  ts.isObjectLiteralExpression(node) ||
  [ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(
    node.kind,
  );
for (const path of globSync(`${SOURCE}/**/*.ts`, { exclude: ['**/*.spec.ts'] })) {
  const visit = (node) => {
    if (
      ts.isPropertyDeclaration(node) &&
      node.initializer &&
      ts.isCallExpression(node.initializer)
    ) {
      const { expression, arguments: args } = node.initializer;
      const name = node.parent.name?.text;
      if (/^(input|model)$/.test(expression.getText()) && args[0] && isPlain(args[0]))
        defaults.set(`${name}.${node.name.getText()}`, args[0].getText().replace(/\s+/g, ' '));
    }
    ts.forEachChild(node, visit);
  };
  visit(parse(path));
}

// ---- What an entry point has ----

/** The text or the names in one of the type arguments of ɵdir and ɵcmp. */
const literal = (node) =>
  node && ts.isLiteralTypeNode(node) && ts.isStringLiteral(node.literal) ? node.literal.text : '';
const literals = (node) => (node && ts.isTupleTypeNode(node) ? node.elements.map(literal) : []);

/** The class and what it extends, from the outside in. */
function* ancestors(symbol) {
  for (let next = symbol; next;) {
    const node = next.declarations?.find(ts.isClassDeclaration);
    if (!node) return;
    yield node;
    const parent = node.heritageClauses?.find((c) => c.token === ts.SyntaxKind.ExtendsKeyword);
    next = parent && checker.getTypeAtLocation(parent.types[0].expression).symbol;
  }
}
const angularOf = (node) => {
  const found = node.members.find((m) => /^ɵ(dir|cmp|pipe)$/.test(m.name?.getText() ?? ''));
  return found && { kind: found.name.getText().slice(1), args: found.type.typeArguments };
};

/** Of `InputSignal<boolean>`, the `boolean`. */
const valueOf = (type) => (type.aliasTypeArguments ?? checker.getTypeArguments(type) ?? [])[0];

/** `bs-select` and others are one class under several names. An entry point is about its own. */
const selectorFor = (entry, selector) =>
  selector.split(', ').includes(`bs-${entry}`) ? `bs-${entry}` : selector;

function describeClass(symbol, exported, entry) {
  const node = symbol.declarations.find(ts.isClassDeclaration);
  const angular = angularOf(node);
  const names = { inputs: new Map(), outputs: new Map() };
  const fromHost = [];
  for (const ancestor of ancestors(symbol)) {
    const args = angularOf(ancestor)?.args;
    if (!args || args.length < 5) continue;
    for (const input of args[3].members ?? []) {
      const at = Object.fromEntries(input.type.members.map((m) => [m.name.text, m.type]));
      const isRequired = at.required?.literal.kind === ts.SyntaxKind.TrueKeyword;
      names.inputs.set(input.name.text, { alias: literal(at.alias), isRequired });
    }
    for (const output of args[4].members ?? [])
      names.outputs.set(output.name.text, literal(output.type));
    for (const host of args[8]?.elements ?? []) {
      const at = Object.fromEntries(host.members.map((m) => [m.name.text, m.type]));
      const directive = checker.getTypeAtLocation(at.directive.exprName).symbol;
      const its = checker.getDeclaredTypeOfSymbol(directive);
      for (const kind of ['inputs', 'outputs'])
        for (const { name, type } of at[kind].members ?? []) {
          const property =
            its.getProperty(name.text) ?? its.getProperty(name.text.replace(/Change$/, ''));
          const value = property && valueOf(checker.getTypeOfSymbol(property));
          const [doc, from] = [
            property ? docOf(property) : '',
            `From ${directive.name} of Angular Aria.`,
          ];
          const description = doc ? `${doc} ${from}` : from;
          fromHost.push([
            kind,
            compact({ name: literal(type), type: value && typeText(value), description }),
          ]);
        }
    }
  }

  const inputs = [];
  const outputs = [];
  const members = [];
  for (const property of checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(symbol))) {
    const { name } = property;
    const at = property.valueDeclaration ?? property.declarations?.[0];
    if (!at || name.startsWith('ɵ') || name.startsWith('__')) continue;
    if (!at.getSourceFile().fileName.includes(TYPES)) continue;
    const flags = ts.getCombinedModifierFlags(at);
    if (flags & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)) continue;
    if (property.getJsDocTags(checker).some((tag) => tag.name === 'internal')) continue;
    const type = checker.getTypeOfSymbol(property);
    // What a template is for is said by its directive.
    if (type.symbol?.name === 'TemplateRef') continue;
    const description = docOf(property);
    const signal = type.aliasSymbol?.name ?? type.symbol?.name;
    const value = valueOf(type);
    if (names.inputs.has(name)) {
      const { alias, isRequired } = names.inputs.get(name);
      const default_ = isRequired ? '' : defaults.get(`${at.parent.name?.text}.${name}`);
      const isModel = signal === 'ModelSignal';
      inputs.push(
        compact({
          name: alias,
          type: value && typeText(value),
          required: isRequired,
          default: default_,
          model: isModel,
          description,
        }),
      );
    } else if (names.outputs.has(name)) {
      outputs.push(
        compact({ name: names.outputs.get(name), type: value && typeText(value), description }),
      );
    } else if (!/^(writeValue|registerOn|setDisabledState|validate$|ng[A-Z])/.test(name)) {
      members.push(compact({ name, type: typeText(type), description }));
    }
  }
  for (const [kind, item] of fromHost) (kind === 'inputs' ? inputs : outputs).push(item);

  const guard = node.members.find((m) => m.name?.getText() === 'ngTemplateContextGuard');
  const ANGULAR = { cmp: 'component', dir: 'directive', pipe: 'pipe' };
  const isInjectable = node.members.some((m) => m.name?.getText() === 'ɵprov');
  return compact({
    name: exported,
    kind: angular ? ANGULAR[angular.kind] : isInjectable ? 'service' : 'class',
    generics: node.typeParameters?.map((p) => p.getText()).join(', '),
    description: docOf(symbol),
    selector: angular && selectorFor(entry, literal(angular.args[1])),
    exportAs: angular?.kind !== 'pipe' && literals(angular?.args[2]).join(', '),
    inputs,
    outputs,
    members,
    context: guard && sorted(guard.type.type.getText()),
    content: literals(angular?.args[6]).filter((selector) => selector !== '*'),
  });
}

/** What an entry point exports, under the name that it has there. */
function describe(found, entry) {
  const { name } = found;
  const symbol = found.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(found) : found;
  const node = symbol.declarations[0];
  if (ts.isClassDeclaration(node)) return describeClass(symbol, name, entry);
  const at = ts.isVariableDeclaration(node) ? node.parent.parent : node;
  const kind = ts.isInterfaceDeclaration(node)
    ? 'interface'
    : ts.isTypeAliasDeclaration(node)
      ? 'type'
      : ts.isFunctionDeclaration(node)
        ? 'function'
        : 'const';
  return compact({
    name,
    kind,
    description: docOf(symbol),
    // The comment before it is the description.
    code: codeOf(at).replace(/^(\/\*\*[^]*?\*\/\s*)?(export )?(declare )?/, ''),
  });
}

/** The section of the app's settings, such as `toast` in `provideBsConfig({ toast: … })`. */
function configOf(file) {
  for (const statement of file.statements) {
    if (!ts.isModuleDeclaration(statement) || !ts.isStringLiteral(statement.name)) continue;
    const [property] = statement.body.statements[0].members;
    return { key: property.name.getText(), type: property.type.getText() };
  }
}

// ---- What the demo and the README say ----

const descriptions = new Map(
  [
    ...read('projects/ngxb/README.md').matchAll(/^\| `@whiteink\/ngxb\/([\w-]+)` +\| (.+?) +\|$/gm),
  ].map(([, name, text]) => [name, text]),
);

/** Two things of the demo that another app does not have: the calendar and the language of its header. */
function withoutDemo(path) {
  let text = read(path);
  if (text.includes('DemoSettings')) {
    text = text
      .replace(/^import { DemoSettings }.*\n/m, '')
      .replace(/^import {([^}]+)} from '@whiteink\/ngxb\/datepicker';/m, (_, names) => {
        // Prettier puts many names on lines of their own.
        const all = new Set([...names.match(/[^\s,]+/g), 'BsCalendarGregorian']);
        return `import { ${[...all].sort().join(', ')} } from '@whiteink/ngxb/datepicker';`;
      })
      // An example that needs nothing else of the datepicker has no line for it.
      .replace(/^import .+ from '@angular\/core';\n/m, (line) =>
        text.includes('DemoSettings).calendar') && !text.includes('@whiteink/ngxb/datepicker')
          ? `${line}import { BsCalendarGregorian } from '@whiteink/ngxb/datepicker';\n`
          : line,
      )
      .replace(
        'inject(DemoSettings).calendar;',
        'signal(new BsCalendarGregorian()); // Or new BsCalendarJalali(), with locale="fa".',
      )
      .replace('inject(DemoSettings).locale;', "signal('en');")
      .replace('inject(DemoSettings);', "{ locale: signal('en') };")
      .replace(/^import { ([^}]+) } from '@angular\/core';/m, (_, names) => {
        const all = new Set([...names.split(', '), 'signal']);
        if (!text.replace(/inject\(DemoSettings\)/g, '').includes('inject(')) all.delete('inject');
        return `import { ${[...all].join(', ')} } from '@angular/core';`;
      });
  }
  if (/from '\./.test(text)) problems.push(`${path} needs a file that an app does not have.`);
  return text;
}

/** The examples of a page: the list as the demo shows it, with the files word for word. */
function examplesOf(page) {
  const folder = `${PAGES}/${page}`;
  if (!existsSync(folder)) return [];
  const sources = read(`${folder}/sources.ts`);
  const files = new Map(
    [...sources.matchAll(/^import (\w+) from '(.+?)'/gm)].map(([, name, file]) => [name, file]),
  );
  const keys = new Map(
    [...sources.matchAll(/^ {2}'?([\w-]+)'?: (\w+),$/gm)].map(([, key, name]) => [
      key,
      files.get(name),
    ]),
  );
  const list = [];
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && node.name.getText() === 'EXAMPLES') {
      for (const { properties } of node.initializer.elements) {
        const of = (name) => properties.find((p) => p.name.getText() === name).initializer;
        const file = keys.get(of('source').argumentExpression.text);
        if (!file) throw new Error(`${folder}: no file for the example ${of('id').text}.`);
        list.push({
          id: of('id').text,
          title: of('title').text,
          text: of('text').text,
          source: withoutDemo(`${folder}/${file.slice(2)}`),
        });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(parse(`${folder}/examples.ts`));
  return list;
}

/** The tables of a page, for the CSS variables, classes and keys, which types do not have. */
async function docsOf(page) {
  const path = `${PAGES}/${page}/api.ts`;
  if (!existsSync(path)) return [];
  const code = ts.transpile(read(path), { module: ts.ModuleKind.ESNext });
  const { API } = await import(`data:text/javascript,${encodeURIComponent(code)}`);
  return API.map(({ title, text, columns, rows }) => compact({ title, text, columns, rows }));
}

/** Default values that the source works out, and meanings that its comments leave out. Not of options and settings. */
function addFromDocs(exports, docs) {
  const tables = docs.filter(({ title }) => !/options|settings|provideBsConfig/i.test(title));
  const rows = tables.flatMap(({ columns, rows }) =>
    rows.map((row) => Object.fromEntries(columns.map((column, i) => [column, row[i]]))),
  );
  for (const input of exports.flatMap(({ inputs = [] }) => inputs)) {
    const own = rows.filter(({ Name }) => Name === input.name);
    // Two tables about the same name may mean two things.
    if (own.length !== 1) continue;
    const [row] = own;
    if (!input.description && row.Meaning) input.description = row.Meaning;
    if (input.default || input.required || !row.Default || row.Default === 'none') continue;
    // Some are words, such as `made up`.
    if (
      /^(true|false|null|String|LOCALE_ID|Bs\w+|-?\d+|'.*'|\[.*\]|\(\) => \w+)$/.test(row.Default)
    )
      input.default = row.Default;
    else input.description = `${input.description ?? ''} Default: ${row.Default}.`.trim();
  }
}

/** The optional peers, which only some entry points need. */
const { peerDependenciesMeta } = JSON.parse(read('projects/ngxb/package.json'));
const packageOf = (id) =>
  id
    .split('/')
    .slice(0, id.startsWith('@') ? 2 : 1)
    .join('/');
const peersOf = (name, seen = new Set()) => {
  if (seen.has(name)) return seen;
  seen.add(name);
  const code = read(`dist/whiteink/ngxb/fesm2022/${name}.mjs`);
  for (const [, from] of code.matchAll(/from '([^']+)'/g)) {
    if (from.startsWith(NAME)) peersOf(from.slice(1).replaceAll('/', '-'), seen);
    else if (packageOf(from) in peerDependenciesMeta) seen.add(packageOf(from));
  }
  return seen;
};

const problems = [];
const pages = globSync(`${PAGES}/*/page.ts`).map((path) => basename(dirname(path)));
const entries = [];
for (const path of paths) {
  const file = basename(path, '.d.ts');
  const name = file.slice('whiteink-ngxb-'.length);
  const from = name ? `${NAME}/${name}` : NAME;
  const source = program.getSourceFile(path);
  const symbols = checker
    .getExportsOfModule(checker.getSymbolAtLocation(source))
    .filter((s) => !s.name.startsWith('ɵ'))
    .sort((a, b) => (a.name < b.name ? -1 : 1));
  const docs = name ? await docsOf(name) : [];
  const exports = symbols
    .map((symbol) => describe(symbol, name))
    .sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind));
  addFromDocs(exports, docs);
  const MAIN = 'The settings of the app and what the entry points share';
  const description = name ? descriptions.get(name) : MAIN;
  // An entry point without public names is only for the others.
  if (exports.length && !description)
    problems.push(`${from} has no row in projects/ngxb/README.md.`);
  const entry = {
    name: name || 'core',
    import: from,
    description,
    peers: [...peersOf(file)].filter((peer) => peer in peerDependenciesMeta).sort(),
    config: configOf(source),
    exports,
    docs,
    examples: name ? examplesOf(name) : [],
  };
  if (exports.length) entries.push(compact(entry));
}
const isEntry = (page) => entries.some((entry) => entry.name === page);
const guides = [];
for (const name of pages.filter((page) => !isEntry(page)).sort())
  guides.push({ name, docs: await docsOf(name), examples: examplesOf(name) });
const { version } = JSON.parse(read('projects/ngxb/package.json'));
const manifest = {
  manifestVersion: 1,
  package: NAME,
  version,
  entries,
  guides,
};

// ---- The skill ----

const cell = (text) => text.replaceAll('|', '\\|');
const list = (items) =>
  items
    .map(({ name, required, model }) => `\`${name}${required ? '*' : ''}${model ? '↔' : ''}\``)
    .join(' ');
const skill = `---
name: ngxb-components
description: Every entry point of @whiteink/ngxb with its selectors, inputs, outputs and services. Use it to find which component to import, from where, and what its inputs are called, before you write a template with bs-… or [bs…].
---

<!-- Written by \`npm run generate:ai-manifest\`. Do not edit it by hand. -->

# The components of ${NAME}

Import each part from its own entry point: \`import { BsToastService } from '${NAME}/toast';\`. There is no module.

In the tables, \`*\` is required and \`↔\` can be bound with \`[( )]\`. Types, default values and examples are in \`${MANIFEST}\`, which the MCP server \`ngxb\` reads: \`get_component_api\` and \`get_usage_example\`.
${manifest.entries
  .map((entry) => {
    const rows = entry.exports.filter(({ selector }) => selector);
    const others = entry.exports.filter(
      ({ kind, selector }) => !selector && !/interface|type/.test(kind),
    );
    return [
      `\n## ${entry.import}\n`,
      `${entry.description}.`.replace(/\.\.$/, '.'),
      entry.peers && `\nNeeds ${entry.peers.map((peer) => `\`${peer}\``).join(' and ')}.`,
      entry.config &&
        `\nSettings: \`provideBsConfig({ ${entry.config.key}: … })\`, a \`${entry.config.type}\`.`,
      rows.length && '\n| Class | Selector | Inputs | Outputs |\n| --- | --- | --- | --- |',
      ...rows.map(
        ({ name, selector, inputs = [], outputs = [] }) =>
          `| \`${name}\` | \`${cell(selector)}\` | ${list(inputs)} | ${list(outputs)} |`,
      ),
      others.length && `\nAlso: ${others.map(({ name }) => `\`${name}\``).join(', ')}.`,
    ]
      .filter(Boolean)
      .join('\n');
  })
  .join('\n')}
`;

if (problems.length) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
const files = { [MANIFEST]: `${JSON.stringify(manifest, null, 2)}\n`, [SKILL]: skill };
if (process.argv.includes('--check')) {
  const old = Object.keys(files).filter((path) => !existsSync(path) || read(path) !== files[path]);
  if (old.length) {
    console.error(`Out of date: ${old.join(', ')}. Run npm run generate:ai-manifest.`);
    process.exit(1);
  }
  console.log(`The manifest of ${manifest.entries.length} entry points is up to date.`);
} else {
  for (const [path, text] of Object.entries(files)) writeFileSync(path, text);
  console.log(
    `Wrote ${Object.keys(files).join(' and ')}: ${manifest.entries.length} entry points.`,
  );
}
