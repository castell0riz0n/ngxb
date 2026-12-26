import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BsAlert, BsAlertDismiss } from '@whiteink/ngxb/alert';
import { BsAvatar } from '@whiteink/ngxb/avatar';
import { BsButtonToggle } from '@whiteink/ngxb/button';
import {
  BsCarousel,
  BsCarouselItem,
  BsCarouselPlayPause,
  BsCarouselTo,
} from '@whiteink/ngxb/carousel';
import { BsEmptyState } from '@whiteink/ngxb/empty-state';
import { BsFab, BsFabAction, BsFabMenu } from '@whiteink/ngxb/fab';
import { BsCircularProgress, BsProgress } from '@whiteink/ngxb/progress';
import { BsSkeleton } from '@whiteink/ngxb/skeleton';
import { BsSparkline } from '@whiteink/ngxb/sparkline';
import { BsTimeline, BsTimelineItem } from '@whiteink/ngxb/timeline';
import { BsToastService } from '@whiteink/ngxb/toast';
import { DemoSettings } from '../../core/settings';
import { GROUPS, Student, TODAY } from '../data';
import { School, server } from '../store';

/** The first page in the morning: who is not here, and whose guardians do not know it yet. */
@Component({
  selector: 'app-school-overview',
  imports: [
    BsAlert,
    BsAlertDismiss,
    BsAvatar,
    BsButtonToggle,
    BsCarousel,
    BsCarouselItem,
    BsCarouselPlayPause,
    BsCarouselTo,
    BsCircularProgress,
    BsEmptyState,
    BsFab,
    BsFabAction,
    BsFabMenu,
    BsProgress,
    BsSkeleton,
    BsSparkline,
    BsTimeline,
    RouterLink,
  ],
  templateUrl: './overview.html',
  styleUrl: './overview.scss',
})
export class Overview {
  private readonly toasts = inject(BsToastService);
  protected readonly school = inject(School);
  protected readonly date = computed(() => this.school.print(TODAY, { dateStyle: 'full' }));

  protected readonly toCall = computed(() =>
    this.school.missing().filter(({ number }) => !this.school.told().includes(number)),
  );
  protected readonly here = computed(
    () => this.school.students().length - this.school.missing().length,
  );

  /** From four weeks ago until today. */
  protected readonly days = computed(() =>
    Array.from({ length: 20 }, (_, ago) => this.school.attendance(1, undefined, 19 - ago)),
  );

  protected readonly isMonth = signal(false);
  protected readonly isLoading = signal(false);
  protected readonly attendance = computed(() =>
    GROUPS.map((group) => ({
      group,
      percent: this.school.attendance(this.isMonth() ? 20 : 5, group),
    })),
  );

  protected readonly settings = inject(DemoSettings);
  protected readonly term: BsTimelineItem[] = [
    { id: 1, title: "Parents' evening", start: new Date(2026, 11, 22) },
    { id: 2, title: 'Science fair', start: new Date(2027, 0, 15) },
    { id: 3, title: 'Reports go home', start: new Date(2027, 1, 5), milestone: true },
  ];

  protected readonly news = [
    {
      title: 'Robots for the science fair',
      text: 'The robotics club looks for old motors and batteries. Bring them to room 12.',
    },
    {
      title: 'The library is open longer',
      text: 'Until the end of term it closes at six, and there is tea.',
    },
    {
      title: 'New apple trees',
      text: 'Class 7B planted four of them behind the hall. The first apples come in two years.',
    },
  ];

  protected async show(isMonth: boolean): Promise<void> {
    this.isMonth.set(isMonth);
    this.isLoading.set(true);
    await server();
    this.isLoading.set(false);
  }

  protected told(student: Student): void {
    this.school.told.update((told) => [...told, student.number]);
    this.toasts.show(`${student.guardian} knows that ${student.name} is not here.`, {
      variant: 'success',
      action: {
        label: 'Undo',
        run: () =>
          this.school.told.update((told) => told.filter((number) => number !== student.number)),
      },
    });
  }
}
