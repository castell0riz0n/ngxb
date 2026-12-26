import type { BsFileUploadLabels } from './types';

export const LABELS: BsFileUploadLabels = {
  dropzone: 'Drop files here or',
  browse: 'browse',
  remove: (name) => `Remove ${name}`,
  tooLarge: (name, max) => `${name} is larger than ${max}.`,
  wrongType: (name) => `${name} is not of an accepted type.`,
  tooMany: (max) => (max === 1 ? 'Only one file fits.' : `Only ${max} files fit.`),
  added: (count) => (count === 1 ? 'One file added.' : `${count} files added.`),
};
