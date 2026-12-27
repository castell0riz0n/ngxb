# Contributing

Thank you for helping. Everybody here keeps to the [code of conduct](CODE_OF_CONDUCT.md).

## Without code

- **Something does not work, or is missing:** [open an issue](https://github.com/castell0riz0n/ngxb/issues/new/choose).
- **A question:** ask in the [discussions](https://github.com/castell0riz0n/ngxb/discussions/categories/q-a).
- **A security problem:** [report it privately](https://github.com/castell0riz0n/ngxb/security/advisories/new), not in an issue.
- **You have an iPhone, an Android phone or a screen reader:** nothing has been tried on real devices yet. [The list](docs/device-checklist.md) says what to do and what should happen. Tell us in an issue what you saw, also when all was well.

## With code

Before you write something large, open an issue, so that we agree on it first.

1. Fork the repository and make a branch from `main`. You need Node 24.
2. Install, and get the browsers for the tests:

   ```bash
   npm ci
   npx playwright install
   ```

3. Start the demo, which uses the built library:

   ```bash
   npm run build:lib
   npm start -- demo-app
   ```

4. Write a test that fails, then the change that makes it pass. Tests that need a browser end in `.browser.spec.ts`, all others in `.spec.ts`.
5. Run the checks below, and open a pull request.

| Folder | Contents |
| --- | --- |
| `projects/ngxb/src/lib/<name>` | One part of the library, with its tests |
| `projects/demo-app/src/app/pages/<name>` | Its page in the demo: examples and API tables |
| `skills`, `ngxb-manifest.json` | What AI agents read. `npm run generate:ai-manifest` writes a part of it |

### What a change keeps to

- No JavaScript of Bootstrap, and no new dependency at runtime. `markdown` and `rich-editor` have their own as optional peers; nothing else gets one.
- Standalone, with signals and `OnPush`, and without Zone.js. It renders on a server.
- It works from left to right and from right to left: logical CSS properties, and tests in both directions.
- It works with the keyboard and passes axe. Texts for screen readers can be changed in the settings.
- A new part comes with a page in the demo, a use in the school of the demo and a row in the [library's README](projects/ngxb/README.md).

[AGENTS.md](AGENTS.md) says the same in short, for people who work with an AI agent. That is welcome, as long as you have read and understood what you send.

### When something gets another name

Only a new major version, or one for another version of Bootstrap, may do that. `ng update` then changes the apps of people:

1. Write a rule in `projects/ngxb/schematics/migrations/update-<version>.ts` with `renameCssVariables` and `renameImports` from `../utility/rename`. [The example of the tests](projects/ngxb/schematics/test/fixture/update-2.js) shows how.
2. List it in `projects/ngxb/schematics/migrations.json` with its `version`, a `description` that people see, and its `factory`.
3. Test it in `projects/ngxb/schematics/test`: an app before and after, and that a second run changes nothing.

For a new version of Bootstrap, from alpha to beta to the final one, also:

1. Read its changelog and its migration guide, and compare the CSS variables and classes of its `bootstrap.css` with those of the old one.
2. Set the version in `package.json`, in `peerDependencies` of `projects/ngxb/package.json`, and in the READMEs and skills that name it.
3. Give the CSS variables of Bootstrap that have a new name to `renameCssVariables`. The names of classes have to be changed by hand: say which in the changelog.
4. Run all checks. The screenshots show what looks different.

### Checks

GitHub runs all of these for a pull request. Here you need only those that fit your change:

```bash
npm run check:format
npm run test:unit
npm run test:browser -- --browsers chromium
npm run build:lib
npm run test:demo
npm run check:api
npm run check:ai
npm run test:schematics
npm run test:smoke
npm run build:demo
npm run test:e2e
```

- `check:api` fails when a public type changed. If that was the point, run `npm run check:api -- --update` and commit the file.
- `check:ai` fails when `ngxb-manifest.json` is out of date. Run `npm run generate:ai-manifest` and commit what it writes.
- GitHub also compares screenshots, in `e2e/screens`. If something should look different, run `npm run test:e2e:update`, look at the new pictures and commit them. It needs Docker. Without it, say so in the pull request, and we do it.

### A new version

For maintainers. [release.yml](.github/workflows/release.yml) publishes what a tag names:

1. Set `version` in `projects/ngxb/package.json`, and give "Unreleased" in `CHANGELOG.md` that number and the date.
2. Run `npm run build:lib` and `npm run generate:ai-manifest`, and merge that into `main`.
3. Try it: start the workflow Release by hand. It runs all checks, packs the library and shows the notes, and publishes nothing.
4. Push the tag, such as `v1.2.0`. When all checks pass, it goes to npm with a proof of where it was built, and to the releases of GitHub with its part of the changelog.

A version such as `2.0.0-beta.1` goes to the channel `beta`, so `npm install` does not give it to anyone who has not asked for it.

There is no token to keep. npm trusts the workflow instead, which has to be set up once: on npmjs.com, in the settings of the package, under Trusted publishing, choose GitHub Actions with `castell0riz0n`, `ngxb` and `release.yml`, and allow `npm publish`. Do it shortly before a release: npm forgets it if nothing is published within two days. Or in a terminal, after `npm login`. Older versions of npm cannot say what is allowed, and get an error 400:

```sh
npx npm@12 trust github "@whiteink/ngxb" --file release.yml --repo castell0riz0n/ngxb --allow-publish
```

If only the job `npm` has failed, set this up and choose "Re-run failed jobs". The tag can stay. The page on npmjs.com may take some minutes to show the new version and its README.

## Licence

What you contribute is under the [MIT licence](LICENSE) of this project.
