import {
  afterNextRender,
  Component,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import type { BsDirection } from '@whiteink/ngxb';
import { BsDrawer, BsDrawerDismiss } from '@whiteink/ngxb/drawer';
import type { Locale } from '../core/labels';
import { CALENDARS, DemoSettings, Theme } from '../core/settings';
import { GROUPS } from '../pages';

/** Header with the settings, list of components, and the current page. */
@Component({
  selector: 'app-shell',
  imports: [BsDrawer, BsDrawerDismiss, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <a class="visually-hidden-focusable skip" href="#main" (click)="skip($event, main)">
      Skip to content
    </a>
    <header>
      <div class="start">
        <button
          type="button"
          class="btn-outline theme-secondary components"
          aria-haspopup="dialog"
          aria-label="All components"
          (click)="openList()"
        >
          <i class="bi bi-list" aria-hidden="true"></i>
        </button>
        <a class="brand" routerLink="/">NGXB</a>
      </div>
      <div class="settings">
        <label>
          Calendar
          <select
            class="form-control form-control-sm form-control-caret"
            (change)="setCalendar($event)"
          >
            @for (calendar of calendars; track calendar.id) {
              <option [value]="calendar.id" [selected]="calendar === settings.calendar()">
                {{ names[calendar.id] }}
              </option>
            }
          </select>
        </label>
        <label>
          Language
          <select
            class="form-control form-control-sm form-control-caret"
            (change)="setLocale($event)"
          >
            @for (locale of locales; track locale.id) {
              <option
                [value]="locale.id"
                [lang]="locale.id"
                [selected]="locale.id === settings.locale()"
              >
                {{ locale.name }}
              </option>
            }
          </select>
        </label>
        <label>
          Direction
          <select class="form-control form-control-sm form-control-caret" (change)="setDir($event)">
            <option value="ltr" [selected]="settings.dir() === 'ltr'">Left to right</option>
            <option value="rtl" [selected]="settings.dir() === 'rtl'">Right to left</option>
          </select>
        </label>
        <label>
          Theme
          <select
            class="form-control form-control-sm form-control-caret"
            (change)="setTheme($event)"
          >
            <option value="auto" [selected]="settings.theme() === 'auto'">Same as system</option>
            <option value="light" [selected]="settings.theme() === 'light'">Light</option>
            <option value="dark" [selected]="settings.theme() === 'dark'">Dark</option>
          </select>
        </label>
      </div>
    </header>
    <nav #nav aria-label="Components">
      <dialog bsDrawer responsive="lg" aria-label="Components" [(open)]="listOpen">
        <div class="drawer-header">
          <h2 class="drawer-title">Components</h2>
          <button type="button" class="btn-close" aria-label="Close" bsDrawerDismiss></button>
        </div>
        <div class="drawer-body">
          <div>
            @for (group of groups; track group.title) {
              <h3 class="h6" [id]="'group-' + $index">{{ group.title }}</h3>
              <ul class="nav flex-column" [attr.aria-labelledby]="'group-' + $index">
                @for (page of group.pages; track page.id) {
                  <li>
                    <a
                      class="nav-link"
                      [routerLink]="'/' + page.id"
                      #link
                      routerLinkActive="active"
                      (isActiveChange)="$event && show(link)"
                      ariaCurrentWhenActive="page"
                      bsDrawerDismiss
                      >{{ page.title }}</a
                    >
                  </li>
                }
              </ul>
            }
          </div>
        </div>
      </dialog>
    </nav>
    <main #main id="main" tabindex="-1"><router-outlet /></main>
  `,
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly settings = inject(DemoSettings);
  protected readonly groups = GROUPS;
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly nav = viewChild.required<ElementRef<HTMLElement>>('nav');
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  /** On a small screen the list is a drawer. */
  protected readonly listOpen = signal(false);
  protected readonly calendars = CALENDARS;
  protected readonly names: Record<string, string> = {
    gregorian: 'Gregorian',
    jalali: 'Jalali',
    hijri: 'Hijri',
    hebrew: 'Hebrew',
  };
  protected readonly locales: { id: Locale; name: string }[] = [
    { id: 'en', name: 'English' },
    { id: 'fa', name: 'فارسی' },
    { id: 'ar', name: 'العربية' },
    { id: 'he', name: 'עברית' },
  ];

  constructor() {
    let last = '';
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (!(event instanceof NavigationEnd)) return;
        const [path] = event.urlAfterRedirects.split(/[?#]/);
        if (path === last) return;
        last = path;
        // The page scrolls by itself on a wide screen, and with the window on a small one.
        this.main().nativeElement.scrollTop = 0;
        this.document.documentElement.scrollTop = 0;
      });
  }

  /** Its links have no place to scroll to before it is open. */
  protected openList(): void {
    this.listOpen.set(true);
    const show = () => this.show(this.nav().nativeElement.querySelector('[aria-current=page]'));
    afterNextRender({ read: show }, { injector: this.injector });
  }

  /** A server and a simulated browser cannot scroll. */
  protected show(link: Element | null): void {
    link?.scrollIntoView?.({ block: 'nearest' });
  }

  // The options above are the only values these controls can have.
  protected setCalendar(event: Event): void {
    this.settings.setCalendar(chosen(event));
  }
  protected setLocale(event: Event): void {
    this.settings.locale.set(chosen(event) as Locale);
  }
  protected setDir(event: Event): void {
    this.settings.setDir(chosen(event) as BsDirection);
  }
  protected setTheme(event: Event): void {
    this.settings.theme.set(chosen(event) as Theme);
  }

  /** With a base address, `#main` alone would lead to the start page. */
  protected skip(event: Event, main: HTMLElement): void {
    event.preventDefault();
    main.focus();
  }
}

function chosen(event: Event): string {
  return (event.target as HTMLSelectElement).value;
}
