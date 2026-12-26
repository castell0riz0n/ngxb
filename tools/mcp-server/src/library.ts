import { readdirSync, readFileSync } from 'node:fs';

/** What `scripts/generate-manifest.mjs` writes. */
export interface Manifest {
  package: string;
  version: string;
  entries: Entry[];
  /** Pages of the demo about something that is not an entry point. */
  guides: Page[];
}
interface Page {
  name: string;
  docs?: { title: string; text?: string; columns: string[]; rows: string[][] }[];
  examples?: Example[];
}
interface Entry extends Page {
  import: string;
  description: string;
  peers?: string[];
  config?: { key: string; type: string };
  exports: Export[];
}
interface Example {
  id: string;
  title: string;
  text: string;
  source: string;
}
interface Member {
  name: string;
  type?: string;
  required?: boolean;
  default?: string;
  /** Whether `[( )]` binds it. */
  model?: boolean;
  description?: string;
}
interface Export {
  name: string;
  kind: string;
  generics?: string;
  description?: string;
  selector?: string;
  exportAs?: string;
  inputs?: Member[];
  outputs?: Member[];
  members?: Member[];
  context?: string;
  content?: string[];
  code?: string;
}
export interface Skill {
  name: string;
  text: string;
}

const ROOT = new URL('../../../', import.meta.url);

/** Read again each time, so that a new build of the library needs no restart. */
export const readManifest = (): Manifest =>
  JSON.parse(readFileSync(new URL('ngxb-manifest.json', ROOT), 'utf8'));

export const readSkills = (): Skill[] =>
  readdirSync(new URL('skills/', ROOT)).map((name) => ({
    name,
    text: readFileSync(new URL(`skills/${name}/SKILL.md`, ROOT), 'utf8'),
  }));

/** `bs-data-grid`, `BsDataGrid` and `data grid` are the same. */
const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/^bs(?=.)/, '');

/** The entry points that a name can mean, the likeliest first. */
export function find(manifest: Manifest, name: string): Page[] {
  const wanted = plain(name.replace(`${manifest.package}/`, ''));
  if (!wanted) return [];
  const rank = (page: Page) => {
    const names = 'exports' in page ? (page as Entry).exports : [];
    const own = [
      ...names.map((it) => plain(it.name)),
      ...names.flatMap((it) => (it.selector ?? '').split(/[^\w-]+/).map(plain)),
    ];
    if (plain(page.name) === wanted) return 0;
    if (own.includes(wanted)) return 1;
    if (plain(page.name).includes(wanted)) return 2;
    return own.some((it) => it.includes(wanted)) ? 3 : 4;
  };
  return [...manifest.entries, ...manifest.guides]
    .map((page) => ({ page, rank: rank(page) }))
    .filter((it) => it.rank < 4)
    .sort((a, b) => a.rank - b.rank)
    .map((it) => it.page);
}

export const listComponents = ({ entries, guides }: Manifest) =>
  [
    ...entries.map((entry) => {
      const selectors = entry.exports.flatMap((it) => (it.selector ? [`\`${it.selector}\``] : []));
      const services = entry.exports.flatMap((it) =>
        it.kind === 'service' ? [`\`${it.name}\``] : [],
      );
      return [
        `- **${entry.name}** (\`${entry.import}\`): ${entry.description}`,
        selectors.length && `  Selectors: ${selectors.join(', ')}`,
        services.length && `  Services: ${services.join(', ')}`,
      ]
        .filter(Boolean)
        .join('\n');
    }),
    ...guides.map(({ name }) => `- **${name}**: only examples, no entry point`),
  ].join('\n');

const line = ({ name, type, required, default: value, model, description }: Member) =>
  [
    `- \`${name}${type ? `: ${type}` : ''}\``,
    required && ' (required)',
    value && ` = \`${value}\``,
    model && ' (also `[( )]`)',
    description && `: ${description}`,
  ]
    .filter(Boolean)
    .join('');
const section = (title: string, members: Member[] = []) =>
  members.length ? `\n${title}:\n${members.map(line).join('\n')}` : '';
const code = (text: string, language = 'ts') => `\`\`\`${language}\n${text.trimEnd()}\n\`\`\``;
const table = ({ title, text, columns, rows }: NonNullable<Page['docs']>[number]) =>
  [
    `### ${title}`,
    text,
    ...rows.map(
      (row) =>
        `- ${row
          .map((it, i) => it && `${columns[i]}: ${it}`)
          .filter(Boolean)
          .join('. ')}`,
    ),
  ]
    .filter(Boolean)
    .join('\n');

