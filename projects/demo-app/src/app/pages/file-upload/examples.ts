import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { FolderExample } from './examples/folder';
import { FormExample } from './examples/form';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'With limits',
    text: 'At most three pictures or PDFs of up to 2 MB. What does not fit is named, and the rest gets in.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'folder',
    title: 'A whole folder',
    text: 'Everything in it is listed with its place, also from the folders inside.',
    component: FolderExample,
    source: SOURCES['folder'],
  },
  {
    id: 'form',
    title: 'In a form',
    text: 'Without an address to send them to, the form holds the files and sends them itself.',
    component: FormExample,
    source: SOURCES['form'],
  },
];
