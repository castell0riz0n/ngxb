import type { Example } from '../../shared/component-page';
import { ActionExample } from './examples/action';
import { BasicExample } from './examples/basic';
import { BusyExample } from './examples/busy';
import { DisabledReasonExample } from './examples/disabled-reason';
import { GroupExample } from './examples/group';
import { SignExample } from './examples/sign';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'action',
    title: 'What a click does',
    text: 'Give it a function with a promise or an observable. The button is busy meanwhile, cannot be pressed twice, and then shows how it went.',
    component: ActionExample,
    source: SOURCES['action'],
  },
  {
    id: 'busy',
    title: 'While the app works',
    text: 'With busy, your own code decides. The sign can be a ring, a dot, three dots or bars, and stands on either side of its text.',
    component: BusyExample,
    source: SOURCES['busy'],
  },
  {
    id: 'disabled-reason',
    title: 'Why it cannot be used',
    text: 'A button with a reason can still have the focus, and says why to everyone.',
    component: DisabledReasonExample,
    source: SOURCES['disabled-reason'],
  },
  {
    id: 'sign',
    title: 'A sign of your own',
    text: 'A template gets the state: busy, success or error.',
    component: SignExample,
    source: SOURCES['sign'],
  },
  {
    id: 'basic',
    title: 'A button that stays pressed',
    text: 'A click presses it, and the next one lets go.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'group',
    title: 'In a group',
    text: 'Each one is on or off by itself. To choose one of several, use radio buttons.',
    component: GroupExample,
    source: SOURCES['group'],
  },
];
