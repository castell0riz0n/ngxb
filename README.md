# NGXB

Native Angular components for Bootstrap 6. They use Bootstrap's CSS and none of its JavaScript.

There are 19 components, from dialogs and menus to a datepicker for the Gregorian, Jalali, Hijri and Hebrew calendars. The list, and how to use them, is in the [library's README](projects/ngxb/README.md).

## What is here

| Folder | Contents |
| --- | --- |
| `projects/ngxb` | The library, `@whiteink/ngxb` |
| `projects/demo-app` | The demo, with examples, API tables and source |
| `docs/superpowers` | The design and the build plan |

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
| `npx ng test demo-app --watch=false` | The demo: its settings, and that every page is complete. Needs the built library |
| `npm run build:lib` | Builds the library and checks that it imports no Bootstrap JavaScript, Floating UI or Vanilla Calendar Pro |
