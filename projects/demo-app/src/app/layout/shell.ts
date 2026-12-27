import {
  afterNextRender,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { BsCommand, BsCommandPalette } from '@whiteink/ngxb/command';
import { BsDrawer, BsDrawerDismiss } from '@whiteink/ngxb/drawer';
import { BsPopover } from '@whiteink/ngxb/popover';
import { BsSearchField } from '@whiteink/ngxb/search-input';
import { SECTIONS as HARBOUR } from '../harbour/sections';
import { GROUPS, PAGES, TOOLKIT } from '../pages';
import { WORDS } from '../pages-words';
import { SECTIONS as SCHOOL } from '../school/sections';
import { DisplaySettings } from './display-settings';
import { ANGULAR, BOOTSTRAP, LINKS, VERSION } from './links';
import { Mark } from './mark';
import { NpmIcon } from './npm-icon';

/** Header, list of components, the current page and the footer. */
@Component({
  selector: 'app-shell',
  imports: [
    BsCommandPalette,
    BsDrawer,
    BsDrawerDismiss,
    BsPopover,
    BsSearchField,
    DisplaySettings,
    Mark,
    NpmIcon,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly nav = viewChild.required<ElementRef<HTMLElement>>('nav');
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');
  protected readonly links = LINKS;
  protected readonly version = VERSION;
  protected readonly angular = ANGULAR;
  protected readonly bootstrap = BOOTSTRAP;
  /** On a small screen the list is a drawer. */
  protected readonly listOpen = signal(false);
  protected readonly search = signal('');
  protected readonly isFinding = signal(false);
  protected readonly commands: BsCommand[] = [
    ...[...GROUPS, { title: 'Toolkit', pages: TOOLKIT }].flatMap(({ title, pages }) =>
      pages.map((page) => ({
        id: page.id,
        label: page.title,
        group: title,
        keywords: [...WORDS[page.id], page.id],
      })),
    ),
    ...SCHOOL.map(({ id, title, description }) => ({
      id,
      label: title,
      group: 'School demo',
      keywords: ['school', description],
    })),
    ...HARBOUR.map(({ id, title, description }) => ({
      id,
      label: title,
      group: 'Harbour demo',
      keywords: ['harbour', description],
    })),
    {
      id: 'theme-studio',
      label: 'Theme studio',
      group: 'Tools',
      keywords: ['colours', 'css variables', 'dark'],
    },
  ];
  protected readonly groups = computed(() => {
    if (this.isToolkit()) return [{ title: 'Toolkit', pages: TOOLKIT }];
    const text = this.search().trim().toLowerCase();
    return GROUPS.map(({ title, pages }) => ({
      title,
      pages: pages.filter((page) => page.title.toLowerCase().includes(text)),
    })).filter(({ pages }) => pages.length);
  });
  /** The first part of the address. */
  private readonly place = signal('');
  protected readonly isStudio = computed(() => this.place() === 'theme-studio');
  protected readonly isSchool = computed(() => this.place() === 'school');
  protected readonly isHarbour = computed(() => this.place() === 'harbour');
  protected readonly isToolkit = computed(() => this.place() === 'services');
  protected readonly isComponent = computed(
    () => !this.isToolkit() && PAGES.some(({ id }) => id === this.place()),
  );
  /** The address of the services is the start of those below it. */
  protected readonly matching: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };

  constructor() {
    let last = '';
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (!(event instanceof NavigationEnd)) return;
      const [path] = event.urlAfterRedirects.split(/[?#]/);
      if (path === last) return;
      last = path;
      this.place.set(path.split('/')[1]);
      // The page scrolls by itself on a wide screen, and with the window on a small one.
      this.page().nativeElement.scrollTop = 0;
      this.document.documentElement.scrollTop = 0;
    });
  }

  protected go({ id }: BsCommand): void {
    this.router.navigateByUrl(`/${id}`);
  }

  protected openList(): void {
    this.listOpen.set(true);
    this.showCurrent();
  }

  /** The links have no place to scroll to before the list is there. */
  protected showCurrent(): void {
    const show = () => {
      const link = this.nav().nativeElement.querySelector('[aria-current=page]');
      // A simulated browser cannot scroll.
      link?.scrollIntoView?.({ block: 'nearest' });
    };
    afterNextRender({ read: show }, { injector: this.injector });
  }

  /** With a base address, `#main` alone would lead to the start page. */
  protected skip(event: Event, main: HTMLElement): void {
    event.preventDefault();
    main.focus();
  }
}
