import type { DemoPage } from './shared/component-page';

export interface PageLink {
  /** Its address. */
  id: string;
  title: string;
  load: () => Promise<DemoPage>;
}

/** Every page, as the sidebar groups them. */
export const GROUPS: { title: string; pages: PageLink[] }[] = [
  {
    title: 'Dates',
    pages: [
      {
        id: 'datepicker',
        title: 'Datepicker',
        load: () => import('./pages/datepicker/page').then((module) => module.PAGE),
      },
      {
        id: 'scheduler',
        title: 'Scheduler',
        load: () => import('./pages/scheduler/page').then((module) => module.PAGE),
      },
      {
        id: 'timeline',
        title: 'Timeline',
        load: () => import('./pages/timeline/page').then((module) => module.PAGE),
      },
      {
        id: 'countdown',
        title: 'Countdown',
        load: () => import('./pages/countdown/page').then((module) => module.PAGE),
      },
    ],
  },
  {
    title: 'Keyboard patterns',
    pages: [
      {
        id: 'toolbar',
        title: 'Toolbar',
        load: () => import('./pages/toolbar/page').then((module) => module.PAGE),
      },
      {
        id: 'menubar',
        title: 'Menubar',
        load: () => import('./pages/menubar/page').then((module) => module.PAGE),
      },
      {
        id: 'menu',
        title: 'Menu',
        load: () => import('./pages/menu/page').then((module) => module.PAGE),
      },
      {
        id: 'command',
        title: 'Command palette',
        load: () => import('./pages/command/page').then((module) => module.PAGE),
      },
      {
        id: 'context-menu',
        title: 'Context menu',
        load: () => import('./pages/context-menu/page').then((module) => module.PAGE),
      },
      {
        id: 'sortable',
        title: 'Sortable list',
        load: () => import('./pages/sortable/page').then((module) => module.PAGE),
      },
      {
        id: 'tree',
        title: 'Tree',
        load: () => import('./pages/tree/page').then((module) => module.PAGE),
      },
      {
        id: 'grid',
        title: 'Grid',
        load: () => import('./pages/grid/page').then((module) => module.PAGE),
      },
      {
        id: 'table',
        title: 'Data grid',
        load: () => import('./pages/table/page').then((module) => module.PAGE),
      },
      {
        id: 'filter-builder',
        title: 'Filter builder',
        load: () => import('./pages/filter-builder/page').then((module) => module.PAGE),
      },
      {
        id: 'listbox',
        title: 'Listbox',
        load: () => import('./pages/listbox/page').then((module) => module.PAGE),
      },
      {
        id: 'select',
        title: 'Select',
        load: () => import('./pages/select/page').then((module) => module.PAGE),
      },
      {
        id: 'multiselect',
        title: 'Multiselect',
        load: () => import('./pages/multiselect/page').then((module) => module.PAGE),
      },
      {
        id: 'combobox',
        title: 'Combobox',
        load: () => import('./pages/combobox/page').then((module) => module.PAGE),
      },
      {
        id: 'autocomplete',
        title: 'Autocomplete',
        load: () => import('./pages/autocomplete/page').then((module) => module.PAGE),
      },
      {
        id: 'tags-input',
        title: 'Tags input',
        load: () => import('./pages/tags-input/page').then((module) => module.PAGE),
      },
    ],
  },
  {
    title: 'Forms',
    pages: [
      {
        id: 'form',
        title: 'Form and errors',
        load: () => import('./pages/form/page').then((module) => module.PAGE),
      },
      {
        id: 'playground',
        title: 'Forms playground',
        load: () => import('./pages/playground/page').then((module) => module.PAGE),
      },
      {
        id: 'number-input',
        title: 'Number input',
        load: () => import('./pages/number-input/page').then((module) => module.PAGE),
      },
      {
        id: 'money-input',
        title: 'Money input',
        load: () => import('./pages/money-input/page').then((module) => module.PAGE),
      },
      {
        id: 'time-input',
        title: 'Time input',
        load: () => import('./pages/time-input/page').then((module) => module.PAGE),
      },
      {
        id: 'mask',
        title: 'Mask',
        load: () => import('./pages/mask/page').then((module) => module.PAGE),
      },
      {
        id: 'search-input',
        title: 'Search input',
        load: () => import('./pages/search-input/page').then((module) => module.PAGE),
      },
      {
        id: 'password-input',
        title: 'Password input',
        load: () => import('./pages/password-input/page').then((module) => module.PAGE),
      },
      {
        id: 'strength',
        title: 'Password strength',
        load: () => import('./pages/strength/page').then((module) => module.PAGE),
      },
      {
        id: 'otp-input',
        title: 'OTP input',
        load: () => import('./pages/otp-input/page').then((module) => module.PAGE),
      },
      {
        id: 'range',
        title: 'Range',
        load: () => import('./pages/range/page').then((module) => module.PAGE),
      },
      {
        id: 'file-upload',
        title: 'File upload',
        load: () => import('./pages/file-upload/page').then((module) => module.PAGE),
      },
      {
        id: 'rich-editor',
        title: 'Rich editor',
        load: () => import('./pages/rich-editor/page').then((module) => module.PAGE),
      },
      {
        id: 'rating',
        title: 'Rating',
        load: () => import('./pages/rating/page').then((module) => module.PAGE),
      },
      {
        id: 'stepper',
        title: 'Stepper',
        load: () => import('./pages/stepper/page').then((module) => module.PAGE),
      },
    ],
  },
  {
    title: 'Overlays',
    pages: [
      {
        id: 'dialog',
        title: 'Dialog',
        load: () => import('./pages/dialog/page').then((module) => module.PAGE),
      },
      {
        id: 'drawer',
        title: 'Drawer',
        load: () => import('./pages/drawer/page').then((module) => module.PAGE),
      },
      {
        id: 'bottom-sheet',
        title: 'Bottom sheet',
        load: () => import('./pages/bottom-sheet/page').then((module) => module.PAGE),
      },
      {
        id: 'popover',
        title: 'Popover',
        load: () => import('./pages/popover/page').then((module) => module.PAGE),
      },
      {
        id: 'tooltip',
        title: 'Tooltip',
        load: () => import('./pages/tooltip/page').then((module) => module.PAGE),
      },
      {
        id: 'tour',
        title: 'Tour',
        load: () => import('./pages/tour/page').then((module) => module.PAGE),
      },
      {
        id: 'fab',
        title: 'Floating action button',
        load: () => import('./pages/fab/page').then((module) => module.PAGE),
      },
      {
        id: 'toast',
        title: 'Toast',
        load: () => import('./pages/toast/page').then((module) => module.PAGE),
      },
    ],
  },
  {
    title: 'Feedback',
    pages: [
      {
        id: 'customization',
        title: 'Customization',
        load: () => import('./pages/customization/page').then((module) => module.PAGE),
      },
      {
        id: 'utilities',
        title: 'Utilities',
        load: () => import('./pages/utilities/page').then((module) => module.PAGE),
      },
      {
        id: 'markdown',
        title: 'Markdown',
        load: () => import('./pages/markdown/page').then((module) => module.PAGE),
      },
      {
        id: 'progress',
        title: 'Progress',
        load: () => import('./pages/progress/page').then((module) => module.PAGE),
      },
      {
        id: 'spinner',
        title: 'Spinner',
        load: () => import('./pages/spinner/page').then((module) => module.PAGE),
      },
      {
        id: 'skeleton',
        title: 'Skeleton',
        load: () => import('./pages/skeleton/page').then((module) => module.PAGE),
      },
      {
        id: 'sparkline',
        title: 'Sparkline',
        load: () => import('./pages/sparkline/page').then((module) => module.PAGE),
      },
      {
        id: 'empty-state',
        title: 'Empty state',
        load: () => import('./pages/empty-state/page').then((module) => module.PAGE),
      },
      {
        id: 'copy-button',
        title: 'Copy button',
        load: () => import('./pages/copy-button/page').then((module) => module.PAGE),
      },
    ],
  },
  {
    title: 'Contents',
    pages: [
      {
        id: 'dashboard',
        title: 'Dashboard',
        load: () => import('./pages/dashboard/page').then((module) => module.PAGE),
      },
      {
        id: 'tab',
        title: 'Tab',
        load: () => import('./pages/tab/page').then((module) => module.PAGE),
      },
      {
        id: 'accordion',
        title: 'Accordion',
        load: () => import('./pages/accordion/page').then((module) => module.PAGE),
      },
      {
        id: 'collapse',
        title: 'Collapse',
        load: () => import('./pages/collapse/page').then((module) => module.PAGE),
      },
      {
        id: 'carousel',
        title: 'Carousel',
        load: () => import('./pages/carousel/page').then((module) => module.PAGE),
      },
      {
        id: 'scrollspy',
        title: 'Scrollspy',
        load: () => import('./pages/scrollspy/page').then((module) => module.PAGE),
      },
      {
        id: 'splitter',
        title: 'Splitter',
        load: () => import('./pages/splitter/page').then((module) => module.PAGE),
      },
      {
        id: 'pagination',
        title: 'Pagination',
        load: () => import('./pages/pagination/page').then((module) => module.PAGE),
      },
      {
        id: 'nav-overflow',
        title: 'Nav overflow',
        load: () => import('./pages/nav-overflow/page').then((module) => module.PAGE),
      },
      {
        id: 'alert',
        title: 'Alert',
        load: () => import('./pages/alert/page').then((module) => module.PAGE),
      },
      {
        id: 'button',
        title: 'Button',
        load: () => import('./pages/button/page').then((module) => module.PAGE),
      },
      {
        id: 'avatar',
        title: 'Avatar',
        load: () => import('./pages/avatar/page').then((module) => module.PAGE),
      },
      {
        id: 'css-only',
        title: 'CSS only',
        load: () => import('./pages/css-only/page').then((module) => module.PAGE),
      },
    ],
  },
];

