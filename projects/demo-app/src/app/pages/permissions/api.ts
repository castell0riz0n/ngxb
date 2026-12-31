import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'BsPermissionService',
    text: 'Permissions are texts of your own, such as orders.edit. In a template or a computed, the methods are read like signals.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'set(permissions)',
        'readonly string[] | ReadonlySet<string> | null',
        'Says what people may do. Call it after a login, with an empty list after a logout or for somebody who may do nothing, and with null only while it is not known.',
      ],
      ['ready', 'Signal<boolean>', 'Whether the app has said it. Until then, nothing is allowed.'],
      ['whenReady()', 'Promise<void>', 'Ends once it is known.'],
      ['has(permission)', 'boolean', 'Whether people have it.'],
      [
        'hasAny(permissions), hasAll(permissions)',
        'boolean',
        'Whether they have one of them, or all.',
      ],
    ],
  },
  {
    title: '*bsCan',
    text: "Such as *bsCan=\"['orders.edit', 'orders.delete']; all: true; else denied\". Nothing is drawn before it is known, not even what stands behind else.",
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'bsCan',
        'string | readonly string[]',
        'required',
        'Which permission it needs, or one of which.',
      ],
      ['all', 'boolean', 'false', 'Whether it needs all of them.'],
      ['else', 'TemplateRef', '', 'What the others see.'],
    ],
  },
  {
    title: 'bsCanGuard(permission, options?)',
    text: 'For canActivate, canActivateChild and canMatch of a route. It waits until it is known what people may do, so call set([]) for those who are not logged in, and also on a server, or they wait for ever.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['all', 'boolean', 'false', 'Whether all of the permissions are needed.'],
      [
        'otherwise',
        '() => unknown',
        '() => false',
        "Where to go instead, such as () => inject(Router).parseUrl('/login').",
      ],
    ],
  },
  {
    title: 'provideBsConfig({ permissions })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'check',
        '(granted: ReadonlySet<string>, wanted: string) => boolean',
        'Compares in another way, such as orders.* for all that begins with orders.',
      ],
    ],
  },
];
