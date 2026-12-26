/** Invented people. The telephone numbers belong to nobody: they are kept for films and examples. */
export interface Student {
  number: string;
  name: string;
  group: string;
  guardian: string;
  phone: string;
  email: string;
  clubs: readonly string[];
  fees: 'Due' | 'Paid';
  grades: readonly { subject: string; points: number }[];
  /** How much they take part in the lessons, from 1 to 5. */
  takesPart: number | null;
  /** Days such as '2026-12-18'. */
  absences: readonly string[];
}

export const GROUPS = ['7A', '7B', '8A', '8B'];
export const CLUBS = ['Chess', 'Choir', 'Football', 'Garden', 'Robotics', 'Theatre'];
export const SUBJECTS = ['Mathematics', 'English', 'Science', 'History', 'Art', 'Sport'];

/** The day on which all of this happens, a Friday. */
export const TODAY = '2026-12-18';

/** The last twenty days with lessons, the latest first. */
export const SCHOOL_DAYS: readonly string[] = Array.from({ length: 28 }, (_, ago) => {
  const day = new Date(`${TODAY}T12:00Z`);
  day.setUTCDate(day.getUTCDate() - ago);
  return day;
})
  .filter((day) => day.getUTCDay() % 6)
  .map((day) => day.toISOString().slice(0, 10));

const FIRST =
  'Amina Ben Carla Dariush Elif Farah Gustav Hana Idris Jonas Kiana Leo Maya Noam Olivia Parsa Rosa Samir Tamar Yusuf'.split(
    ' ',
  );
const LAST =
  'Ahmadi Berg Cohen Demir Eriksen Farsi Garcia Haddad Ivanova Jansen Karimi Levi Moradi Novak Okafor Petrov'.split(
    ' ',
  );
const GUARDIANS = 'Maryam David Leila Peter Sofia Omar Ruth Ivan'.split(' ');

export const STUDENTS: readonly Student[] = Array.from({ length: 48 }, (_, n) => {
  const last = LAST[(n * 5) % LAST.length];
  const guardian = GUARDIANS[(n * 3) % GUARDIANS.length];
  return {
    number: `OR-${2601 + n}`,
    name: `${FIRST[(n * 7) % FIRST.length]} ${last}`,
    group: GROUPS[n % GROUPS.length],
    guardian: `${guardian} ${last}`,
    phone: `+44 20 7946 0${String(100 + n * 7)}`,
    email: `${guardian}.${last}@example.com`.toLowerCase(),
    clubs: CLUBS.filter((_club, index) => (n + index * index) % 5 === 0),
    fees: n % 6 === 1 ? 'Due' : 'Paid',
    grades: SUBJECTS.map((subject, index) => ({
      subject,
      points: 52 + ((n * 17 + index * 23) % 47),
    })),
    takesPart: n % 7 === 3 ? null : 2 + ((n * 3) % 7) / 2,
    absences: SCHOOL_DAYS.filter((_day, ago) => (n * 7 + ago * 11) % 17 === 0),
  };
});

export function average({ grades }: Pick<Student, 'grades'>): number | null {
  if (!grades.length) return null;
  return Math.round(grades.reduce((sum, { points }) => sum + points, 0) / grades.length);
}
