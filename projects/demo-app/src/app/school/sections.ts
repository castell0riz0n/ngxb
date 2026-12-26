import type { Type } from '@angular/core';

export interface Section {
  id: string;
  title: string;
  description: string;
  load: () => Promise<Type<unknown>>;
}

/** The pages of the school. Also read by scripts/pages.mjs and scripts/check-server.mjs. */
export const SECTIONS: Section[] = [
  {
    id: 'school',
    title: 'Overview',
    description: 'Who is at school today, and who still has to be called.',
    load: () => import('./overview/overview').then((module) => module.Overview),
  },
  {
    id: 'school/students',
    title: 'Students',
    description: 'Search, filter and sort the students, as a table or as cards.',
    load: () => import('./students/students').then((module) => module.Students),
  },
];
