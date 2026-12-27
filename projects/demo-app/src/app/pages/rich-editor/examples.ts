import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { CustomExample } from './examples/custom';
import { PresetsExample } from './examples/presets';
import { UploadExample } from './examples/upload';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Two directions in one text',
    text: 'Each paragraph, list and quote has its own direction, or finds it by its first letter. A few words can have one, too, so that a number or a bracket stays where it belongs. The last buttons show the text as it will be, and its HTML.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'presets',
    title: 'Three toolbars',
    text: 'Or name the buttons yourself, in groups. The keys work with every toolbar.',
    component: PresetsExample,
    source: SOURCES['presets'],
  },
  {
    id: 'custom',
    title: 'Your own button, and a font for each script',
    text: 'New paragraphs run from right to left here. The text below is what the app has stored, drawn without the editor.',
    component: CustomExample,
    source: SOURCES['custom'],
  },
  {
    id: 'upload',
    title: 'Pictures and files',
    text: 'Drop files or paste a picture. A picture stands behind the paragraph, and another file becomes a link. The form cannot be sent before all have arrived. Here, every second one fails, so that you can try it again.',
    component: UploadExample,
    source: SOURCES['upload'],
  },
];
