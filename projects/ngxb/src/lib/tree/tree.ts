import { ɵBsInnerField } from '@whiteink/ngxb';
import { NgTemplateOutlet } from '@angular/common';
import { Tree, TreeItem, TreeItemGroup } from '@angular/aria/tree';
import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
  untracked,
} from '@angular/core';
import { ɵELEMENT_DIRECTIONALITY } from '@whiteink/ngxb/aria';

export interface BsTreeNodeContext<T> {
  $implicit: T;
  /** 1 for the nodes at the top. */
  level: number;
  expanded: boolean;
  selected: boolean;
  /** Its children are on their way. */
  loading: boolean;
}

/** Draws each node of a tree. Pass the nodes to it for the type of `$implicit`. */
@Directive({ selector: 'ng-template[bsTreeNode]' })
export class BsTreeNode<T = unknown> {
  readonly bsTreeNode = input<readonly T[] | ''>('');
  readonly template = inject<TemplateRef<BsTreeNodeContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _: BsTreeNode<T>,
    context: unknown,
  ): context is BsTreeNodeContext<T> {
    return true;
  }
}

/** Things inside other things, to open, close and choose. */
@Component({
  selector: 'bs-tree',
  imports: [ɵBsInnerField, NgTemplateOutlet, TreeItem, TreeItemGroup],
  hostDirectives: [
    {
      directive: Tree,
      inputs: ['id', 'multi: multiple', 'disabled', 'softDisabled', 'wrap', 'typeaheadDelay'],
    },
  ],
  providers: [ɵELEMENT_DIRECTIONALITY],
  host: { '(click)': 'take()', '(keydown)': 'take()' },
  template: `
    <ng-template #rows let-nodes="nodes" let-parent="parent" let-level="level">
      @for (node of nodes; track nodeValue()(node)) {
        @let isExpanded = isOpen(node);
        @let isSelected = value().includes(nodeValue()(node));
        @let isLoading = loaded().get(node) === 'loading';
        @let children = childrenOf(node);
        <div
          class="item"
          ngTreeItem
          #item="ngTreeItem"
          [parent]="parent"
          [value]="nodeValue()(node)"
          [label]="nodeLabel()(node)"
          [disabled]="nodeDisabled()(node)"
          [expanded]="isExpanded"
          (expandedChange)="onExpandedChange(item, node, $event)"
          (click)="isRowPressed = aria.multi()"
          [attr.aria-busy]="isLoading || null"
          [style.--level]="level - 1"
        >
          @if (isLoading) {
            <span class="toggle"><span class="spinner-border spinner-sm"></span></span>
          } @else {
            <span
              class="toggle"
              [class.chevron]="children"
              (click)="children && toggle(item, $event)"
            ></span>
          }
          @if (checkboxes()) {
            <!-- In no form, which would untick it when it is reset. -->
            <input
              bsInnerField
              type="checkbox"
              form=""
              class="check"
              tabindex="-1"
              aria-hidden="true"
              [checked]="isSelected"
              [disabled]="nodeDisabled()(node) || aria.disabled()"
            />
          }
          @if (nodeTemplate(); as custom) {
            <ng-container
              [ngTemplateOutlet]="custom.template"
              [ngTemplateOutletContext]="{
                $implicit: node,
                level,
                expanded: isExpanded,
                selected: isSelected,
                loading: isLoading,
              }"
            />
          } @else {
            {{ nodeLabel()(node) }}
          }
        </div>
        @if (children) {
          <div role="group">
            <ng-template ngTreeItemGroup [ownedBy]="item" #group="ngTreeItemGroup">
              <ng-container
                [ngTemplateOutlet]="rows"
                [ngTemplateOutletContext]="{ nodes: children, parent: group, level: level + 1 }"
              />
            </ng-template>
          </div>
        }
      }
    </ng-template>
    <ng-container
      [ngTemplateOutlet]="rows"
      [ngTemplateOutletContext]="{ nodes: nodes(), parent: aria, level: 1 }"
    />
  `,
  styles: `
    :host {
      display: block;
    }
    .item {
      display: flex;
      gap: 0.5rem;
      align-items: center;
      padding-block: 0.25rem;
      padding-inline: calc(0.5rem + var(--level) * 1.5rem) 0.5rem;
      cursor: pointer;
      border-radius: var(--bs-radius-5);
    }
    .item:hover {
      background-color: var(--bs-bg-1);
    }
    .item[aria-selected='true'] {
      color: var(--bs-primary-fg-emphasis);
      background-color: var(--bs-primary-bg-subtle);
    }
    .item:focus-visible {
      outline: var(--bs-focus-ring);
      outline-offset: calc(-1 * var(--bs-focus-ring-width));
    }
    .item[aria-disabled='true'],
    :host([aria-disabled='true']) .item {
      cursor: default;
      opacity: var(--bs-control-disabled-opacity);
    }
    .check {
      pointer-events: none;
    }
    .toggle {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      inline-size: 1rem;
      block-size: 1rem;
    }
    .chevron {
      background-color: currentcolor;
      mask: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path fill='none' stroke='black' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m6 4 4 4-4 4'/></svg>")
        center / contain no-repeat;
      transition: rotate 0.15s;
    }
    .chevron:dir(rtl) {
      scale: -1 1;
    }
    .item[aria-expanded='true'] .chevron {
      rotate: 90deg;
    }
    .item[aria-expanded='true'] .chevron:dir(rtl) {
      rotate: -90deg;
    }
    @media (forced-colors: active) {
      .chevron {
        background-color: CanvasText;
      }
      .item[aria-selected='true'] {
        color: HighlightText;
        background-color: Highlight;
        /* Or the browser puts a plate behind the text. */
        forced-color-adjust: none;
      }
      .item[aria-selected='true']:focus-visible {
        outline-color: HighlightText;
      }
      .item[aria-selected='true'] .chevron {
        background-color: currentcolor;
      }
      .item[aria-selected='true'] .check {
        forced-color-adjust: auto;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .chevron {
        transition: none;
      }
    }
  `,
})
export class BsTree<T, V = T> {
  readonly nodes = input<readonly T[]>([]);
  readonly nodeLabel = input<(node: T) => string>(String);
  /** What stands for a node in `value` and `expanded`. Compared by identity. */
  readonly nodeValue = input<(node: T) => V>((node) => node as unknown as V);
  readonly nodeDisabled = input<(node: T) => boolean>(() => false);
  /** The children of a node, if they are there already. */
  readonly nodeChildren = input<(node: T) => readonly T[] | null | undefined>(() => undefined);
  /** Gets the children of a node that has none yet, when it first opens. */
  readonly loadChildren = input<(node: T) => readonly T[] | Promise<readonly T[]>>();
  /** Whether there is something to load. Otherwise only the first try tells. */
  readonly hasChildren = input<(node: T) => boolean>(() => true);
  /** Draws a check box in front of each node. */
  readonly checkboxes = input(false, { transform: booleanAttribute });
  /** The chosen nodes. */
  readonly value = model<readonly V[]>([]);
  /** The open nodes. */
  readonly expanded = model<readonly V[]>([]);
  /** The children could not be loaded. Opening the node tries again. */
  readonly loadError = output<{ node: T; error: unknown }>();

