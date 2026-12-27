import { DirEntry, Tree } from '@angular-devkit/schematics';

/** The paths of the app's own files below a folder. `tree.visit` would go through node_modules. */
export function filesIn(tree: Tree, folder: string, pattern: RegExp): string[] {
  const read = (directory: DirEntry): string[] => [
    ...directory.subfiles
      .filter((name) => pattern.test(name))
      .map((name) => `${directory.path === '/' ? '' : directory.path}/${name}`),
    ...directory.subdirs
      .filter((name) => !/^(\.|node_modules$|dist$)/.test(name))
      .flatMap((name) => read(directory.dir(name))),
  ];
  return read(tree.getDir(folder));
}
