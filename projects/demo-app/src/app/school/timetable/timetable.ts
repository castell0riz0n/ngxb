import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { BsDatepicker } from '@whiteink/ngxb/datepicker';
import { BsGrid, BsGridCell, BsGridRow } from '@whiteink/ngxb/grid';
import { BsListbox, BsListboxOption } from '@whiteink/ngxb/listbox';
import { BsMenubar, BsMenubarItem, BsMenubarMenu } from '@whiteink/ngxb/menubar';
import { BsDualRange } from '@whiteink/ngxb/range';
import { BsToolbar, BsToolbarGroup, BsToolbarWidget } from '@whiteink/ngxb/toolbar';
import { DemoSettings } from '../../core/settings';
import { addDays, GROUPS, HOURS, lessonKey, SUBJECTS, TEACHERS, TODAY } from '../data';
import { School } from '../store';

/** The lessons of a class. Choose one in the table, then a subject in the list beside it. */
@Component({
  selector: 'app-school-timetable',
  imports: [
    BsDatepicker,
    BsDualRange,
    BsGrid,
    BsGridCell,
    BsGridRow,
    BsListbox,
    BsListboxOption,
    BsMenubar,
    BsMenubarItem,
    BsMenubarMenu,
    BsToolbar,
    BsToolbarGroup,
    BsToolbarWidget,
  ],
  templateUrl: './timetable.html',
  styleUrl: './timetable.scss',
})
export class Timetable {
  private readonly school = inject(School);
  private readonly injector = inject(Injector);
  protected readonly settings = inject(DemoSettings);
  protected readonly groups = GROUPS;
  protected readonly teachers = TEACHERS;

  protected readonly group = signal(GROUPS[0]);
  protected readonly showTeachers = signal(true);
  protected readonly date = signal<string | null>(TODAY);
  protected readonly range = signal<readonly [number, number] | null>([8, 16]);
  protected readonly hour = (hour: number) => `${String(hour).padStart(2, '0')}:00`;
  protected readonly hours = computed(() => {
    const [from, to] = this.range() ?? [8, 16];
    return HOURS.filter((hour) => hour >= from && hour < to);
  });

  /** From Monday to Friday, with the dates of the chosen week. */
  protected readonly days = computed(() => {
    const date = this.date() ?? TODAY;
    const monday = addDays(date, -((new Date(`${date}T12:00Z`).getUTCDay() + 6) % 7));
    return Array.from({ length: 5 }, (_, day) => {
      const iso = addDays(monday, day);
      return {
        day,
        name: this.school.print(iso, { weekday: 'long' }),
        date: this.school.print(iso, { day: 'numeric', month: 'short' }),
      };
    });
  });

  /** The lesson that is chosen, as a day and an hour. */
  protected readonly chosen = signal<{ day: number; hour: number } | null>(null);
  protected readonly subject = computed(() => {
    const chosen = this.chosen();
    return chosen && this.lesson(chosen.day, chosen.hour);
  });
  /** A teacher can be in one class at a time. */
  protected readonly subjects = computed(() => {
    const chosen = this.chosen();
    return SUBJECTS.map((name) => {
      const busyWith =
        chosen &&
        GROUPS.find(
          (group) =>
            group !== this.group() &&
            this.school.lessons()[lessonKey(group, chosen.day, chosen.hour)] === name,
        );
      return { name, busyWith };
    });
  });
  private readonly subjectList = viewChild.required<ElementRef<HTMLElement>>('subjectList');
  private readonly past = signal<Record<string, string>[]>([]);
  protected readonly canUndo = computed(() => this.past().length > 0);

  protected lesson(day: number, hour: number): string | null {
    return this.school.lessons()[lessonKey(this.group(), day, hour)] ?? null;
  }

  protected isChosen(day: number, hour: number): boolean {
    const chosen = this.chosen();
    return chosen?.day === day && chosen.hour === hour;
  }

  protected choose(day: number, hour: number, isOn: boolean): void {
    if (isOn) {
      this.chosen.set({ day, hour });
      // On a phone it is below the table. It grows first, by those who are busy.
      const show = () => this.subjectList().nativeElement.scrollIntoView({ block: 'nearest' });
      afterNextRender(show, { injector: this.injector });
    } else if (this.isChosen(day, hour)) {
      this.chosen.set(null);
    }
  }

  protected set(subject: string | null): void {
    const chosen = this.chosen();
    if (!chosen || subject === this.subject()) return;
    const lessons = this.school.lessons();
    this.past.update((past) => [...past, lessons]);
    const key = lessonKey(this.group(), chosen.day, chosen.hour);
    const { [key]: _, ...rest } = lessons;
    this.school.lessons.set(subject ? { ...rest, [key]: subject } : rest);
  }

  protected undo(): void {
    this.school.lessons.set(this.past().at(-1)!);
    this.past.update((past) => past.slice(0, -1));
  }

  protected move(days: number): void {
    this.date.update((date) => addDays(date ?? TODAY, days));
  }

  protected today(): void {
    this.date.set(TODAY);
  }
}
