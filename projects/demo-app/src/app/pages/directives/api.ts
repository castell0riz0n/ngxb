import type { ApiTable } from '../../shared/api-tables';

const table = (title: string, text: string, rows: string[][]): ApiTable => ({
  title,
  text,
  columns: ['Name', 'Type', 'Default', 'Meaning'],
  codeColumns: 3,
  rows,
});

export const API: ApiTable[] = [
  table(
    '[bsClickOutside]',
    'A click that begins inside is none, and neither is scrolling. Clicks in an iframe cannot be seen.',
    [
      ['(bsClickOutside)', 'PointerEvent', '', ''],
      [
        'ignoreElements',
        '(Element | ElementRef | string)[]',
        '[]',
        'What counts as inside: elements, or selectors.',
      ],
    ],
  ),
  table(
    '[bsAutoFocus]',
    'Not for when a page opens, since screen readers would begin in the middle.',
    [
      ['bsAutoFocus', 'boolean', 'true', 'The focus moves each time it becomes true.'],
      ['focusDelay', 'number', '0', 'In milliseconds.'],
      ['focusSelect', 'boolean', 'false', 'Chooses the text in the field, too.'],
    ],
  ),
  table('[bsDebounceClick]', 'While something is saved, [bsButton] says more.', [
    [
      'debounceTime',
      'number',
      '300',
      'How long the pause has to be before the next click counts, in milliseconds.',
    ],
    [
      '(bsDebounceClick)',
      'MouseEvent',
      '',
      'The same as (click), which does not come either when it is too soon.',
    ],
  ]),
  table('[bsLongPress]', 'Offer the same in another way, too: nobody expects it.', [
    [
      '(bsLongPress)',
      'PointerEvent | KeyboardEvent',
      '',
      'Held with a finger, the mouse or the space bar.',
    ],
    ['pressTime', 'number', '500', 'In milliseconds.'],
    ['moveThreshold', 'number', '10', 'How far a finger may move, in pixels.'],
  ]),
  table(
    'input[bsTrim], textarea[bsTrim]',
    'Trims when people leave the field or press Enter, and tells the form.',
    [['bsTrim', '', '', 'Switches it on.']],
  ),
  table(
    'input[bsNumericOnly]',
    "Needs type='text'. Digits stay as they were typed: convertDigits(text, 'latn') of BsNumberFormatService changes them.",
    [
      ['allowDecimal', 'boolean', 'false', 'One separator, that of the language.'],
      ['allowNegative', 'boolean', 'false', 'A minus at the start.'],
    ],
  ),
  table('[bsIntersection]', 'As #it="bsIntersection", it has the signal isIntersecting().', [
    [
      '(bsIntersection)',
      'IntersectionObserverEntry',
      '',
      'When it comes into view, and when it leaves.',
    ],
    ['root', 'Element | null', 'null', 'What it has to be seen in. null is the window.'],
    ['rootMargin', 'string', "'0px'", "'200px' tells earlier."],
    ['threshold', 'number | number[]', '0', 'How much of it has to be seen, from 0 to 1.'],
    ['once', 'boolean', 'false', 'Whether it is over after the first time in view.'],
  ]),
  table('[bsResizeObserver]', '', [
    [
      '(bsResizeObserver)',
      '{ width, height, entry }',
      '',
      'Without padding and border. First at the start.',
    ],
    ['throttleTime', 'number', '0', 'At most once in this time, in milliseconds.'],
    ['debounceTime', 'number', '0', 'Only after this time without a change. Counts more.'],
  ]),
  table(
    '[bsScrollShadow]',
    'As #it="bsScrollShadow", it has the signal edges(). The shadow lies behind what has a background of its own. Give it a tabindex and a name.',
    [
      [
        '.ngxb-shadow-top, .ngxb-shadow-bottom, .ngxb-shadow-start, .ngxb-shadow-end',
        'class',
        '',
        'Where there is more.',
      ],
      [
        '--ngxb-scroll-shadow-color',
        'CSS variable',
        'rgb(0 0 0 / 0.4)',
        'transparent for a look of your own.',
      ],
    ],
  ),
  table(
    'img[bsLazyImg]',
    "As #it=\"bsLazyImg\", it has the signal status(): 'loading', 'loaded' or 'failed'. Give it a width and a height.",
    [
      ['bsLazyImg', 'string', 'required', 'The address.'],
      ['placeholder', 'string', '', 'The address of a small picture that stands there until then.'],
      ['fallback', 'string', '', 'The address of another picture if this one cannot be loaded.'],
      [
        'fadeTime',
        'number',
        '300',
        'In milliseconds. Nothing fades for people who asked for less motion.',
      ],
    ],
  ),
];
