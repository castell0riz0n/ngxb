# NGXB

[![npm](https://img.shields.io/npm/v/@whiteink/ngxb)](https://www.npmjs.com/package/@whiteink/ngxb) [![CI](https://github.com/castell0riz0n/ngxb/actions/workflows/ci.yml/badge.svg)](https://github.com/castell0riz0n/ngxb/actions/workflows/ci.yml) [![MIT licence](https://img.shields.io/npm/l/@whiteink/ngxb)](LICENSE)

Native Angular components for Bootstrap 6. They use Bootstrap's CSS and none of its JavaScript.

The components go from dialogs and menus to fields for numbers and money, and a datepicker for the Gregorian, Jalali, Hijri and Hebrew calendars. The [demo](https://castell0riz0n.github.io/ngxb/) shows them all. The list, and how to use them, is in the [library's README](projects/ngxb/README.md).

Two invented apps show what you can make of them. In the [harbour](https://castell0riz0n.github.io/ngxb/harbour) nothing looks like Bootstrap: turn on Inspect there and click anything, and you get its import, its markup and all that you can change. The [school](https://castell0riz0n.github.io/ngxb/school) uses every part. For tables, see the harbour's [cargo manifest](https://castell0riz0n.github.io/ngxb/harbour/manifest) and the [page of the data grid](https://castell0riz0n.github.io/ngxb/table): groups, totals, rows that are edited in place, views that are kept, and CSV.

```bash
npm install @whiteink/ngxb bootstrap@6.0.0-alpha.2
```

## What is here

| Folder | Contents |
| --- | --- |
| `projects/ngxb` | The library, `@whiteink/ngxb` |
| `projects/demo-app` | The demo, with examples, API tables and source |
| `skills` | How to use the library, for AI agents |
| `tools/mcp-server` | An MCP server that tells AI agents about the library |
| `docs/device-checklist.md` | What is still to be tried on phones, in Safari and with screen readers |

## Run the demo

The demo uses the built library, so build that first.

```bash
npm install
npm run build:lib
npm start -- demo-app
```

Then open `http://localhost:4200/`. After building the library again, restart the demo.

## Test

| Command | What it runs |
| --- | --- |
| `npm run test:unit` | What needs no browser, such as date arithmetic |
| `npm run test:browser` | The components in Chromium. Needs `npx playwright install chromium` once |
| `npm run test:browser -- --browsers firefox --browsers webkit` | The same in Firefox and WebKit. Needs `npx playwright install firefox webkit` once |
| `npm run test:demo` | The demo: its settings, that every page is complete, and how its frame scrolls. Needs the built library and Chromium |
| `npm run build:lib` | Builds the library and checks that it imports no Bootstrap JavaScript, Floating UI or Vanilla Calendar Pro |
| `npm run check:api` | Compares the public types with `docs/api.txt`. After a change on purpose, add `-- --update` and commit the file with it. Needs the built library |
| `npm run test:e2e` | The built demo in Chromium, on a wide screen in both directions and on a phone: what people do, and axe on whole pages. Needs the built demo |
| `npm run test:e2e:container` | The same in Playwright's container, with screenshots. Letters look different on every system, so they are only compared there. Needs Docker. `test:e2e:update` takes them again |
| `npm run test:schematics` | `ng add`, `ng generate` and what `ng update` is made of, on invented apps. Needs the built library |
| `npm run test:smoke` | Installs the packed library into a new app outside this folder with `ng add`, and builds that, with and without the optional peers. Takes 2 minutes. Needs the built library and the internet |
| `npm run check:server` | Draws every page of the demo on a server, and two with everything open, then lets the app take them over in Chromium, as wide as a computer and as a phone. Needs the built library and Chromium |
| `npm run check:ai` | That `ngxb-manifest.json` is up to date, that every name in the skills exists, that every example compiles, and that the MCP server answers. Needs the built library |

## For AI agents

[AGENTS.md](AGENTS.md) tells an agent how to work in this repository. The [skills](skills) tell it how to use the library in an app: copy their folders to where your agent looks for skills, such as `.claude/skills`.

The MCP server gives an agent the exact API and tested examples. It has four tools: `list_components`, `get_component_api`, `get_usage_example` and `search_docs`. It only reads files of this repository, and nothing leaves your computer. Build it once:

```bash
npm install
npm run build:mcp
```

For **Claude Code**, put this into `.mcp.json` in the folder of your app:

```json
{
  "mcpServers": {
    "ngxb": {
      "command": "node",
      "args": ["<path to this repository>/tools/mcp-server/dist/index.js"]
    }
  }
}
```

For **Claude Desktop**, add the same `ngxb` to `mcpServers` in `claude_desktop_config.json` (Settings, Developer, Edit Config), and start it again. In paths on Windows, write `/` or `\\`.

The server reads `ngxb-manifest.json`. After a change of the library, an example or an API table of the demo, build the library and write the file again:

```bash
npm run build:lib
npm run generate:ai-manifest
```

## Contributing

You are welcome to help, also without code: report what does not work, propose what is missing, or [try the components on a phone or with a screen reader](docs/device-checklist.md), which nobody has done yet.

- [CONTRIBUTING.md](CONTRIBUTING.md) says how to set up the project, what a change has to keep to and which checks it must pass.
- [Issues](https://github.com/castell0riz0n/ngxb/issues/new/choose) are for bugs and ideas, [discussions](https://github.com/castell0riz0n/ngxb/discussions) for questions.
- Please [report security problems privately](https://github.com/castell0riz0n/ngxb/security/advisories/new).
- Everybody keeps to the [code of conduct](CODE_OF_CONDUCT.md). [CHANGELOG.md](CHANGELOG.md) says what each version brought.

## Licence

[MIT](LICENSE)
