// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import breakpointSource from './examples/breakpoint.ts' with { loader: 'text' };
import broadcastSource from './examples/broadcast.ts' with { loader: 'text' };
import clipboardSource from './examples/clipboard.ts' with { loader: 'text' };
import downloadSource from './examples/download.ts' with { loader: 'text' };
import eventBusSource from './examples/event-bus.ts' with { loader: 'text' };
import fullscreenSource from './examples/fullscreen.ts' with { loader: 'text' };
import hotkeysSource from './examples/hotkeys.ts' with { loader: 'text' };
import idleSource from './examples/idle.ts' with { loader: 'text' };
import loggerSource from './examples/logger.ts' with { loader: 'text' };
import networkSource from './examples/network.ts' with { loader: 'text' };
import numberFormatSource from './examples/number-format.ts' with { loader: 'text' };
import pageVisibilitySource from './examples/page-visibility.ts' with { loader: 'text' };
import printSource from './examples/print.ts' with { loader: 'text' };
import scrollSource from './examples/scroll.ts' with { loader: 'text' };
import storageSource from './examples/storage.ts' with { loader: 'text' };
import themeSource from './examples/theme.ts' with { loader: 'text' };
import titleMetaSource from './examples/title-meta.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  storage: storageSource,
  theme: themeSource,
  clipboard: clipboardSource,
  breakpoint: breakpointSource,
  network: networkSource,
  fullscreen: fullscreenSource,
  'title-meta': titleMetaSource,
  hotkeys: hotkeysSource,
  scroll: scrollSource,
  idle: idleSource,
  'page-visibility': pageVisibilitySource,
  download: downloadSource,
  print: printSource,
  'number-format': numberFormatSource,
  logger: loggerSource,
  broadcast: broadcastSource,
  'event-bus': eventBusSource,
};
