import {
  afterNextRender,
  booleanAttribute,
  computed,
  contentChildren,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  HostAttributeToken,
  inject,
  input,
  model,
  Signal,
  signal,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import { BsDirectionality, ɵbuttonType, ɵinjectForcedColors, ɵonHash } from '@whiteink/ngxb';

let lastId = 0;

/** A row or column of tabs. Goes on Bootstrap's `.nav`. */
@Directive({
  selector: '[bsTabList]',
  exportAs: 'bsTabList',
  host: { role: 'tablist', '(keydown)': 'onKeydown($event)' },
})
export class BsTabList {
  /** The name of the tab that shows. Without one, the first shows. */
  readonly active = model<string>();
  /** With `'manual'`, the arrow keys only move. Enter or Space then shows the tab. */
  readonly activation = input<'automatic' | 'manual'>('automatic');

  private readonly directionality = inject(BsDirectionality);
  private readonly isVertical =
    inject(new HostAttributeToken('aria-orientation'), { optional: true }) === 'vertical';
  /** @internal */
  readonly tabs = contentChildren(BsTab, { descendants: true });

  /** The name of the tab that shows, also when `active` names none of them. */
  readonly current: Signal<string | undefined> = computed(() => {
    const tabs = this.tabs();
    const active = this.active();
    // Angular finds the tabs before it gives them their names.
    if (tabs.some((tab) => tab.name() === undefined)) return active;
    if (tabs.some((tab) => tab.name() === active)) return active;
    return tabs.find((tab) => !tab.isDisabled())?.name();
  });

  /** The one that Tab reaches: a disabled one would keep people from the others. */
  protected readonly enabled = computed(() => this.tabs().filter((tab) => !tab.isDisabled()));
  /** @internal */
  readonly tabStop = computed(
    () => this.enabled().find((tab) => tab.name() === this.current()) ?? this.enabled()[0],
  );
  /** Counts what may have disabled a tab, which nothing else tells. @internal */
  readonly changes = signal(0);

  /** @internal */
  readonly panels = signal<readonly BsTabPanel[]>([]);

  constructor() {
    ɵinjectForcedColors();
    const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const look = () => this.changes.update((count) => count + 1);
      const observer = new MutationObserver(look);
      observer.observe(nativeElement, {
        subtree: true,
        childList: true,
        attributeFilter: ['aria-disabled', 'class', 'disabled'],
      });
      destroyRef.onDestroy(() => observer.disconnect());
      // Angular may disable a tab after another one has looked.
      look();
    });
  }

  /** @internal */
  idOf(parts: readonly (BsTab | BsTabPanel)[], name?: string): string | undefined {
    return parts.find((part) => part.name() === name)?.id();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const tabs = this.tabs();
    if (event.key === ' ' && event.target instanceof HTMLAnchorElement) {
      event.preventDefault();
      event.target.click();
      return;
    }
    const index = tabs.findIndex((tab) => tab.element === event.target);
    const enabled = this.enabled();
    if (index < 0 || !enabled.length) return;
    const isRtl = this.directionality.dir() === 'rtl';
    const [next, previous] = this.isVertical
      ? ['ArrowDown', 'ArrowUp']
      : isRtl
        ? ['ArrowLeft', 'ArrowRight']
        : ['ArrowRight', 'ArrowLeft'];
    const isUsable = (tab: BsTab) => enabled.includes(tab);
    const tab = {
      [next]: tabs.slice(index + 1).find(isUsable) ?? enabled[0],
      [previous]: tabs.slice(0, index).filter(isUsable).at(-1) ?? enabled.at(-1)!,
      Home: enabled[0],
      End: enabled.at(-1)!,
    }[event.key];
    if (!tab) return;
    event.preventDefault();
    tab.element.focus();
    if (this.activation() === 'automatic') this.active.set(tab.name());
  }
}

/** One tab: a button or a link. */
@Directive({
  selector: '[bsTab]',
  host: {
    role: 'tab',
    '[id]': 'id()',
    '[class.active]': 'isActive()',
    '[attr.type]': 'type',
    '[attr.aria-selected]': 'isActive()',
    '[attr.aria-controls]': 'list.idOf(list.panels(), name())',
    '[attr.tabindex]': 'list.tabStop() === this ? 0 : -1',
    '(click)': 'onClick($event)',
  },
})
export class BsTab {
  readonly name = input<string>(undefined, { alias: 'bsTab' });
  readonly id = input(`bs-tab-${++lastId}`);
  /** @internal */
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly list = inject(BsTabList);
  protected readonly isActive: Signal<boolean> = computed(
    () => this.list.current() === this.name(),
  );
  protected readonly type = ɵbuttonType();

  constructor() {
    // Between a tab list and its tabs, nothing may have a role of its own.
    const parent = this.element.parentElement;
    if (parent?.tagName === 'LI' && !parent.hasAttribute('role')) parent.role = 'presentation';
  }

  /** @internal */
  isDisabled(): boolean {
    this.list.changes();
    return this.element.matches(':disabled, .disabled, [aria-disabled="true"]');
  }

  protected onClick(event: Event): void {
    // It may be a link.
    event.preventDefault();
    if (!this.isDisabled()) this.list.active.set(this.name());
  }
}

/** What a tab shows. Goes inside Bootstrap's `.tab-content`. */
@Directive({
  selector: '[bsTabPanel]',
  host: {
    role: 'tabpanel',
    class: 'tab-pane',
    '[id]': 'id()',
    '[class.active]': 'isActive()',
    '[hidden]': '!isActive()',
    '[attr.aria-labelledby]': 'tabList().idOf(tabList().tabs(), name())',
  },
})
export class BsTabPanel {
  /** The name of its tab. */
  readonly name = input.required<string>({ alias: 'bsTabPanel' });
  readonly tabList = input.required<BsTabList>();
  readonly id = input(`bs-tab-panel-${++lastId}`);
  /** Shows when the part of the address after `#` is its `id`. */
  readonly hash = input(false, { transform: booleanAttribute });
  readonly isActive = computed(() => this.tabList().current() === this.name());

  constructor() {
    ɵonHash(this.hash, this.id, () => {
      const { tabs, active } = this.tabList();
      const tab = tabs().find((tab) => tab.name() === this.name());
      if (!tab?.isDisabled()) active.set(this.name());
    });
    effect((onCleanup) => {
      const { panels } = this.tabList();
      panels.update((others) => [...others, this]);
      onCleanup(() => panels.update((others) => others.filter((other) => other !== this)));
    });
  }
}

/** Contents that are made when the panel first shows, and then stay. */
@Directive({ selector: 'ng-template[bsTabContent]' })
export class BsTabContent {
  constructor() {
    const panel = inject(BsTabPanel);
    const template = inject(TemplateRef);
    const container = inject(ViewContainerRef);
    const making = effect(() => {
      if (!panel.isActive()) return;
      container.createEmbeddedView(template);
      making.destroy();
    });
  }
}
