import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  BsOverlayStackService,
  BsPlacement,
  BsSheetOnMobile,
  ɵBsInnerField,
  ɵholdDisplay,
  ɵinjectBsConfig,
  ɵinjectForcedColors,
  ɵinjectSheetMode,
  ɵjoinFrame,
  ɵnormalize,
  ɵopenPopup,
  ɵsheetAttribute,
  ɵtransitionsEnd,
} from '@whiteink/ngxb';
import { BsTree, BsTreeNode } from './tree';

export interface BsTreeSelectLabels {
  /** The button of `clearable`. */
  clear: string;
  /** The field over the tree. */
  search: string;
  noResults: string;
  /** The chip for those that `maxChips` leaves out. */
  more: (count: number) => string;
  /** The button in a chip. */
  remove: (label: string) => string;
  removed: (label: string) => string;
}

export interface BsTreeSelectConfig {
  /** Default `'bottom-start'`. */
  placement?: BsPlacement;
  panelClass?: string;
  labels?: Partial<BsTreeSelectLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    treeSelect?: BsTreeSelectConfig;
  }
}

const DEFAULT_LABELS: BsTreeSelectLabels = {
  clear: 'Clear',
  search: 'Search',
  noResults: 'No results',
  more: (count) => `+${count} more`,
  remove: (label) => `Remove ${label}`,
  removed: (label) => `${label} removed`,
};

interface Choice<V> {
  value: V;
  label: string;
  isDisabled: boolean;
}

interface Place<T, V> extends Choice<V> {
  /** The values of the nodes around it. */
  path: readonly V[];
  node: T;
}

const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value));

let lastId = 0;

