import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'BsTourService',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'start(steps, options?)',
        'BsTourRef | null',
        'Starts a tour, and ends one that runs. null where there is nothing to show: without steps, on a server, or with once for those who have seen it.',
      ],
      [
        'options.id',
        'string',
        'Under which this browser remembers that it was seen, to the end or not.',
      ],
      ['options.once', 'boolean', 'Not again for those who have seen it.'],
      ['hasSeen(id)', 'boolean', 'Whether it was seen in this browser.'],
      ['forget(id)', 'void', 'Lets it be shown again.'],
    ],
  },
  {
    title: 'BsTourStep',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'target',
        'string | (() => Element)',
        'The name of a [bsTourAnchor], or a function that finds the element.',
      ],
      ['title', 'string', 'The heading.'],
      ['text', 'string | TemplateRef', 'What is said about it.'],
      [
        'placement',
        'BsPlacement',
        'Where the text stands. Default is bottom, and another side where there is no room.',
      ],
      [
        'before',
        '() => unknown',
        "Runs before the step, such as () => router.navigateByUrl('/orders'). A promise is waited for.",
      ],
    ],
  },
  {
    title: 'BsTourRef',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['step', 'Signal<number>', 'Which step people see, from 0.'],
      ['next(), back(), end()', 'void', 'What the buttons do.'],
      [
        'closed',
        'Promise<{ completed, step }>',
        'Ends with the tour. completed is false for those who left before nothing was left to show.',
      ],
    ],
  },
  {
    title: 'provideBsConfig({ tour: { labels } })',
    columns: ['Name', 'Default'],
    codeColumns: 2,
    rows: [
      ['next, back, skip, done', "'Next', 'Back', 'Skip', 'Done'"],
      ['progress', '(step, count) => `${step} of ${count}`'],
    ],
  },
];
