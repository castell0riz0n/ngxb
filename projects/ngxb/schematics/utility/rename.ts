import { Rule, Tree } from '@angular-devkit/schematics';
import * as ts from 'typescript';
import { filesIn } from './files';

/**
 * Renames CSS variables, such as `{ '--ngxb-old': '--ngxb-new' }`, in styles, templates and code.
 * For a migration, see "When something gets another name" in CONTRIBUTING.md.
 */
export function renameCssVariables(names: Record<string, string>): Rule {
  const old = new RegExp(`(?<![\\w-])(${Object.keys(names).join('|')})(?![\\w-])`, 'g');
  return (tree) =>
    change(tree, /\.(css|scss|sass|less|html|ts)$/, (text) =>
      text.replace(old, (name) => names[name]),
    );
}

export interface ImportRename {
  /** Where it was imported from. */
  from: string;
  /** Its old name. Without it, all that comes from there moves. */
  name?: string;
  /** Where it is now, if that is another place. */
  toModule?: string;
  toName?: string;
}

/**
 * Renames what is imported or exported again, or moves it to another entry point. The rest of a
 * file keeps the old name, with `import { New as Old }`, so nothing else in it can break.
 */
export function renameImports(renames: readonly ImportRename[]): Rule {
  return (tree) =>
    change(tree, /\.ts$/, (text, path) => {
      if (!renames.some(({ from }) => text.includes(from))) return text;
      const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
      const edits = source.statements.flatMap((statement) => {
        const written = rewrite(statement, renames);
        return written ? [{ start: statement.getStart(), end: statement.end, written }] : [];
      });
      return edits.reduceRight(
        (result, { start, end, written }) => result.slice(0, start) + written + result.slice(end),
        text,
      );
    });
}

/** The new text of an import or an export, or null if it stays. */
function rewrite(statement: ts.Statement, renames: readonly ImportRename[]): string | null {
  const isImport = ts.isImportDeclaration(statement);
  if (!isImport && !ts.isExportDeclaration(statement)) return null;
  const { moduleSpecifier } = statement;
  if (!moduleSpecifier || !ts.isStringLiteral(moduleSpecifier)) return null;
  const from = moduleSpecifier.text;
  const mine = renames.filter((rename) => rename.from === from);
  const all = mine.find(({ name }) => !name)?.toModule ?? from;
  const quote = moduleSpecifier.getText()[0];
  const named = isImport ? statement.importClause?.namedBindings : statement.exportClause;

  if (!named || !(ts.isNamedImports(named) || ts.isNamedExports(named))) {
    if (all === from) return null;
    const start = statement.getStart();
    const text = statement.getText();
    return (
      text.slice(0, moduleSpecifier.getStart() - start) +
      quote +
      all +
      quote +
      text.slice(moduleSpecifier.end - start)
    );
  }

  let isChanged = all !== from;
  const modules = new Map<string, string[]>();
  // A default import stays with what does not move.
  const first = isImport ? statement.importClause?.name?.text : undefined;
  if (first) modules.set(all, []);
  for (const element of named.elements) {
    const old = (element.propertyName ?? element.name).text;
    const rename = mine.find(({ name }) => name === old);
    if (rename) isChanged = true;
    const name = rename?.toName ?? old;
    const known = element.name.text;
    const place = rename?.toModule ?? all;
    const type = element.isTypeOnly ? 'type ' : '';
    const list = modules.get(place) ?? [];
    list.push(type + (name === known ? name : `${name} as ${known}`));
    modules.set(place, list);
  }
  if (!isChanged) return null;
  const isType = isImport
    ? statement.importClause?.phaseModifier === ts.SyntaxKind.TypeKeyword
    : statement.isTypeOnly;
  const verb = `${isImport ? 'import' : 'export'}${isType ? ' type' : ''}`;
  return [...modules]
    .map(([place, names]) => {
      const list = names.length ? `{ ${names.join(', ')} }` : '';
      const what = [place === all ? first : '', list].filter(Boolean).join(', ');
      return `${verb} ${what} from ${quote}${place}${quote};`;
    })
    .join('\n');
}

function change(tree: Tree, pattern: RegExp, edit: (text: string, path: string) => string): void {
  for (const path of filesIn(tree, '/', pattern)) {
    const text = tree.readText(path);
    const changed = edit(text, path);
    if (changed !== text) tree.overwrite(path, changed);
  }
}
