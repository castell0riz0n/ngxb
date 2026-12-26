// What the scripts about the library's types share.
import ts from 'typescript';

export const TYPES = 'dist/whiteink/ngxb/types';
export const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });

/** TypeScript writes `'a' | 'b'` in another order from one build to the next. */
export const withSortedUnions = (context) => (root) => {
  const file = root.getSourceFile();
  const visit = (node) => {
    const next = ts.visitEachChild(node, visit, context);
    if (!ts.isUnionTypeNode(next)) return next;
    const textOf = (type) => printer.printNode(ts.EmitHint.Unspecified, type, file);
    const types = next.types.map((type) => [textOf(type), type]);
    types.sort(([a], [b]) => (a < b ? -1 : 1));
    return context.factory.createUnionTypeNode(types.map(([, type]) => type));
  };
  return ts.visitNode(root, visit);
};
