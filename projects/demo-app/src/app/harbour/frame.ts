import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { BS_APPEARANCE } from '@whiteink/ngxb';
import { BsButtonToggle } from '@whiteink/ngxb/button';
import { BsCommand, BsCommandPalette } from '@whiteink/ngxb/command';
import { BsDrawer, BsDrawerDismiss } from '@whiteink/ngxb/drawer';
import { filter, map } from 'rxjs';
import { DemoSettings } from '../core/settings';
import { DisplaySettings } from '../layout/display-settings';
import { PAGES } from '../pages';
import { CodeBlock } from '../shared/code-block';
import { PartDrawer } from './inspect/part-drawer';
import { SECTIONS } from './sections';
import { Harbour } from './store';

/** What stands around every page of the harbour: its nav, its look, and how to inspect it. */
@Component({
  selector: 'app-harbour',
  imports: [
    BsButtonToggle,
    BsCommandPalette,
    BsDrawer,
    BsDrawerDismiss,
    CodeBlock,
    DisplaySettings,
    PartDrawer,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  providers: [{ provide: BS_APPEARANCE, useFactory: () => inject(Harbour).appearance }],
  templateUrl: './frame.html',
  styleUrl: './frame.scss',
})
export class HarbourFrame {
  protected readonly harbour = inject(Harbour);
  private readonly router = inject(Router);
  protected readonly sections = SECTIONS;
  protected readonly appearances = ['default', 'elevated', 'minimal', 'unstyled'];
  protected readonly densities = ['compact', 'comfortable', 'spacious'];
  protected readonly matching: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(({ urlAfterRedirects }) => urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly section = computed(() => {
    const path = this.url().slice(1).split(/[?#]/)[0];
    return SECTIONS.find(({ id }) => id === path) ?? SECTIONS[0];
  });
  protected readonly parts = computed(() =>
    PAGES.filter(({ id }) => this.section().parts.includes(id)),
  );

  protected readonly isInspecting = signal(false);
  protected readonly isLookOpen = signal(false);
  protected readonly commandsOpen = signal(false);
  protected readonly commands = computed<BsCommand[]>(() => [
    {
      id: 'inspect',
      label: this.isInspecting() ? 'Stop inspecting' : 'Inspect the parts of this page',
      keywords: ['how', 'code', 'source'],
      iconClass: 'bi bi-search',
      action: () => this.isInspecting.update((is) => !is),
    },
    {
      id: 'look',
      label: 'Change the look',
      keywords: ['theme', 'colours', 'dark', 'density', 'direction'],
      iconClass: 'bi bi-palette',
      action: () => this.isLookOpen.set(true),
    },
    ...SECTIONS.map(({ id, title, description }) => ({
      id,
      label: title,
      group: 'Pages',
      keywords: [description],
      action: () => this.router.navigateByUrl(`/${id}`),
    })),
    ...this.harbour.calls().map(({ id, ship }) => ({
      id: `call-${id}`,
      label: ship,
      group: 'Ships in the plan',
      action: () => {
        this.harbour.call.set(id);
        this.router.navigateByUrl('/harbour/berths');
      },
    })),
  ]);
  /** The part in the drawer, or nothing. Another page has other parts. */
  protected readonly shown = linkedSignal({ source: this.section, computation: () => '' });

  constructor() {
    const settings = inject(DemoSettings);
    settings.suggested.set({ preset: 'signal', focus: 'fill' });
    inject(DestroyRef).onDestroy(() => settings.suggested.set({}));
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Before the part itself hears of the click, since it would open or send something.
    afterNextRender(() =>
      element.addEventListener('click', (event) => this.pick(event), { capture: true }),
    );
  }

  private pick(event: Event): void {
    if (!this.isInspecting()) return;
    const part = (event.target as Element).closest<HTMLElement>('.section [data-part]');
    if (!part) return;
    event.preventDefault();
    event.stopPropagation();
    this.shown.set(part.dataset['part']!);
  }
}
