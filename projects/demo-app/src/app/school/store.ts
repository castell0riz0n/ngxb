import { computed, inject, Service, signal } from '@angular/core';
import { DemoSettings } from '../core/settings';
import { GROUPS, LESSONS, SCHOOL_DAYS, Student, STUDENTS, TODAY } from './data';

/** What `Intl` calls the calendars of the datepicker. */
const NAMES: Record<string, string> = {
  gregorian: 'gregory',
  jalali: 'persian',
  hijri: 'islamic-civil',
  hebrew: 'hebrew',
};

/** The data of the school. It stands in for a server, and forgets everything with the page. */
@Service()
export class School {
  private readonly settings = inject(DemoSettings);
  readonly students = signal(STUDENTS);
  /** The numbers of those whose guardians were told that they are not here. */
  readonly told = signal<readonly string[]>([]);

  readonly lessons = signal(LESSONS);

  readonly missing = computed(() =>
    this.students().filter(({ absences }) => absences.includes(TODAY)),
  );

  /** How many percent of the days people were there, in a class or in all, until some days ago. */
  attendance(days: number, group?: string, ago = 0): number {
    const students = this.students().filter((student) => !group || student.group === group);
    const counted = SCHOOL_DAYS.slice(ago, ago + days);
    const missed = students.reduce(
      (sum, { absences }) => sum + absences.filter((day) => counted.includes(day)).length,
      0,
    );
    return students.length ? 100 - (100 * missed) / (students.length * days) : 100;
  }

  change(number: string, change: Partial<Student>): void {
    this.students.update((all) =>
      all.map((one) => (one.number === number ? { ...one, ...change } : one)),
    );
  }

  /** Puts someone new into the smallest class. */
  add(person: Pick<Student, 'email' | 'guardian' | 'name' | 'phone'>): Student {
    const students = this.students();
    const sizeOf = (group: string) => students.filter((one) => one.group === group).length;
    const last = Math.max(2600, ...students.map(({ number }) => Number(number.slice(3))));
    const student: Student = {
      ...person,
      number: `OR-${last + 1}`,
      group: [...GROUPS].sort((a, b) => sizeOf(a) - sizeOf(b))[0],
      clubs: [],
      fees: 'Due',
      grades: [],
      takesPart: null,
      absences: [],
    };
    this.students.set([student, ...students]);
    return student;
  }

  /** Returns what puts the student back in the same place. */
  remove(student: Student): () => void {
    const at = this.students().indexOf(student);
    this.students.update((all) => all.filter((one) => one !== student));
    return () => this.students.update((all) => [...all.slice(0, at), student, ...all.slice(at)]);
  }

  reset(): void {
    this.students.set(STUDENTS);
    this.told.set([]);
    this.lessons.set(LESSONS);
  }

  /** A day such as '2026-12-18', in the language and the calendar that the header has. */
  print(day: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }): string {
    const locale = this.settings.locale();
    const calendar = NAMES[this.settings.calendar().id];
    return new Intl.DateTimeFormat(`${locale === 'en' ? 'en-GB' : locale}-u-ca-${calendar}`, {
      ...options,
      timeZone: 'UTC',
    }).format(new Date(`${day}T12:00Z`));
  }
}

/** There is no server here, so this only takes as long as one. */
export const server = (ms = 600) => new Promise<void>((resolve) => setTimeout(resolve, ms));
