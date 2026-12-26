import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { FolderExample } from './examples/folder';
import { FormExample } from './examples/form';
import { SendingExample } from './examples/sending';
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
    id: 'sending',
    title: 'Send, cancel, try again',
    text: 'A function of yours sends each file and tells how far it is. Two go at once, the others wait.',
    component: SendingExample,
    source: SOURCES['sending'],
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
