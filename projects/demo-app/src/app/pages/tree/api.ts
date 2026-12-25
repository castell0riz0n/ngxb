import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-tree',
    text: 'Built on Angular Aria. Install @angular/aria and @angular/cdk in the version of your Angular. Give the tree an aria-label.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['nodes', 'readonly T[]', '[]', 'The nodes at the top.'],
      [
        'nodeLabel',
        '(node: T) => string',
        'String',
        'The text of a node, which typing also looks for.',
      ],
      [
        'nodeValue',
        '(node: T) => V',
        'the node',
        'What stands for a node in value and expanded. Must be different for each node.',
      ],
      [
        'nodeChildren',
        '(node: T) => readonly T[] | null | undefined',
        '',
        'The children of a node, if they are there already.',
      ],
      [
        'nodeDisabled',
        '(node: T) => boolean',
        '() => false',
        'A disabled node can be reached, but not chosen or opened.',
      ],
      [
        'loadChildren',
        '(node: T) => readonly T[] | Promise<readonly T[]>',
        '',
        'Gets the children of a node when it first opens. They are kept for as long as the node is the same object.',
      ],
      [
        'hasChildren',
        '(node: T) => boolean',
        '() => true',
        'With loadChildren: whether there is something to load.',
      ],
      ['value', 'readonly V[]', '[]', 'The chosen nodes. Use it with [( )].'],
      ['expanded', 'readonly V[]', '[]', 'The open nodes. Use it with [( )].'],
      ['multiple', 'boolean', 'false', 'Allows several. A press on a row then no longer opens it.'],
      ['checkboxes', 'boolean', 'false', 'Draws a check box in front of each node.'],
      ['disabled', 'boolean', 'false', 'Disables the whole tree.'],
      ['softDisabled', 'boolean', 'true', 'Whether the arrow keys stop at disabled nodes too.'],
      ['wrap', 'boolean', 'true', 'After the last node comes the first one.'],
      [
        'typeaheadDelay',
        'number',
        '500',
        'How many milliseconds after a letter the next one starts a new word.',
      ],
      ['id', 'string', 'made up', 'The id of the element.'],
    ],
  },
  {
    title: 'Output',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'loadError',
        '{ node: T; error: unknown }',
        'loadChildren failed. The node is closed again, and opening it makes another try.',
      ],
    ],
  },
  {
    title: 'ng-template[bsTreeNode]',
    text: 'Draws a node. Pass the nodes to it for the type of the first variable.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['$implicit', 'T', 'The node.'],
      ['level', 'number', '1 for the nodes at the top.'],
      ['expanded, selected, loading', 'boolean', 'How it stands.'],
    ],
  },
];
