import {
  afterNextRender,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { BsAvatar } from '@whiteink/ngxb/avatar';
import { BsBottomSheetDismiss, BsBottomSheetTag } from '@whiteink/ngxb/bottom-sheet';
import { BsButtonToggle } from '@whiteink/ngxb/button';
import { BsCollapse, BsCollapseToggle } from '@whiteink/ngxb/collapse';
import { BsContextMenu, BsContextMenuItem } from '@whiteink/ngxb/context-menu';
import { BsDialogService } from '@whiteink/ngxb/dialog';
import { BsEmptyState } from '@whiteink/ngxb/empty-state';
import {
  BsFilterBuilder,
  BsFilterField,
  BsFilterGroup,
  bsFilterPredicate,
} from '@whiteink/ngxb/filter-builder';
import { BsMultiselect } from '@whiteink/ngxb/multiselect';
import { BsPagination } from '@whiteink/ngxb/pagination';
import { BsCan, BsPermissionService } from '@whiteink/ngxb/permissions';
import { BsPopover } from '@whiteink/ngxb/popover';
import { BsSearchField } from '@whiteink/ngxb/search-input';
import { BsSelect } from '@whiteink/ngxb/select';
import { BsDownloadService } from '@whiteink/ngxb/services';
import { BsCell, BsColumn, BsDataGrid, BsGridToolbar } from '@whiteink/ngxb/table';
import { BsToastService } from '@whiteink/ngxb/toast';
import { average, CLUBS, GROUPS, Student } from '../data';
import { BsTourAnchor } from '@whiteink/ngxb/tour';
import { School } from '../store';
import { StudentDetails } from './student-details';

const NO_RULES: BsFilterGroup = { logic: 'and', rules: [] };

/** Everybody at the school, as a table to work with, or as cards for a phone. */
@Component({
  selector: 'app-school-students',
  imports: [
    BsAvatar,
    BsBottomSheetDismiss,
    BsBottomSheetTag,
    BsButtonToggle,
    BsCan,
    BsCell,
    BsCollapse,
    BsCollapseToggle,
    BsColumn,
    BsContextMenu,
    BsDataGrid,
    BsEmptyState,
    BsGridToolbar,
    BsFilterBuilder,
    BsMultiselect,
    BsPagination,
    BsPopover,
    BsSearchField,
    BsSelect,
    BsTourAnchor,
  ],
  templateUrl: './students.html',
  styleUrl: './students.scss',
})
export class Students {
  private readonly dialogs = inject(BsDialogService);
  private readonly files = inject(BsDownloadService);
  private readonly permissions = inject(BsPermissionService);
  private readonly toasts = inject(BsToastService);
  protected readonly school = inject(School);
  protected readonly groups = GROUPS;
  protected readonly clubNames = CLUBS;
  protected readonly average = average;

  /** From the address, as `?find=Nora`. */
  readonly find = input<string>();
  protected readonly search = linkedSignal(() => this.find() ?? '');
  protected readonly group = signal<string | null>(null);
  protected readonly fields: BsFilterField[] = [
    {
      name: 'fees',
      label: 'Fees',
      type: 'select',
      options: ['Due', 'Paid'].map((name) => ({ value: name, label: name })),
    },
    { name: 'average', label: 'Average', type: 'number' },
    { name: 'guardian', label: 'Guardian', type: 'text' },
  ];
  protected readonly clubs = signal<string[]>([]);
  protected readonly rules = signal<BsFilterGroup>(NO_RULES);
  protected readonly found = computed(() => {
    const [text, group, clubs] = [this.search().trim().toLowerCase(), this.group(), this.clubs()];
    const passes = bsFilterPredicate<Student>(this.rules(), this.fields, {
      read: (student, field) =>
        field === 'average' ? average(student) : student[field as keyof Student],
    });
    return this.school
      .students()
      .filter(
        (student) =>
          `${student.name} ${student.number}`.toLowerCase().includes(text) &&
          (!group || student.group === group) &&
          (!clubs.length || clubs.some((club) => student.clubs.includes(club))) &&
          passes(student),
      );
  });

  protected readonly isTable = signal(true);
  protected readonly page = linkedSignal({ source: this.found, computation: () => 1 });
  protected readonly pageSize = signal(8);
  protected readonly cards = computed(() =>
    this.found().slice((this.page() - 1) * this.pageSize(), this.page() * this.pageSize()),
  );

  protected readonly chosen = signal<readonly unknown[]>([]);
  protected readonly byNumber = ({ number }: Student) => number;
  /** Whose actions are in the sheet. */
  protected readonly current = signal<Student | null>(null);
  protected readonly sheetOpen = signal(false);

  /** After a right click. The same can be done with the buttons. */
  protected readonly actions = computed((): BsContextMenuItem<Student>[] => [
    { label: 'Open the details', icon: 'bi bi-person', action: (student) => this.open(student) },
    ...(this.permissions.has('students.remove') ? this.dangerous : []),
  ]);
  private readonly dangerous: BsContextMenuItem<Student>[] = [
    { type: 'divider' },
    {
      label: 'Remove from the school',
      icon: 'bi bi-trash',
      danger: true,
      action: (student) => this.remove(student),
    },
  ];

  constructor() {
    afterNextRender(() => {
      if (window.matchMedia?.('(width < 768px)').matches) this.isTable.set(false);
    });
  }

  protected clear(): void {
    this.search.set('');
    this.group.set(null);
    this.clubs.set([]);
    this.rules.set(NO_RULES);
  }

  protected save(): void {
    this.files.downloadCsv(this.found(), 'students.csv', {
      headers: { number: 'Number', name: 'Name', group: 'Class', fees: 'Fees' },
    });
  }

  protected remind(): void {
    const { length } = this.chosen();
    this.toasts.show(
      `${length} ${length === 1 ? 'reminder is' : 'reminders are'} ready. This demo sends nothing.`,
      { header: 'Fees', variant: 'info' },
    );
    this.chosen.set([]);
  }

  protected showActions(student: Student): void {
    this.current.set(student);
    this.sheetOpen.set(true);
  }

  protected async open({ number }: Student): Promise<void> {
    const answer = await this.dialogs.open<StudentDetails, 'remove'>(StudentDetails, {
      inputs: { number },
      ariaLabelledBy: 'student-name',
      size: 'lg',
      scrollable: true,
      sheetOnMobile: true,
    }).result;
    const student = this.school.students().find((one) => one.number === number);
    if (answer.closed && student) await this.remove(student);
  }

  protected async remove(student: Student): Promise<void> {
    const isSure = await this.dialogs.confirm({
      title: `Remove ${student.name}?`,
      message: 'The grades and the absences go too.',
      confirmText: 'Remove',
      variant: 'danger',
    });
    if (!isSure) return;
    const undo = this.school.remove(student);
    this.chosen.update((chosen) => chosen.filter((number) => number !== student.number));
    this.toasts.show(`${student.name} is removed.`, {
      progress: true,
      delay: 10_000,
      action: { label: 'Undo', run: undo },
    });
  }
}