  protected readonly aria = inject<Tree<V>>(Tree);
  protected readonly nodeTemplate = contentChild<BsTreeNode<T>>(BsTreeNode);
  protected readonly loaded = signal<ReadonlyMap<T, readonly T[] | 'loading'>>(new Map());
  /** With several to choose, a press on a row only chooses, and one on the arrow only opens. */
  protected isRowPressed = false;
  private readonly open = computed(() => new Set(this.expanded()));
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => this.aria.value.set([...this.value()]));
    effect(() => this.loadOpen(this.nodes()));
  }

  protected isOpen(node: T): boolean {
    return this.open().has(this.nodeValue()(node));
  }

  /** `undefined` when it cannot open. */
  protected childrenOf(node: T): readonly T[] | undefined {
    const loaded = this.loaded().get(node);
    const children = this.nodeChildren()(node) ?? (loaded === 'loading' ? [] : loaded);
    if (children?.length || loaded === 'loading') return children!;
    return !children && this.loadChildren() && this.hasChildren()(node) ? [] : undefined;
  }

  /** Opens without choosing. */
  protected toggle(item: TreeItem<V>, event: Event): void {
    event.stopPropagation();
    if (!item.disabled() && !this.aria.disabled()) item.expanded.set(!item.expanded());
  }

  protected onExpandedChange(item: TreeItem<V>, node: T, isOpen: boolean): void {
    if (isOpen === this.isOpen(node)) return;
    if (this.isRowPressed) item.expanded.set(!isOpen);
    else this.setOpen(node, isOpen);
  }

  /** Takes over what a click or a key has just changed. */
  protected take(): void {
    this.isRowPressed = false;
    const next = this.aria.value();
    const value = this.value();
    if (next.length === value.length && next.every((one, index) => one === value[index])) return;
    this.value.set(next);
  }

  private setOpen(node: T, isOpen: boolean): void {
    const value = this.nodeValue()(node);
    this.expanded.update((open) => {
      const others = open.filter((other) => other !== value);
      return isOpen ? [...others, value] : others;
    });
  }

  /** Loads what is open, however it came to be so. */
  private loadOpen(nodes: readonly T[]): void {
    for (const node of nodes) {
      const children = this.isOpen(node) && this.childrenOf(node);
      if (!children) continue;
      if (children.length) this.loadOpen(children);
      else if (!this.loaded().has(node)) untracked(() => this.load(node));
    }
  }

  private async load(node: T): Promise<void> {
    const keep = (children?: readonly T[] | 'loading') =>
      this.loaded.update((loaded) => {
        const next = new Map(loaded);
        if (children) next.set(node, children);
        else next.delete(node);
        return next;
      });
    keep('loading');
    try {
      // It has to be drawn as open first, or it would stay so if this fails at once.
      await null;
      keep(await this.loadChildren()!(node));
    } catch (error) {
      if (this.destroyRef.destroyed) return;
      this.setOpen(node, false);
      keep();
      this.loadError.emit({ node, error });
    }
  }
}
