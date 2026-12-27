import { SchematicsException, Tree } from '@angular-devkit/schematics';
import { ProjectDefinition, readWorkspace } from '@schematics/angular/utility';

/** The app of this name, or the only one there is. */
export async function findApp(
  tree: Tree,
  wanted?: string,
): Promise<{ name: string; project: ProjectDefinition }> {
  const { projects } = await readWorkspace(tree);
  const apps = [...projects].filter(
    ([name, { extensions, targets }]) =>
      extensions['projectType'] === 'application' &&
      targets.has('build') &&
      (!wanted || name === wanted),
  );
  if (apps.length !== 1) {
    throw new SchematicsException(
      wanted
        ? `There is no app with the name "${wanted}" here.`
        : `There are ${apps.length} apps here. Name one with --project.`,
    );
  }
  const [[name, project]] = apps;
  return { name, project };
}
