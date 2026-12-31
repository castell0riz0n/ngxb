# NGXB

`@whiteink/ngxb`: native Angular 22 components for Bootstrap 6 (alpha 2). Bootstrap's CSS, none of its JavaScript.

## Where things are

| Path | Contents |
| --- | --- |
| `projects/ngxb/src/lib/<name>` | One entry point each: `@whiteink/ngxb/<name>`, with its tests |
| `projects/ngxb/src/lib/core` | What the entry points share. Its names begin with `ɵ` and are not public |
| `projects/demo-app/src/app/pages/<name>` | The page of the demo: examples, API tables |
| `projects/demo-app/src/app/harbour` | The harbour demo. `data-part` marks each entry point that a page uses, for its Inspect mode |
| `skills` | How to use the library, for AI agents |
| `tools/mcp-server` | The same as an MCP server |

## Skills

Read the one that fits before you use the library in an app or an example.

- [ngxb-overview](skills/ngxb-overview/SKILL.md): the rules, setup, Bootstrap 6 classes, right to left
- [ngxb-components](skills/ngxb-components/SKILL.md): every entry point with selectors, inputs and outputs. Generated
- [ngxb-dashboard](skills/ngxb-dashboard/SKILL.md): widgets that people arrange, and how the layout is saved
- [ngxb-datepicker](skills/ngxb-datepicker/SKILL.md): the four calendars, and what is stored
- [ngxb-forms](skills/ngxb-forms/SKILL.md): which field for what, forms, errors and their summary
- [ngxb-grid](skills/ngxb-grid/SKILL.md): the data grid, also with a server
- [ngxb-markdown](skills/ngxb-markdown/SKILL.md): Markdown that is drawn, safely and in both directions
- [ngxb-rich-editor](skills/ngxb-rich-editor/SKILL.md): an editor for HTML in two directions, and how that HTML is stored and shown
- [ngxb-file-upload](skills/ngxb-file-upload/SKILL.md): files from people, and how they are sent
- [ngxb-scheduler](skills/ngxb-scheduler/SKILL.md): the scheduler, the timeline, context menus and themes
- [ngxb-feedback](skills/ngxb-feedback/SKILL.md): spinners, progress, skeletons, empty states, confirm, copy, rating, tours
- [ngxb-services](skills/ngxb-services/SKILL.md): services for storage, theme, shortcuts, downloads and more, and dates between zones and calendars
- [ngxb-persian](skills/ngxb-persian/SKILL.md): an app in Persian in one line, Persian texts, and checks of numbers of Iran
- [ngxb-pipes-directives](skills/ngxb-pipes-directives/SKILL.md): pipes, and small directives such as click outside and long press

## Rules

- No Bootstrap JavaScript, Floating UI or other runtime dependency. Some entry points need optional peers, and nothing else may: `aria`, `grid`, `listbox`, `menubar`, `table`, `toolbar` and `tree` need Angular Aria and the CDK, `markdown` needs `marked`, and `rich-editor` needs ProseMirror. `npm run build:lib` checks this.
- Standalone, signals (`input()`, `model()`, `output()`), `OnPush`, no Zone.js. It must render on a server.
- Left to right and right to left are equal: logical CSS properties, `start` and `end`, and tests in both directions.
- Everything works with the keyboard and passes axe. Texts for screen readers can be changed in the settings.
- Bootstrap's CSS is in cascade layers, and styles of components are not, so they win without `!important`.
- Write the test first. Browser tests are `*.browser.spec.ts`; `*.spec.ts` run without a browser.
- A new entry point needs, in the same commit: a page in the demo, a use in its school (`projects/demo-app/src/app/school`), and a row in `projects/ngxb/README.md`.

## Commands

| Command | When |
| --- | --- |
| `npm run test:unit` | Always |
| `npm run test:browser` | Always. One file: `-- --include "**/toast/*.browser.spec.ts"`. Never two at once |
| `npm run build:lib` | Before all of the following. The demo uses the built library |
| `npm run test:demo` | After a change of the demo or a public name |
| `npm run test:e2e` | After a change of what people see. Needs `npm run build:demo`. Screenshots: `test:e2e:container`, and on purpose `test:e2e:update`. Both need Docker |
| `npm run check:api` | After a change of a public type. On purpose: `-- --update` |
| `npm run generate:ai-manifest` | After a change of a public type, an example or an API table. Commit what it writes |
| `npm run check:ai` | The manifest is up to date, the skills are true, and the MCP server answers |
| `npm run test:schematics` | After a change in `projects/ngxb/schematics`: `ng add`, `ng generate`, `ng update` |
| `npm run test:smoke`, `npm run check:server` | Before a release, or after a change of imports, of the schematics or of what runs on a server |

Format code with Prettier. Leave Markdown as it is.
