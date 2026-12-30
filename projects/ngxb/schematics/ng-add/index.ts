import { chain, noop, Rule, SchematicsException, Tree } from '@angular-devkit/schematics';
import { addDependency, addRootProvider, updateWorkspace } from '@schematics/angular/utility';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findApp } from '../utility/app';
import { filesIn } from '../utility/files';

interface Options {
  project?: string;
  direction?: 'ltr' | 'rtl';
  calendar?: 'gregorian' | 'jalali' | 'hijri' | 'hebrew';
  theme?: 'default' | 'slate-indigo' | 'signal';
  aria?: boolean;
  markdown?: boolean;
  richEditor?: boolean;
  locale?: string;
}

type Style = string | { input: string };

const CALENDARS = {
  gregorian: null,
  jalali: 'BsCalendarJalali',
  hijri: 'BsCalendarHijri',
  hebrew: 'BsCalendarHebrew',
};
const BOOTSTRAP_CSS = 'node_modules/bootstrap/dist/css/bootstrap.min.css';
const THEMES = 'node_modules/@whiteink/ngxb/themes';
const inputOf = (style: Style) => (typeof style === 'string' ? style : style.input);

export default function ngAdd(options: Options): Rule {
  return async (tree) => {
    const { peerDependencies } = readOwn();
    checkBootstrap(tree, peerDependencies['bootstrap']);
    const { name, project } = await findApp(tree, options.project);
    const root = project.sourceRoot ?? join(project.root, 'src');
    const build = project.targets.get('build')!.options ?? {};
    const index = build['index'] ?? `${root}/index.html`;
    return chain([
      addDependency('bootstrap', peerDependencies['bootstrap']),
      options.aria ? addAria : noop(),
      options.markdown ? addDependency('marked', peerDependencies['marked']) : noop(),
      ...Object.entries(peerDependencies)
        .filter(([peer]) => options.richEditor && peer.startsWith('prosemirror-'))
        .map(([peer, version]) => addDependency(peer, version)),
      addStyles(name, options.theme),
      addSettings(name, root, options),
      writeIndex(typeof index === 'string' ? index : (index as { input: string }).input, options),
    ]);
  };
}

/** The package.json of this library, with the versions that it is made for. */
const readOwn = (): { peerDependencies: Record<string, string> } =>
  JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf8'));

/** Stops when the app has an older Bootstrap. */
function checkBootstrap(tree: Tree, needed: string): void {
  const { dependencies, devDependencies } = readPackage(tree);
  const version = dependencies?.['bootstrap'] ?? devDependencies?.['bootstrap'];
  if (Number(version?.match(/\d+/)?.[0]) < 6) {
    throw new SchematicsException(
      `This app uses Bootstrap ${version}, and @whiteink/ngxb needs Bootstrap ${needed}. ` +
        'Its classes have other names, so move the app to Bootstrap 6 first. Nothing was changed.',
    );
  }
}

function readPackage(tree: Tree) {
  return tree.readJson('/package.json') as Partial<
    Record<'dependencies' | 'devDependencies', Record<string, string>>
  >;
}

/** Both in the version of the app's Angular. */
const addAria: Rule = (tree) => {
  const version = readPackage(tree).dependencies?.['@angular/core'];
  if (!version) throw new SchematicsException('package.json does not name @angular/core.');
  return chain([addDependency('@angular/cdk', version), addDependency('@angular/aria', version)]);
};

function addStyles(name: string, theme: Options['theme']): Rule {
  return (tree) =>
    updateWorkspace((workspace) => {
      const build = workspace.projects.get(name)!.targets.get('build')!;
      const options = (build.options ??= {});
      let styles = [...((options['styles'] ?? []) as Style[])];
      // In the list itself, or imported by one of its files. The icons of Bootstrap do not count.
      const hasBootstrap = (style: Style) =>
        /(^|[/\\])bootstrap[/\\](dist|scss)[/\\]/.test(inputOf(style)) ||
        /['"(][^'"()]*\bbootstrap\/(dist|scss)\//.test(
          tree.exists(inputOf(style)) ? tree.readText(inputOf(style)) : '',
        );
      if (!styles.some(hasBootstrap)) styles.unshift(BOOTSTRAP_CSS);
      if (theme && theme !== 'default') {
        styles = styles.filter((style) => !inputOf(style).includes('@whiteink/ngxb/themes/theme-'));
        styles.splice(styles.findIndex(hasBootstrap) + 1, 0, `${THEMES}/theme-${theme}.css`);
      }
      options['styles'] = styles;
    });
}

/** Writes only what is not the default anyway. */
function addSettings(name: string, root: string, options: Options): Rule {
  const calendar = CALENDARS[options.calendar ?? 'gregorian'];
  const settings = [
    options.direction === 'rtl' && `direction: 'rtl'`,
    options.locale && `locale: ${JSON.stringify(options.locale).replace(/^"|"$/g, "'")}`,
    calendar && `datepicker: { calendar: ${calendar} }`,
  ].filter(Boolean);
  if (!settings.length) return noop();
  // It sets the three of them, and the texts of the components.
  const isPersian =
    options.direction === 'rtl' &&
    options.calendar === 'jalali' &&
    /^fa\b/.test(options.locale ?? '');
  return (tree, { logger }) => {
    const existing = filesIn(tree, root, /\.ts$/).find((path) =>
      /\bprovide(BsConfig|Persian)\(/.test(tree.readText(path)),
    );
    if (existing) {
      logger.info(
        `${existing} has settings already and stays as it is. You asked for: { ${settings.join(', ')} }`,
      );
      return;
    }
    return addRootProvider(name, ({ code, external }) => {
      if (isPersian) {
        const persian = external('providePersian', '@whiteink/ngxb/persian');
        return code`${persian}(${options.locale === 'fa' ? '' : `{ ${settings[1]} }`})`;
      }
      const provide = external('provideBsConfig', '@whiteink/ngxb');
      const others = settings.filter((setting) => !String(setting).startsWith('datepicker'));
      if (!calendar) return code`${provide}({ ${others.join(', ')} })`;
      const before = others.map((setting) => `${setting}, `).join('');
      return code`${provide}({ ${before}datepicker: { calendar: ${external(calendar, '@whiteink/ngxb/datepicker')} } })`;
    });
  };
}

/** The direction is there before the app starts, and the theme works through its attribute. */
function writeIndex(path: string, { direction, theme, locale }: Options): Rule {
  const attributes = {
    ...(direction === 'rtl' && { dir: 'rtl' }),
    ...(locale && { lang: locale }),
    ...(theme && theme !== 'default' && { 'data-ngxb-theme': theme }),
  };
  return (tree, { logger }) => {
    const entries = Object.entries(attributes);
    if (!entries.length) return;
    const html = tree.exists(path) ? tree.readText(path) : '';
    const tag = html.match(/<html\b[^>]*>/i)?.[0];
    if (!tag) {
      const wanted = entries.map(([name, value]) => `${name}="${value}"`).join(' ');
      logger.warn(`There is no <html> in ${path}. Write this on it yourself: ${wanted}`);
      return;
    }
    const written = entries.reduce((text, [name, value]) => {
      const old = new RegExp(`\\s${name}(\\s*=\\s*("[^"]*"|'[^']*'|[^\\s>]+))?(?=[\\s>])`, 'i');
      return text.replace(old, '').replace(/\s*>$/, ` ${name}="${value}">`);
    }, tag);
    tree.overwrite(
      path,
      html.replace(tag, () => written),
    );
  };
}
