import { Component, computed, inject, signal } from '@angular/core';
import {
  IsActiveMatchOptions,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { BsAvatar } from '@whiteink/ngxb/avatar';
import { BsCommand, BsCommandPalette } from '@whiteink/ngxb/command';
import { BsDrawer, BsDrawerDismiss } from '@whiteink/ngxb/drawer';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';
import { BsNavOverflow } from '@whiteink/ngxb/nav-overflow';
import { BsSpinner, BsSpinnerService } from '@whiteink/ngxb/spinner';
import { BsToastService } from '@whiteink/ngxb/toast';
import { BsTooltip } from '@whiteink/ngxb/tooltip';
import { BsTourAnchor, BsTourService } from '@whiteink/ngxb/tour';
import { SECTIONS } from './sections';
import { School, server } from './store';

/** What stands around every page of the school: its name, its nav, the notices and the account. */
@Component({
  selector: 'app-school',
  imports: [
    BsAvatar,
    BsCommandPalette,
    BsDrawer,
    BsDrawerDismiss,
    BsMenu,
    BsMenuToggle,
    BsNavOverflow,
    BsSpinner,
    BsTooltip,
    BsTourAnchor,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  templateUrl: './frame.html',
  styleUrl: './frame.scss',
})
export class Frame {
  private readonly router = inject(Router);
  private readonly toasts = inject(BsToastService);
  private readonly tour = inject(BsTourService);
  private readonly spinner = inject(BsSpinnerService);
  protected readonly school = inject(School);
  protected readonly sections = SECTIONS;
  /** Shared links often have something after the address, such as `?ref=`. */
  protected readonly matching: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };
  protected readonly noticesOpen = signal(false);
  protected readonly notices = signal([
    {
      title: 'Reports are due on Monday',
      text: 'Please enter the last grades by noon.',
      day: '2026-12-18',
      isNew: true,
    },
    {
      title: 'The gym is closed',
      text: 'Sport is outside until the floor is dry.',
      day: '2026-12-17',
      isNew: true,
    },
    {
      title: 'Winter concert',
      text: 'The choir sings in the hall at six.',
      day: '2026-12-15',
      isNew: false,
    },
  ]);
  protected readonly commandsOpen = signal(false);
  protected readonly commands = computed<BsCommand[]>(() => [
    {
      id: 'notices',
      label: 'Notices',
      iconClass: 'bi bi-bell',
      action: () => this.noticesOpen.set(true),
    },
    {
      id: 'reset',
      label: 'Bring the sample data back',
      keywords: ['reset', 'undo'],
      iconClass: 'bi bi-arrow-counterclockwise',
      action: () => this.reset(),
    },
    ...SECTIONS.map(({ id, title, description }) => ({
      id,
      label: title,
      group: 'Pages',
      keywords: [description],
      action: () => this.router.navigateByUrl(`/${id}`),
    })),
    ...this.school.students().map(({ number, name, group }) => ({
      id: number,
      label: name,
      group: 'Students',
      keywords: [number, group],
      hint: group,
      action: () => this.router.navigate(['/school/students'], { queryParams: { find: name } }),
    })),
  ]);
  protected readonly newNotices = () => this.notices().filter(({ isNew }) => isNew).length;

  protected showAround(): void {
    this.tour.start([
      {
        target: 'pages',
        title: 'The pages of the school',
        text: 'Start with the overview: it shows who is missing today.',
      },
      {
        target: 'find',
        title: 'Find a page or a student',
        text: 'Type a part of the name. The keys on the button open it from anywhere.',
      },
      {
        target: 'search',
        title: 'Students',
        text: 'Search here to see only some of them, and click a name for all about one.',
        before: () => this.router.navigateByUrl('/school/students'),
      },
      {
        target: 'account',
        title: 'Your account',
        text: 'This menu also brings the sample data back, and starts this tour again.',
      },
    ]);
  }

  protected readAll(): void {
    this.notices.update((all) => all.map((notice) => ({ ...notice, isNew: false })));
  }

  protected async reset(): Promise<void> {
    await this.spinner.withSpinner(server(), { name: 'school', text: 'Loading the sample data' });
    this.school.reset();
    this.toasts.show('The sample data is back.', { variant: 'success' });
  }
}
