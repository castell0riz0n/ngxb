import { version, peerDependencies } from '../../../../ngxb/package.json';

const REPO = 'https://github.com/castell0riz0n/ngxb';

export const LINKS = {
  npm: 'https://www.npmjs.com/package/@whiteink/ngxb',
  github: REPO,
  issues: `${REPO}/issues/new/choose`,
  discussions: `${REPO}/discussions`,
  contributing: `${REPO}/blob/main/CONTRIBUTING.md`,
  changelog: `${REPO}/blob/main/CHANGELOG.md`,
  licence: `${REPO}/blob/main/LICENSE`,
  skills: `${REPO}#for-ai-agents`,
  source: `${REPO}/tree/main/projects/ngxb/src/lib`,
};

export const VERSION = version;
export const BOOTSTRAP = peerDependencies.bootstrap;
/** Such as 22.3. */
export const ANGULAR = peerDependencies['@angular/core'].match(/\d+\.\d+/)![0];
