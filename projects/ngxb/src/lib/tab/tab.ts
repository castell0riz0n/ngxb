import {
  computed,
  contentChildren,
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
import { BsDirectionality } from '@whiteink/ngxb';

let lastId = 0;
const ownId = () => inject(new HostAttributeToken('id'), { optional: true });

/** A row or column of tabs. Goes on Bootstrap's `.nav`. */
@Directive({
  selector: '[bsTabList]',
  exportAs: 'bsTabList',
  host: { role: 'tablist', '(keydown)': 'onKeydown($event)' },
})
export class BsTabList {
  /** The name of the tab that shows. Without one, the first shows. */
  readonly active = model<string>();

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

  /** @internal */
  readonly panels = signal<readonly BsTabPanel[]>([]);

  /** @internal */
  idOf(parts: readonly (BsTab | BsTabPanel)[], name?: string): string | undefined {
    return parts.find((part) => part.name() === name)?.id;
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const tabs = this.tabs().filter((tab) => !tab.isDisabled());
    const index = tabs.findIndex((tab) => tab.element === event.target);
    if (index < 0) return;
    const isRtl = this.directionality.dir() === 'rtl';
    const [next, previous] = this.isVertical
      ? ['ArrowDown', 'ArrowUp']
      : isRtl
        ? ['ArrowLeft', 'ArrowRight']
        : ['ArrowRight', 'ArrowLeft'];
    const target = { [next]: index + 1, [previous]: index - 1, Home: 0, End: -1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const tab = tabs.at(target % tabs.length)!;
    tab.element.focus();
    this.active.set(tab.name());
  }
}

/** One tab: a button or a link. */
@Directive({
  selector: '[bsTab]',
  host: {
    role: 'tab',
    '[id]': 'id',
    '[class.active]': 'isActive()',
    '[attr.type]': 'type',
    '[attr.aria-selected]': 'isActive()',
    '[attr.aria-controls]': 'list.idOf(list.panels(), name())',
    '[attr.tabindex]': 'isActive() ? 0 : -1',
    '(click)': 'onClick($event)',
  },
})
export class BsTab {
  readonly name = input<string>(undefined, { alias: 'bsTab' });
  readonly id = ownId() ?? `bs-tab-${++lastId}`;
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly list = inject(BsTabList);
  protected readonly isActive: Signal<boolean> = computed(
    () => this.list.current() === this.name(),
  );
  /** Or it would submit a form around it. */
  protected readonly type = this.element.tagName === 'BUTTON' ? 'button' : null;

  constructor() {
    // Between a tab list and its tabs, nothing may have a role of its own.
    const parent = this.element.parentElement;
    if (parent?.tagName === 'LI' && !parent.hasAttribute('role')) parent.role = 'presentation';
  }

  isDisabled(): boolean {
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
    '[id]': 'id',
    '[class.active]': 'isActive()',
    '[hidden]': '!isActive()',
    '[attr.aria-labelledby]': 'tabList().idOf(tabList().tabs(), name())',
  },
})
export class BsTabPanel {
  /** The name of its tab. */
  readonly name = input.required<string>({ alias: 'bsTabPanel' });
  readonly tabList = input.required<BsTabList>();
  readonly id = ownId() ?? `bs-tab-panel-${++lastId}`;
  readonly isActive = computed(() => this.tabList().current() === this.name());

  constructor() {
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
