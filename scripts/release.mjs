// Checks that the built package may be published as the tag says, and writes the notes and the
// channel for .github/workflows/release.yml. Without a tag it only tries this out.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** What people get with `npm install`: `latest`, or `beta` for 2.0.0-beta.1. */
export function planRelease({ version, changelog, tag }) {
  const [, channel] = /^\d+\.\d+\.\d+(?:-([a-z]+)[.\d]*)?$/.exec(version) ?? [];
  if (!channel && !/^[\d.]+$/.test(version)) throw new Error(`No version to publish: ${version}`);
  if (tag && tag !== `v${version}`) throw new Error(`The tag is ${tag}, the package ${version}.`);
  const sections = changelog.replaceAll('\r', '').split(/^## /m).slice(1);
  const section = sections.find((text) => text.split(/[,\n]/)[0].trim() === version);
  const notes = section?.slice(section.indexOf('\n')).trim();
  if (!notes) throw new Error(`CHANGELOG.md says nothing about ${version}.`);
  return { version, channel: channel ?? 'latest', notes };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GITHUB_REF_TYPE, GITHUB_REF_NAME, GITHUB_OUTPUT } = process.env;
  const { version, channel, notes } = planRelease({
    version: JSON.parse(readFileSync('dist/whiteink/ngxb/package.json', 'utf8')).version,
    changelog: readFileSync('CHANGELOG.md', 'utf8'),
    tag: GITHUB_REF_TYPE === 'tag' ? GITHUB_REF_NAME : undefined,
  });
  writeFileSync('release-notes.md', `${notes}\n`);
  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `channel=${channel}\n`);
  console.log(`${version} for "${channel}":\n\n${notes}`);
}