/** A field that chooses from a tree, which opens below it. */
@Component({
  selector: 'bs-tree-select',
  exportAs: 'bsTreeSelect',
  imports: [ɵBsInnerField, BsTree, BsTreeNode, NgTemplateOutlet],
  templateUrl: './tree-select.html',
  styles: `
    :host {
      display: block;
      /* Holds the hidden text, which would stick out of an app's scrolling part. */
      position: relative;
    }
    .btn-close {
      --bs-btn-close-size: 1rem;
      position: absolute;
      inset-block: 0;
      inset-inline-end: var(--bs-btn-input-padding-x);
      block-size: 1rem;
      margin-block: auto;
    }
    .combobox-toggle.filled {
      padding-inline-end: calc(var(--bs-btn-input-padding-x) + 1.5rem);
    }
    /* The button lies behind the chips, over all of the control. */
    .combobox-control {
      position: relative;
      isolation: isolate;
      padding-inline-end: calc(var(--bs-btn-input-padding-x) + 1.25rem);
    }
    .combobox-control.filled {
      padding-inline-end: calc(var(--bs-btn-input-padding-x) + 2.75rem);
    }
    .combobox-control > .chip {
      z-index: 1;
      max-inline-size: 100%;
    }
    .chip > span {
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .combobox-control > .combobox-toggle {
      position: absolute;
      inset: 0;
      padding-block: 0;
      padding-inline: var(--bs-btn-input-padding-x);
      color: inherit;
      background: none;
      border: 0;
      outline: 0;
    }
    .combobox-control.filled > .combobox-toggle {
      padding-inline-end: calc(var(--bs-btn-input-padding-x) + 1.5rem);
    }
  `,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsTreeSelect), multi: true },
  ],
  host: {
    // They are for the control inside.
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class BsTreeSelect<T, K = T, V = K> implements ControlValueAccessor {
  private readonly config = ɵinjectBsConfig().treeSelect ?? {};
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly nodes = input<readonly T[]>([]);
  readonly nodeLabel = input<(node: T) => string>(String);
  /** What stands for a node in `value` and `expanded`. Compared by identity. */
  readonly nodeValue = input<(node: T) => K>((node) => node as unknown as K);
  readonly nodeDisabled = input<(node: T) => boolean>(() => false);
  /** The children of a node, if they are there already. */
  readonly nodeChildren = input<(node: T) => readonly T[] | null | undefined>(() => undefined);
  /** Gets the children of a node that has none yet, when it first opens. */
  readonly loadChildren = input<(node: T) => readonly T[] | Promise<readonly T[]>>();
  /** Whether there is something to load. Otherwise only the first try tells. */
  readonly hasChildren = input<(node: T) => boolean>(() => true);
  /** The open nodes. */
  readonly expanded = model<readonly K[]>([]);
  /** The children could not be loaded. Opening the node tries again. */
  readonly loadError = output<{ node: T; error: unknown }>();

  /** The value of the chosen node or null, or with `multiple` an array of them. */
  readonly value = model<V>(null as V);
  /** The text of a value whose node is not loaded yet. */
  readonly valueLabel = input<(value: K) => string>();
  /** A check box in front of each node. The tree stays open while someone chooses. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** A field over the tree. It finds what is loaded. */
  readonly search = input(false, { transform: booleanAttribute });
  /** Shows a button that takes the value away. */
  readonly clearable = input(false, { transform: booleanAttribute });
  /** How many chips to show. One more then tells how many are left. */
  readonly maxChips = input(undefined, { transform: optionalNumber });

  readonly disabled = input(false, { transform: booleanAttribute });
  /** Draws the red border. A form binds `invalid` itself, before anyone has touched the field. */
  readonly showInvalid = input(false, { transform: booleanAttribute });
  readonly size = input<'sm' | 'lg'>();
  readonly placeholder = input('');
  readonly placement = input<BsPlacement>();
  /** For what opens. */
  readonly panelClass = input(this.config.panelClass ?? '');
  /** Whether it opens as a sheet at the bottom of a small window. */
  readonly sheetOnMobile = input<BsSheetOnMobile, unknown>('auto', { transform: ɵsheetAttribute });
  /** For the `for` of a label. */
  readonly inputId = input(`bs-tree-select-${++lastId}`);
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });
  /** With what a `bs-form-field` around it says. */
  protected readonly frame = ɵjoinFrame(this);

  protected readonly labels = { ...DEFAULT_LABELS, ...this.config.labels };
  protected readonly nodeTemplate = contentChild<BsTreeNode<T>>(BsTreeNode);
  private readonly box = viewChild<ElementRef<HTMLElement>>('box');
  private readonly control = viewChild<ElementRef<HTMLElement>>('control');
  private readonly menu = viewChild.required<ElementRef<HTMLElement>>('menu');
  private readonly tree = viewChild<unknown, ElementRef<HTMLElement>>('tree', { read: ElementRef });
  private readonly searchField = viewChild<ElementRef<HTMLInputElement>>('searchField');
  private readonly dismissButtons = viewChildren<ElementRef<HTMLButtonElement>>('dismiss');
  private readonly document = inject(DOCUMENT);
  private readonly stack = inject(BsOverlayStackService);
  private readonly injector = inject(Injector);

  private readonly disabledByForm = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  private readonly isSmall = ɵinjectSheetMode(this.sheetOnMobile);
  protected readonly menuId = computed(() => `${this.inputId()}-menu`);
  protected readonly treeId = computed(() => `${this.inputId()}-tree`);

  /** What was loaded. The tree itself forgets it when it closes. */
  private readonly loaded = signal<ReadonlyMap<T, readonly T[]>>(new Map());
  protected readonly loadAndKeep = computed(() => {
    const load = this.loadChildren();
    if (!load) return undefined;
    return async (node: T) => {
      const children = await load(node);
      this.loaded.update((loaded) => new Map(loaded).set(node, children));
      return children;
    };
  });
  private readonly childrenOf = computed(() => {
    const [children, loaded] = [this.nodeChildren(), this.loaded()];
    return (node: T) => children(node) ?? loaded.get(node);
  });
  /** All nodes that are there, from top to bottom. */
  private readonly places = computed(() => {
    const [label, value, isDisabled] = [this.nodeLabel(), this.nodeValue(), this.nodeDisabled()];
    const childrenOf = this.childrenOf();
    const places = new Map<K, Place<T, K>>();
    const add = (nodes: readonly T[], path: readonly K[]) => {
      for (const node of nodes) {
        const own = value(node);
        places.set(own, {
          node,
          path,
          value: own,
          label: label(node),
          isDisabled: isDisabled(node),
        });
        add(childrenOf(node) ?? [], [...path, own]);
      }
    };
    add(this.nodes(), []);
    return places;
  });

  protected readonly values = computed((): readonly K[] => {
    const value: unknown = this.value();
    if (this.multiple()) return Array.isArray(value) ? value : [];
    return value == null ? [] : [value as K];
  });
  /** Also remembers those whose node has gone since. */
  protected readonly chosen = linkedSignal<
    {
      values: readonly K[];
      places: ReadonlyMap<K, Choice<K>>;
      valueLabel?: (value: K) => string;
    },
    readonly Choice<K>[]
  >({
    source: () => ({
      values: this.values(),
      places: this.places(),
      valueLabel: this.valueLabel(),
    }),
    computation: ({ values, places, valueLabel }, previous) =>
      values.map(
        (value) =>
          places.get(value) ??
          (valueLabel ? undefined : previous?.value.find((one) => Object.is(one.value, value))) ?? {
            value,
            label: (valueLabel ?? String)(value),
            isDisabled: false,
          },
      ),
  });
  protected readonly shownChips = computed(() => this.chosen().slice(0, this.maxChips()));
  protected readonly chosenText = computed(() =>
    this.chosen()
      .map(({ label }) => label)
      .join(', '),
  );
  protected readonly canClear = computed(
    () =>
      this.clearable() && !this.isDisabled() && this.chosen().some(({ isDisabled }) => !isDisabled),
  );
  protected readonly query = signal('');
  protected readonly isSearching = computed(() => !!this.query().trim());
  /** The nodes that match, those around them, and all below them. */
  protected readonly visible = computed(() => {
    const childrenOf = this.childrenOf();
    if (!this.isSearching()) return { nodes: this.nodes(), childrenOf, open: [] as K[] };
    const [label, value] = [this.nodeLabel(), this.nodeValue()];
    const wanted = ɵnormalize(this.query().trim());
    const kept = new Map<T, readonly T[] | undefined>();
    const open: K[] = [];
    const filter = (nodes: readonly T[]): T[] =>
      nodes.filter((node) => {
        const children = childrenOf(node);
        const found = filter(children ?? []);
        if (found.length) open.push(value(node));
        const isMatch = ɵnormalize(label(node)).includes(wanted);
        kept.set(node, isMatch ? children : found);
        return isMatch || !!found.length;
      });
    const nodes = filter(this.nodes());
    return { nodes, childrenOf: (node: T) => kept.get(node) ?? childrenOf(node), open };
  });
  /** What is open while someone searches, which `expanded` does not tell. */
  protected readonly foundOpen = linkedSignal<readonly K[]>(() => this.visible().open);

  private readonly isWanted = signal(false);
  readonly isOpen = computed(() => this.isWanted() && !this.isDisabled());
  /** Until it has faded out. */
  protected readonly isDrawn = linkedSignal<boolean, boolean>({
    source: this.isOpen,
    computation: (isOpen, previous) => isOpen || (previous?.value ?? false),
  });
  protected readonly message = signal('');
  /** The text of the label, which also names the tree. */
  protected readonly labelText = signal<string | null>(null);

  private onChange: (value: V) => void = () => {};
  private onTouched: () => void = () => {};
  /** Stops everything that runs only while it is open. */
  private stop: (() => void) | null = null;
  /** Changes with every opening and closing, so that what waits for an older one can tell. */
  private run = 0;

  constructor() {
    ɵinjectForcedColors();
    afterRenderEffect(() => {
      const isOpen = this.isOpen();
      const isDisabled = this.isDisabled();
      untracked(() => {
        if (isOpen && !this.stop) this.show();
        else if (!isOpen && this.stop) this.hide();
        // Or it would open by itself once it is enabled again.
        if (isDisabled) this.close();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.run++;
      this.stop?.();
    });
  }

  /** Opens the tree, and the nodes around what is chosen. */
  open(): void {
    untracked(() => {
      if (this.isOpen() || this.isDisabled()) return;
      this.message.set('');
      this.query.set('');
      const around = this.values().flatMap((value) => this.places().get(value)?.path ?? []);
      const closed = around.filter((value) => !this.expanded().includes(value));
      if (closed.length) this.expanded.update((open) => [...new Set([...open, ...closed])]);
      this.isWanted.set(true);
    });
  }

  close(): void {
    this.isWanted.set(false);
  }

  focus(options?: FocusOptions): void {
    this.control()!.nativeElement.focus(options);
  }

  writeValue(value: V): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: V) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledByForm.set(isDisabled);
  }

  /** What the tree has changed. */
  protected take(next: readonly K[]): void {
    this.write(next);
    if (!this.multiple()) this.close();
  }

  /** The one that is chosen already changes nothing, but is a choice all the same. */
  protected onChoose({ target }: Event): void {
    const item = (target as Element).closest('[role=treeitem]');
    if (!this.multiple() && item?.ariaSelected === 'true') this.close();
  }

  private write(values: readonly K[]): void {
    const value = (this.multiple() ? values : (values[0] ?? null)) as V;
    this.value.set(value);
    // Remembers the label now: what listens to the change may take the node away.
    this.chosen();
    this.onChange(value);
  }

  protected clear(): void {
    this.focus();
    this.write(this.chosen().flatMap(({ value, isDisabled }) => (isDisabled ? [value] : [])));
  }

  protected remove({ value, label }: Choice<K>, index: number): void {
    // Before the chip goes, or focus would be lost with it.
    const buttons = this.dismissButtons().map(({ nativeElement }) => nativeElement);
    const next = (buttons[index + 1] ?? buttons[index - 1]) as HTMLButtonElement | undefined;
    if (next && !next.disabled) next.focus();
    else this.focus();
    this.write(this.values().filter((other) => !Object.is(other, value)));
    this.message.set(this.labels.removed(label));
  }

  /** Beside the button it would lose focus, and Safari does not focus one that is pressed. */
  protected onPress(event: Event): void {
    if ((event.target as Element).closest('.chip-dismiss')) return;
    event.preventDefault();
    if (!this.isDisabled()) this.focus();
  }

  /** From the field to the tree and back, and otherwise out. */
  protected onTab(event: Event): void {
    const isInField = event.target === this.searchField()?.nativeElement;
    const { shiftKey } = event as KeyboardEvent;
    if (this.search() && isInField !== shiftKey && this.tree()) return;
    // The browser goes on from the control, and not back into the tree.
    this.focus();
    this.menu().nativeElement.inert = true;
    this.close();
  }

  protected focusTree(): void {
    const tree = this.tree()?.nativeElement;
    const find = (selector: string) => tree?.querySelector<HTMLElement>(selector);
    (find('[aria-selected="true"]') ?? find('[tabindex="0"]'))?.focus();
  }

  protected onFocusOut({ relatedTarget }: FocusEvent): void {
    // Switching to another window also takes focus away, but the page still remembers it.
    const target = (relatedTarget as Node | null) ?? this.document.activeElement;
    if (this.host.contains(target)) return;
    // A press on something in the menu that takes no focus.
    if (!relatedTarget && this.isOpen()) return;
    this.close();
    this.onTouched();
  }

  private show(): void {
    this.run++;
    const { labels } = this.control()!.nativeElement as HTMLButtonElement;
    this.labelText.set(labels[0]?.textContent?.trim() || null);
    const element = this.menu().nativeElement;
    const anchor = (this.box() ?? this.control()!).nativeElement;
    const isSheet = this.isSmall();
    const fit = () => (element.style.minWidth = isSheet ? '' : `${anchor.offsetWidth}px`);
    element.inert = false;
    element.style.display = '';
    element.classList.add('show');
    fit();
    this.stop = ɵopenPopup({
      anchor,
      element,
      stack: this.stack,
      placement: () => this.placement() ?? this.config.placement ?? 'bottom-start',
      gap: 2,
      isSheet,
      onPlaced: fit,
      onEscape: () => this.close(),
      onPressOutside: ({ target }) => {
        if (!this.host.contains(target as Node)) this.close();
      },
    });
    this.enter(this.run, 3);
  }

  /** Moves the focus in. The tree needs a few drawings until what is chosen is there. */
  private enter(run: number, tries: number): void {
    const enter = () => {
      if (run !== this.run) return;
      const field = this.searchField()?.nativeElement;
      if (field) return field.focus({ preventScroll: true });
      const isThere = !!this.menu().nativeElement.querySelector('[aria-selected="true"]');
      const isComing = !isThere && this.values().some((value) => this.places().has(value));
      if (isComing && tries) this.enter(run, tries - 1);
      else this.focusTree();
    };
    afterNextRender(enter, { injector: this.injector });
  }

  private hide(): void {
    const run = ++this.run;
    const element = this.menu().nativeElement;
    this.stop?.();
    this.stop = null;
    if (element.contains(this.document.activeElement)) this.focus();
    const letGo = ɵholdDisplay(element);
    element.classList.remove('show');
    // Nothing in it may be used while it fades out.
    element.inert = true;
    ɵtransitionsEnd(element).then(() => {
      if (run !== this.run) return;
      element.hidePopover();
      letGo();
      this.query.set('');
      // Someone may have opened it again just now, and `show` comes with the next drawing.
      this.isDrawn.set(this.isOpen());
    });
  }
}
