import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs',
    text: 'For bs-timeline.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'items',
        'BsTimelineItem[]',
        '[]',
        'id, title, start, and end, which is not included. Also laneId, color, progress from 0 to 1, milestone, editable and data. The timeline never changes them.',
      ],
      ['lanes', 'BsTimelineLane[]', '[]', 'id and title. Without lanes, all items are in one.'],
      ['orientation', "'horizontal' | 'vertical'", "'horizontal'", 'Which way the time runs.'],
      [
        'layout',
        "'grid' | 'feed' | 'feed-alternating'",
        "'grid'",
        'For vertical: lanes side by side, or a list of what happened, on one side or on both.',
      ],
      [
        'scale',
        "'month-grid' | 'day' | '12h' | '6h' | '4h' | '2h'",
        "'day'",
        'How long a column is. Items snap to it. month-grid shows whole months of the calendar.',
      ],
      [
        'date',
        'Date',
        'today',
        'Two-way. The first day that is shown, or with month-grid a day of the first month.',
      ],
      ['visibleDays', 'number', '7', 'How many days are shown. Not for month-grid.'],
      ['monthRange', 'number', '1', 'How many months month-grid shows.'],
      ['calendar', 'BsCalendarInput', 'Gregorian', 'As for the datepicker.'],
      ['locale', 'string', 'LOCALE_ID', 'The language of days, months and digits.'],
      ['numerals', "'latn' | 'arab' | 'arabext'", "the locale's", 'Digits.'],
      ['editable', 'boolean', 'true', 'Whether items can be moved and resized.'],
      [
        'itemMenu',
        'BsContextMenuContent<BsTimelineItem<T>> | null',
        'none',
        'A context menu for items: a list, a function that makes one, or a template.',
      ],
      [
        'slotMenu',
        'BsContextMenuContent<BsTimelinePlace> | null',
        'none',
        'For free room, with its start, end and laneId.',
      ],
    ],
  },
  {
    title: 'Outputs',
    columns: ['Name', 'When'],
    codeColumns: 1,
    rows: [
      ['itemClick, itemDoubleClick', 'With item and event. Enter and Space click, too.'],
      ['slotClick', 'A click on free room, or Enter there, with start, end, laneId and event.'],
      [
        'itemDrop',
        'An item was moved. With item, oldStart, oldEnd, newStart, newEnd, oldLaneId, newLaneId and revert(). The timeline shows it at the new place until items changes or revert() is called. If you do neither, it stays there.',
      ],
      ['itemResize', 'An end of an item was pulled. With the same as itemDrop.'],
    ],
  },
  {
    title: 'Your own content',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['<ng-template bsTimelineItem let-item>', 'What is inside an item, in place of its title.'],
    ],
  },
  {
    title: 'Keys',
    text: 'In a right-to-left page, left and right change places.',
    columns: ['Key', 'Does'],
    codeColumns: 1,
    rows: [
      ['Enter, Space', 'Clicks the item or the free place.'],
      ['Arrow keys', 'On a free place: go to the next one, or to the next lane.'],
      ['Alt + arrow along the time', 'Moves an item by one step of the scale.'],
      ['Alt + Shift + arrow along the time', 'Moves its end.'],
      ['Alt + arrow across the lanes', 'Moves it to the next lane.'],
      ['Escape', 'Gives up a drag with the mouse.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ timeline: { … } }).',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['calendar, locale, numerals', 'as above', 'as above', 'As the inputs above.'],
      [
        'firstDayOfWeek',
        'number',
        "the calendar's",
        '1 for Monday to 7 for Sunday. Decides which days are shaded as days off.',
      ],
      ['labels.timeline', 'string', "'Timeline'", 'The name of the timeline for screen readers.'],
      [
        'labels.item, labels.moved',
        '(title, start, end, lane) => string',
        'joined with commas',
        'What screen readers hear for an item, and after it was moved with the keyboard.',
      ],
    ],
  },
  {
    title: 'CSS variables',
    text: 'Set them on bs-timeline.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--ngxb-timeline-slot-size', 'How long a column is. 3rem.'],
      ['--ngxb-timeline-row-size', 'How high an item is. 2rem.'],
      ['--ngxb-timeline-label-size', 'The width of the names of the lanes. 8rem.'],
      ['--ngxb-timeline-max-height', 'Above this it scrolls, and the header stays.'],
      ['--ngxb-timeline-item-bg, --ngxb-timeline-item-color', 'An item, and its edge.'],
      ['--ngxb-timeline-weekend-bg, --ngxb-timeline-now-color', 'Days off, and the line of now.'],
      ['--ngxb-timeline-grid-color', 'The lines.'],
    ],
  },
];
