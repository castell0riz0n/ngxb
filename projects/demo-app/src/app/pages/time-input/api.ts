import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs',
    text: 'For <bs-time-input> and for your own input[bsTimeInput]. Both work in all kinds of Angular forms.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'value',
        'string | null',
        'null',
        "Two-way. Hours and minutes, such as '21:30'. '21:30:00' from a server is understood, too.",
      ],
      [
        'minTime, maxTime',
        'string',
        'none',
        "Such as '08:00'. A time outside of them is an error.",
      ],
      [
        'step',
        'number',
        '15',
        'Minutes, for the arrow keys and the list. Any minute can be typed.',
      ],
      ['locale', 'string', 'LOCALE_ID', "Such as 'fa-IR'."],
      ['hourCycle', "'h12' | 'h23'", 'of the language', '9:30 PM or 21:30.'],
      ['disabled', 'boolean', 'false', 'Turns the field off.'],
      ['readonly', 'boolean', 'false', 'It can be read and copied, but not changed.'],
    ],
  },
  {
    title: 'Only <bs-time-input>',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['showList', 'boolean', 'true', 'The button with the list of times from minTime to maxTime.'],
      ['panelClass, itemClass', 'string', '', 'Classes for the list, and for each time in it.'],
      ['inputId', 'string', 'made up', 'For the for of a label.'],
      ['size', "'sm' | 'lg'", 'none', 'As the other fields of Bootstrap.'],
      ['showInvalid', 'boolean', 'false', 'Draws the red border.'],
      [
        'placeholder, aria-label, aria-labelledby, aria-describedby',
        'as on an input',
        'none',
        'Passed on to the input.',
      ],
      [
        '[bsFieldStart], [bsFieldEnd]',
        'content',
        'none',
        'Elements with these attributes stand inside, before and after the time.',
      ],
    ],
  },
  {
    title: 'Errors in a form',
    columns: ['Name', 'Content', 'When'],
    codeColumns: 2,
    rows: [
      ['bsTimeInvalid', '{ text }', 'The text is no time. The value is null.'],
      ['bsTimeMin', '{ min, actual }', 'It is earlier than minTime.'],
      ['bsTimeMax', '{ max, actual }', 'It is later than maxTime.'],
    ],
  },
  {
    title: 'Settings',
    text: 'provideBsConfig({ timeInput: { … } }).',
    columns: ['Name', 'Default', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['locale, hourCycle, step', 'as above', 'For all fields that do not say it.'],
      ['labels', "{ choose: 'Choose a time' }", 'The button that opens the list.'],
    ],
  },
];
