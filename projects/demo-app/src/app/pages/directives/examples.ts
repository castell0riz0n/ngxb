import type { Example } from '../../shared/component-page';
import { AutoFocusExample } from './examples/auto-focus';
import { ClickOutsideExample } from './examples/click-outside';
import { ClicksExample } from './examples/clicks';
import { FieldsExample } from './examples/fields';
import { LazyImgExample } from './examples/lazy-img';
import { ObserversExample } from './examples/observers';
import { ScrollShadowExample } from './examples/scroll-shadow';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'click-outside',
    title: 'Close it with a click elsewhere',
    text: 'Name the button that opens it in ignoreElements, or the same click would close it and open it again. Menus, popovers and dialogs of this library need none of this.',
    component: ClickOutsideExample,
    source: SOURCES['click-outside'],
  },
  {
    id: 'auto-focus',
    title: 'Go right to the field',
    text: 'When it appears, or when a condition becomes true. With focusSelect, its text is chosen.',
    component: AutoFocusExample,
    source: SOURCES['auto-focus'],
  },
  {
    id: 'clicks',
    title: 'Clicks that are too fast, or long',
    text: 'bsDebounceClick lets the first click through and none of the next, also not to a form. bsLongPress takes a finger, the mouse or the space bar, and the click after it does not come.',
    component: ClicksExample,
    source: SOURCES['clicks'],
  },
  {
    id: 'fields',
    title: 'What people type',
    text: 'Both work with all kinds of forms. For amounts, there are bsNumberInput and bsMoneyInput, which give numbers.',
    component: FieldsExample,
    source: SOURCES['fields'],
  },
  {
    id: 'observers',
    title: 'Load more, and know the size',
    text: 'bsIntersection tells when the last line comes into view. bsResizeObserver tells the size, here at most ten times in a second.',
    component: ObserversExample,
    source: SOURCES['observers'],
  },
  {
    id: 'scroll-shadow',
    title: 'There is more',
    text: 'A shadow on each side where it scrolls on, from left to right and from right to left. It lies behind what has a background of its own, so the table here has none. The classes on the element are for a look of your own.',
    component: ScrollShadowExample,
    source: SOURCES['scroll-shadow'],
  },
  {
    id: 'lazy-img',
    title: 'Pictures',
    text: 'Loaded when people come near them. Until then, a small one stands there, and another one if it cannot be loaded.',
    component: LazyImgExample,
    source: SOURCES['lazy-img'],
  },
];
