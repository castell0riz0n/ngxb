import { computed, inject, Service, signal } from '@angular/core';
import { DemoSettings } from '../core/settings';
import { SCHOOL_DAYS, Student, STUDENTS, TODAY } from './data';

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

  readonly missing = computed(() =>
    this.students().filter(({ absences }) => absences.includes(TODAY)),
  );

  /** How many percent of the days people were there, in a class or in all. */
  attendance(days: number, group?: string): number {
    const students = this.students().filter((student) => !group || student.group === group);
    const counted = SCHOOL_DAYS.slice(0, days);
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

  /** Returns what puts the student back in the same place. */
  remove(student: Student): () => void {
    const at = this.students().indexOf(student);
    this.students.update((all) => all.filter((one) => one !== student));
    return () => this.students.update((all) => [...all.slice(0, at), student, ...all.slice(at)]);
  }

  reset(): void {
    this.students.set(STUDENTS);
    this.told.set([]);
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