export function describeApi(entry: Page): string {
  if (!('exports' in entry))
    return [`# ${entry.name}`, ...(entry.docs ?? []).map(table)].join('\n\n');
  const { exports, description, peers, config, docs = [] } = entry as Entry;
  const from = (entry as Entry).import;
  const values = exports.filter((it) => !['interface', 'type'].includes(it.kind));
  const parts = exports.map((it) =>
    [
      `## ${it.name}${it.generics ? `<${it.generics}>` : ''} (${it.kind})`,
      it.description,
      it.selector && `Selector: \`${it.selector}\``,
      it.exportAs && `In a template: \`#it="${it.exportAs}"\``,
      it.context && `Context of the template: \`${it.context}\``,
      it.content && `Places for contents: ${it.content.map((slot) => `\`${slot}\``).join(', ')}`,
      section('Inputs', it.inputs),
      section('Outputs', it.outputs),
      section('Methods and signals', it.members),
      it.code && code(it.code),
    ]
      .filter(Boolean)
      .join('\n'),
  );
  return [
    `# ${from}\n${description}`,
    code(`import { ${values.map((it) => it.name).join(', ')} } from '${from}';`),
    peers && `Also install ${peers.join(' and ')}.`,
    config && `Settings: \`provideBsConfig({ ${config.key}: … })\`, of type \`${config.type}\`.`,
    ...parts,
    // What the types do not tell.
    ...docs.filter(({ title }) => /CSS|class|key/i.test(title)).map(table),
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function findExample(page: Page, variant = ''): Example | undefined {
  const { examples = [] } = page;
  // A whole word, or the beginning of one: `reactive` is in `ReactiveFormsModule`, `jalali` in `BsCalendarJalali`.
  const words = (text: string) =>
    ` ${text.replace(/([a-z])(?=[A-Z])/g, '$1 ').replace(/[^\p{L}\p{N}]+/gu, ' ')}`.toLowerCase();
  const wanted = words(variant).trimEnd();
  for (const part of ['id', 'title', 'text', 'source'] as const) {
    const found = examples.find((it) => words(it[part]).includes(wanted));
    if (found) return found;
  }
  return undefined;
}

export function describeExample(manifest: Manifest, name: string, variant?: string): string {
  const pages = find(manifest, name);
  const page = pages.find((it) => findExample(it, variant)) ?? pages[0];
  let example = findExample(page, variant);
  let hint = '';
  if (!example && /^rtl$/i.test(variant ?? '')) {
    example = page.examples?.[0];
    hint =
      'From right to left: put `dir="rtl"` on any element around it, or set `provideBsConfig({ direction: \'rtl\' })` for the whole app. The component follows by itself.';
  }
  const ids = (page.examples ?? []).map((it) => it.id);
  if (example) {
    const others = ids.filter((id) => id !== example.id);
    return [
      `# ${page.name}: ${example.title}\n${example.text}`,
      hint,
      code(example.source),
      others.length && `Other variants: ${others.join(', ')}.`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }
  const elsewhere = variant
    ? [...manifest.entries, ...manifest.guides].flatMap((other) => {
        const found = findExample(other, variant);
        return found ? [`${other.name} (${found.id})`] : [];
      })
    : [];
  return [
    `${page.name} has no example${variant ? ` for "${variant}"` : ''}.`,
    ids.length && `Its variants: ${ids.join(', ')}.`,
    elsewhere.length && `Others that have one: ${elsewhere.join(', ')}.`,
  ]
    .filter(Boolean)
    .join('\n');
}

interface Chunk {
  title: string;
  text: string;
}

function* chunks(manifest: Manifest, skills: Skill[]): Generator<Chunk> {
  for (const page of [...manifest.entries, ...manifest.guides]) {
    if ('exports' in page) {
      const { exports, description } = page as Entry;
      yield { title: page.name, text: description };
      for (const it of exports) {
        const title = `${page.name}: ${it.name}`;
        const about = [it.description, it.selector, it.context, it.code].filter(Boolean).join(' ');
        if (about) yield { title, text: about };
        for (const member of [...(it.inputs ?? []), ...(it.outputs ?? []), ...(it.members ?? [])])
          yield { title: `${title}.${member.name}`, text: line(member).slice(2) };
      }
    }
    for (const { title, text = '', rows } of page.docs ?? [])
      for (const row of [[text], ...rows])
        if (row[0]) yield { title: `${page.name}: ${title}`, text: row.filter(Boolean).join(': ') };
    for (const { id, title, text } of page.examples ?? [])
      yield { title: `${page.name}, example ${id}: ${title}`, text };
  }
  for (const { name, text } of skills) {
    // The generated one only repeats the manifest.
    if (name === 'ngxb-components') continue;
    for (const part of text.split(/^(?=## )/m).slice(1))
      yield { title: `skill ${name}: ${part.slice(3, part.indexOf('\n'))}`, text: part };
  }
}

export function search(manifest: Manifest, skills: Skill[], query: string, limit = 10): string {
  const words = query.toLowerCase().match(/[\p{L}\p{N}-]+/gu) ?? [];
  const found = [...chunks(manifest, skills)]
    .map((chunk) => {
      const [title, text] = [chunk.title.toLowerCase(), chunk.text.toLowerCase()];
      const score = words.reduce(
        (sum, word) => sum + (title.includes(word) ? 3 : 0) + (text.includes(word) ? 2 : 0),
        0,
      );
      const all = words.every((word) => title.includes(word) || text.includes(word));
      return { ...chunk, score: score + (all ? 10 : 0) };
    })
    .filter(({ score }) => score)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
  if (!found.length) return `Nothing about "${query}". list_components names every entry point.`;
  return found
    .map(
      ({ title, text }) =>
        `**${title}**\n${text.length > 600 ? `${text.slice(0, 600)}…` : text.trim()}`,
    )
    .join('\n\n');
}
