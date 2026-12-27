import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { planRelease } from './release.mjs';

const changelog = `# Changelog

## Unreleased

- Later

## 2.0.0, 2027-02-01

- Stable

## 2.0.0-beta.1, 2027-01-01

- Beta
`;

test('takes the channel and the notes of its own version', () => {
  assert.deepEqual(planRelease({ version: '2.0.0', changelog, tag: 'v2.0.0' }), {
    version: '2.0.0',
    channel: 'latest',
    notes: '- Stable',
  });
  const beta = planRelease({ version: '2.0.0-beta.1', changelog });
  assert.deepEqual([beta.channel, beta.notes], ['beta', '- Beta']);
});

test('stops at another tag, a version without notes, and what is no version', () => {
  assert.throws(() => planRelease({ version: '2.0.0', changelog, tag: 'v2.0.1' }), /The tag is/);
  assert.throws(() => planRelease({ version: '2.0.1', changelog }), /says nothing/);
  assert.throws(() => planRelease({ version: '2.0.0-1', changelog }), /No version/);
});

test('the container of ci.yml is that of the installed Playwright', () => {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const { version } = lock.packages['node_modules/@playwright/test'];
  const image = /playwright:v([\d.]+)-/.exec(readFileSync('.github/workflows/ci.yml', 'utf8'));
  assert.equal(image?.[1], version, 'Change it, and run npm run test:e2e:update.');
});
