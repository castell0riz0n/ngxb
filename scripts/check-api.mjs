// Compares what the built library offers with docs/api.txt, so that no public type changes by accident.
// After a change on purpose: npm run check:api -- --update
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import ts from 'typescript';

const FILE = 'docs/api.txt';
const TYPES = 'dist/whiteink/ngxb/types';
const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });

/** Of a class, what is neither for itself nor for Angular alone. ɵdir and ɵcmp stay: they name the inputs. */
const isPublic = (member) =>
  !(
    ts.getCombinedModifierFlags(member) &
    (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)
  ) && member.name?.text !== 'ɵfac';

/** Imports, and what only the entry points use among themselves. Its classes and types stay: public ones are built on them. */
const isInternal = (statement) =>
  ts.isImportDeclaration(statement) ||
  (ts.isFunctionDeclaration(statement) && statement.name.text.startsWith('ɵ')) ||
  (ts.isVariableStatement(statement) &&
    statement.declarationList.declarations.every(({ name }) => name.text.startsWith('ɵ')));

/** TypeScript writes `'a' | 'b'` in another order from one build to the next. */
const withSortedUnions = (context) => (file) => {
  const visit = (node) => {
    const next = ts.visitEachChild(node, visit, context);
    if (!ts.isUnionTypeNode(next)) return next;
    const textOf = (type) => printer.printNode(ts.EmitHint.Unspecified, type, file);
    const types = next.types.map((type) => [textOf(type), type]);
    types.sort(([a], [b]) => (a < b ? -1 : 1));
    return context.factory.createUnionTypeNode(types.map(([, type]) => type));
  };
  return ts.visitNode(file, visit);
};

const withoutPrivate = (context) => (file) => {
  const { factory } = context;
  const statements = file.statements
    .filter((statement) => !isInternal(statement))
    .map((statement) =>
      ts.isClassDeclaration(statement)
        ? factory.updateClassDeclaration(
            statement,
            statement.modifiers,
            statement.name,
            statement.typeParameters,
            statement.heritageClauses,
            statement.members.filter(isPublic),
          )
        : statement,
    );
  return factory.updateSourceFile(file, statements);
};

const entries = globSync(`${TYPES}/*.d.ts`).sort();
if (!entries.length) throw new Error(`Nothing in ${TYPES}. Build the library first.`);
const text = entries
  .map((path) => {
    const source = readFileSync(path, 'utf8');
    const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
    const { transformed } = ts.transform(file, [withoutPrivate, withSortedUnions]);
    return `// ${basename(path, '.d.ts')}\n${printer.printFile(transformed[0])}`;
  })
  .join('\n');

if (process.argv.includes('--update')) {
  writeFileSync(FILE, text);
  console.log(`Wrote ${FILE}.`);
} else {
  const lines = (content) => content.split(/\r?\n/);
  const [before, now] = [lines(readFileSync(FILE, 'utf8')), lines(text)];
  if (before.join('\n') !== now.join('\n')) {
    const only = (some, others) => some.filter((line) => !others.includes(line)).slice(0, 20);
    for (const line of only(before, now)) console.error(`- ${line}`);
    for (const line of only(now, before)) console.error(`+ ${line}`);
    console.error(`The API is not the one in ${FILE}. On purpose? npm run check:api -- --update`);
    process.exit(1);
  }
  console.log(`The API of ${entries.length} entry points is as in ${FILE}.`);
}
