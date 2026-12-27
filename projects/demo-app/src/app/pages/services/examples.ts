import type { Example } from '../../shared/component-page';
import { BreakpointExample } from './examples/breakpoint';
import { BroadcastExample } from './examples/broadcast';
import { ClipboardExample } from './examples/clipboard';
import { DownloadExample } from './examples/download';
import { EventBusExample } from './examples/event-bus';
import { FullscreenExample } from './examples/fullscreen';
import { HotkeysExample } from './examples/hotkeys';
import { IdleExample } from './examples/idle';
import { LoggerExample } from './examples/logger';
import { NetworkExample } from './examples/network';
import { NumberFormatExample } from './examples/number-format';
import { PageVisibilityExample } from './examples/page-visibility';
import { PrintExample } from './examples/print';
import { ScrollExample } from './examples/scroll';
import { StorageExample } from './examples/storage';
import { ThemeExample } from './examples/theme';
import { TitleMetaExample } from './examples/title-meta';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'storage',
    title: 'Keep something in the browser',
    text: 'Values are kept as JSON under a prefix, for as long as you say. As a signal, a value follows every change, also one in another tab. Open this page twice to see it.',
    component: StorageExample,
    source: SOURCES['storage'],
  },
  {
    id: 'theme',
    title: 'Light, dark, or as the system',
    text: 'It writes data-bs-theme on the page, remembers the choice, and tells the other tabs. This demo uses it for the menu in the header, so both change together.',
    component: ThemeExample,
    source: SOURCES['theme'],
  },
  {
    id: 'clipboard',
    title: 'Copy and paste',
    text: 'Neither method fails. They say in ok whether the browser allowed it, and isCopied is true for a moment.',
    component: ClipboardExample,
    source: SOURCES['clipboard'],
  },
  {
    id: 'breakpoint',
    title: 'How large the window is',
    text: 'Signals for the breakpoints of Bootstrap and for any media query. Make the window smaller to see them change. On a server, everything is as on a phone.',
    component: BreakpointExample,
    source: SOURCES['breakpoint'],
  },
  {
    id: 'network',
    title: 'Online or not',
    text: 'Switch off your connection to see it. How fast it is, only Chrome and Edge say, and elsewhere these are null.',
    component: NetworkExample,
    source: SOURCES['network'],
  },
  {
    id: 'fullscreen',
    title: 'Fill the screen',
    text: 'With an element, only that. The browser allows it in answer to a click or a key.',
    component: FullscreenExample,
    source: SOURCES['fullscreen'],
  },
  {
    id: 'title-meta',
    title: 'The title and what others see of the page',
    text: 'Writes the title, the description, what is shown when someone shares the address, and the address that counts. What you leave out stays, and null takes it away.',
    component: TitleMetaExample,
    source: SOURCES['title-meta'],
  },
  {
    id: 'hotkeys',
    title: 'Shortcuts, also of several keys',
    text: 'Control+K, one key, or one after the other. They wait while someone writes in a field, end with the component, and can be listed. Press them now.',
    component: HotkeysExample,
    source: SOURCES['hotkeys'],
  },
  {
    id: 'scroll',
    title: 'Scroll, or keep the page still',
    text: 'To the top or to an element, below a header that stays, and at once for people who asked for less motion. A lock counts: two locks need two unlocks. You see it on a phone or in the phone preview, since in a wide window only a part of this demo scrolls.',
    component: ScrollExample,
    source: SOURCES['scroll'],
  },
  {
    id: 'idle',
    title: 'Nobody is there',
    text: 'Mouse, keys, touch and scrolling count, and with syncTabs also those in the other tabs. It also sees that the time was over while the device slept.',
    component: IdleExample,
    source: SOURCES['idle'],
  },
  {
    id: 'page-visibility',
    title: 'Whether people see the page',
    text: 'Go to another tab and come back. Use it to stop what costs power while nobody looks.',
    component: PageVisibilityExample,
    source: SOURCES['page-visibility'],
  },
  {
    id: 'download',
    title: 'Save a file',
    text: 'Texts, JSON, blobs and tables. Excel reads the CSV also in Persian, Arabic and Hebrew, and a text that it would run as a formula stays a text.',
    component: DownloadExample,
    source: SOURCES['download'],
  },
  {
    id: 'print',
    title: 'Print a part of the page',
    text: 'Only the invoice comes on the paper, with the styles of the page and in light colours. What people typed is there, too.',
    component: PrintExample,
    source: SOURCES['print'],
  },
  {
    id: 'number-format',
    title: 'Numbers in every language',
    text: 'With the locale of the app or one that you name, and with the digits that you want.',
    component: NumberFormatExample,
    source: SOURCES['number-format'],
  },
  {
    id: 'logger',
    title: 'Logs with a level and a place to go',
    text: 'Every part of the app can have its own name. A sink takes what is logged, to show it or to send it to a server. While you develop, everything is logged, and in production only warnings and errors.',
    component: LoggerExample,
    source: SOURCES['logger'],
  },
  {
    id: 'broadcast',
    title: 'Talk to the other tabs',
    text: 'Open this page in a second tab and send something. Your own tab does not hear itself.',
    component: BroadcastExample,
    source: SOURCES['broadcast'],
  },
  {
    id: 'event-bus',
    title: 'Events between parts that do not know each other',
    text: 'Name your events once with what they carry, and TypeScript checks both ends. Who listens in a component stops with it.',
    component: EventBusExample,
    source: SOURCES['event-bus'],
  },
];
