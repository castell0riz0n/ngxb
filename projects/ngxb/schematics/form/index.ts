import { Rule } from '@angular-devkit/schematics';
import { generateFromFiles } from '@schematics/angular/utility/generate-from-files';
import { findApp } from '../utility/app';

export default function form(options: { name: string; path?: string; project?: string }): Rule {
  return async (tree) => {
    const { name, project } = await findApp(tree, options.project);
    return generateFromFiles({
      ...options,
      project: name,
      prefix: project.prefix ?? 'app',
    });
  };
}
