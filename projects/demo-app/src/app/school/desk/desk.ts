import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BsAvatar } from '@whiteink/ngxb/avatar';
import {
  BsDashboard,
  BsDashboardLayout,
  BsDashboardWidget,
  BsLocalStorageDashboardAdapter,
} from '@whiteink/ngxb/dashboard';
import { BsProgress } from '@whiteink/ngxb/progress';
import { BsSparkline } from '@whiteink/ngxb/sparkline';
import { GROUPS, HOURS, lessonKey, TEACHERS } from '../data';
import { School } from '../store';

/** What Nora Lind wants to see first. She arranges it herself, and this browser keeps it. */
@Component({
  selector: 'app-school-desk',
  imports: [BsAvatar, BsDashboard, BsDashboardWidget, BsProgress, BsSparkline, RouterLink],
  templateUrl: './desk.html',
  styleUrl: './desk.scss',
})
export class Desk {
  protected readonly school = inject(School);
  protected readonly adapter = inject(BsLocalStorageDashboardAdapter);
  protected readonly layout: BsDashboardLayout = {
    version: 1,
    items: [
      { id: 'here', x: 0, y: 0, cols: 4, rows: 2, minCols: 3 },
      { id: 'fees', x: 4, y: 0, cols: 4, rows: 2, minCols: 3 },
      { id: 'new', x: 8, y: 0, cols: 4, rows: 4, minCols: 3 },
      { id: 'classes', x: 0, y: 2, cols: 8, rows: 2, minCols: 4 },
      { id: 'lessons', x: 0, y: 4, cols: 12, rows: 3, minCols: 6 },
    ],
  };

  protected readonly here = computed(
    () => this.school.students().length - this.school.missing().length,
  );
  /** From four weeks ago until today. */
  protected readonly days = computed(() =>
    Array.from({ length: 20 }, (_, ago) => this.school.attendance(1, undefined, 19 - ago)),
  );
  protected readonly due = computed(
    () => this.school.students().filter(({ fees }) => fees === 'Due').length,
  );
  protected readonly newest = computed(() =>
    [...this.school.students()].sort((a, b) => (a.number < b.number ? 1 : -1)).slice(0, 5),
  );
  protected readonly classes = computed(() =>
    GROUPS.map((group) => ({ group, percent: this.school.attendance(5, group) })),
  );
  /** Today is a Friday. */
  protected readonly lessons = computed(() =>
    HOURS.map((hour) => ({
      hour: `${String(hour).padStart(2, '0')}:00`,
      of: GROUPS.map((group) => {
        const subject = this.school.lessons()[lessonKey(group, 4, hour)];
        return subject && { subject, teacher: TEACHERS[subject] };
      }),
    })),
  );
  protected readonly groups = GROUPS;
}
