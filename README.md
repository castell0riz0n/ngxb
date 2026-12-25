# NGXB

Native Angular components for Bootstrap 6. They use Bootstrap's CSS and none of its JavaScript.

The components go from dialogs and menus to fields for numbers and money, and a datepicker for the Gregorian, Jalali, Hijri and Hebrew calendars. The list, and how to use them, is in the [library's README](projects/ngxb/README.md).

## What is here

| Folder | Contents |
| --- | --- |
| `projects/ngxb` | The library, `@whiteink/ngxb` |
| `projects/demo-app` | The demo, with examples, API tables and source |
| `docs/superpowers` | The design and the build plan |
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
| `npm run check:package` | Installs the packed library into a new app outside this folder and builds that, with and without Angular Aria. Needs the built library and the internet |
| `npm run check:server` | Draws every page of the demo on a server, and two with everything open, then lets the app take them over in Chromium, as wide as a computer and as a phone. Needs the built library and Chromium |
