import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '<bs-command>',
    text: 'It shows nothing until it is open. exportAs bsCommand.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['commands', 'readonly BsCommand[]', '', 'Required. What people can find.'],
      ['open', 'boolean', 'false', 'Two-way. Set it from a button, too: not everybody has keys.'],
      ['query', 'string', "''", 'Two-way. What was typed. Empty again once it is closed.'],
      [
        'shortcut',
        'string',
        "'Control+K'",
        "The keys that open and close it. Control is ⌘ on a Mac. '' for none. It does nothing while another dialog is open.",
      ],
      ['placeholder', 'string', 'of the settings', 'The text in the empty field.'],
      ['loading', 'boolean', 'false', 'Says that more are on their way.'],
      ['filtered', 'boolean', 'false', 'The app has searched already. Shows all, in your order.'],
      ['(run)', 'BsCommand', '', 'One was chosen. Its own action is called right after.'],
      ['shortcutLabel()', 'string', '', 'Such as Ctrl+K or ⌘K, for a kbd on your button.'],
      ['ariaShortcut()', 'string | null', '', 'The same for aria-keyshortcuts.'],
    ],
  },
  {
    title: 'BsCommand',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['id', 'string', 'Different for each.'],
      ['label', 'string', 'What it does, in a few words.'],
      ['group', 'string', 'The heading it stands under. Those without one come first.'],
      ['keywords', 'readonly string[]', 'Other words that find it. They are not shown.'],
      ['hint', 'string', 'A short text at the end of the row, such as its own shortcut.'],
      ['iconClass', 'string', "Classes of an icon, such as 'bi bi-gear'."],
      ['disabled', 'boolean', 'It is there, but cannot be chosen.'],
      ['action', '() => void', 'What it does. Or listen to (run).'],
    ],
  },
  {
    title: 'ng-template bsCommandItem',
    text: 'Draws each row.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['$implicit', 'BsCommand', 'The command.'],
      ['active', 'boolean', 'The arrow keys are on it.'],
      ['query', 'string', 'What was typed, for bsHighlight.'],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'Default', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['--ngxb-command-width', '36rem', 'As wide as it gets.'],
      ['--ngxb-command-height', '28rem', 'As high as it gets. The list scrolls.'],
      ['--ngxb-command-offset', '12vh', 'How far it is from the top. 0.5rem on a phone.'],
    ],
  },
  {
    title: 'Settings',
    text: 'provideBsConfig({ command: { … } }).',
    columns: ['Name', 'Default', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['shortcut', "'Control+K'", 'For all that have none of their own.'],
      ['labels.title', "'Commands'", 'The name of the dialog and of its field.'],
      ['labels.placeholder', "'What do you want to do?'", 'The text in the empty field.'],
      ['labels.noResults', "'Nothing found'", 'Shown and read out.'],
      ['labels.loading', "'Loading…'", 'Shown and read out.'],
      ['labels.results', "(count) => '3 results'", 'Read out while people type.'],
    ],
  },
];