/** What is no component. It has a place of its own in the header, and a list of its own. */
export const TOOLKIT: (PageLink & { description: string })[] = [
  {
    id: 'services',
    title: 'Services',
    load: () => import('./pages/services/page').then((module) => module.PAGE),
    description:
      'Storage with an expiry, light and dark, clipboard, network, keyboard shortcuts, downloads, printing and more, as signals and methods.',
  },
  {
    id: 'services/datetime',
    title: 'Date and time',
    load: () => import('./pages/datetime/page').then((module) => module.PAGE),
    description:
      'Time zones, week numbers, weekdays, quarters, leap years and the time between two dates, in four calendars.',
  },
  {
    id: 'services/pipes',
    title: 'Pipes',
    load: () => import('./pages/pipes/page').then((module) => module.PAGE),
    description: 'Dates, durations, numbers, money, sizes, texts and lists, written in a template.',
  },
  {
    id: 'services/directives',
    title: 'Directives',
    load: () => import('./pages/directives/page').then((module) => module.PAGE),
    description:
      'Click outside, long press, autofocus, digits only, what is in view, and other small things.',
  },
  {
    id: 'services/permissions',
    title: 'Permissions',
    load: () => import('./pages/permissions/page').then((module) => module.PAGE),
    description: 'Parts of a page and routes only for those who may use them.',
  },
  {
    id: 'services/persian',
    title: 'Persian',
    load: () => import('./pages/persian/page').then((module) => module.PAGE),
    description:
      'Letters, digits and search, numbers in words, and checks of national IDs, cards, Sheba and telephone numbers.',
  },
  {
    id: 'services/persian-data',
    title: 'Data of Iran',
    load: () => import('./pages/persian-data/page').then((module) => module.PAGE),
    description: 'The provinces of Iran and their codes, and the holidays that have a fixed day.',
  },
];

/** Pages about something else than one entry point of the library. */
export const WITHOUT_ENTRY = ['playground', 'customization', 'utilities', 'css-only'];

export const PAGES: PageLink[] = [...GROUPS.flatMap(({ pages }) => pages), ...TOOLKIT];

/** The entry point that a page is about. */
export const entryOf = ({ id }: PageLink): string =>
  WITHOUT_ENTRY.includes(id) ? '' : id.replace('services/', '');
