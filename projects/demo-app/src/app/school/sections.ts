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
    id: 'school/desk',
    title: 'My desk',
    description: 'What the head of school wants to see first, in widgets to move and resize.',
    load: () => import('./desk/desk').then((module) => module.Desk),
  },
  {
    id: 'school/students',
    title: 'Students',
    description: 'Search, filter and sort the students, as a table or as cards.',
    load: () => import('./students/students').then((module) => module.Students),
  },
  {
    id: 'school/timetable',
    title: 'Timetable',
    description: 'The lessons of a class in a table for the keyboard, week by week.',
    load: () => import('./timetable/timetable').then((module) => module.Timetable),
  },
  {
    id: 'school/calendar',
    title: 'Calendar',
    description: 'What happens at the school, by the month, the week or the day.',
    load: () => import('./calendar/calendar').then((module) => module.SchoolCalendar),
  },
  {
    id: 'school/enrol',
    title: 'Enrol',
    description: 'A form in four steps, with dates, money, files, a password and a code.',
    load: () => import('./enrol/enrol').then((module) => module.Enrol),
  },
  {
    id: 'school/letters',
    title: 'Letters',
    description: 'A letter to the parents in two languages, each in its own direction.',
    load: () => import('./letters/letters').then((module) => module.Letters),
  },
  {
    id: 'school/handbook',
    title: 'Handbook',
    description: 'The rules, what is taught, and answers, with links that follow the reader.',
    load: () => import('./handbook/handbook').then((module) => module.Handbook),
  },
];
