import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  output,
  TemplateRef,
  viewChild,
} from '@angular/core';
import {
  ɵBsInnerField,
  ɵinjectBsConfig,
  ɵinjectForcedColors,
  ɵinjectShortcut,
  ɵnormalize,
} from '@whiteink/ngxb';
import { BsHighlight } from '@whiteink/ngxb/combobox';
import { BsDialog } from '@whiteink/ngxb/dialog';

/** Something that people can find by its name and do. */
export interface BsCommand {
  /** Different for each. */
  id: string;
  label: string;
  /** The heading it stands under. */
  group?: string;
  /** Other words that find it. They are not shown. */
  keywords?: readonly string[];
  /** A short text at the end, such as its own shortcut. */
  hint?: string;
  /** Classes of an icon, such as `bi bi-gear`. */
  iconClass?: string;
  disabled?: boolean;
  /** Called once the palette closes. `(run)` tells of it, too. */
  action?: () => void;
}

export interface BsCommandLabels {
  /** The name of the dialog and of its field. */
  title: string;
  placeholder: string;
  noResults: string;
  loading: string;
  /** Read out while people type. */
  results: (count: number) => string;
}

export interface BsCommandConfig {
  /** Default `Control+K`, which is ⌘K on a Mac. `''` for none. */
  shortcut?: string;
  labels?: Partial<BsCommandLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    command?: BsCommandConfig;
  }
}

const DEFAULT_LABELS: BsCommandLabels = {
  title: 'Commands',
  placeholder: 'What do you want to do?',
  noResults: 'Nothing found',
  loading: 'Loading…',
  results: (count) => (count === 1 ? '1 result' : `${count} results`),
};

const PAGE = 8;

export interface BsCommandItemContext {
  $implicit: BsCommand;
  /** The arrow keys are on it. */
  active: boolean;
  /** What was typed. */
  query: string;
}

/** Draws each command of a palette. */
@Directive({ selector: 'ng-template[bsCommandItem]' })
export class BsCommandItem {
  readonly template = inject<TemplateRef<BsCommandItemContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsCommandItem,
    context: unknown,
  ): context is BsCommandItemContext {
    return true;
  }
}

let lastId = 0;

/** A palette of commands: people press a shortcut, type a few letters, and press Enter. */
@Component({
  selector: 'bs-command',
  exportAs: 'bsCommand',
  imports: [ɵBsInnerField, BsDialog, BsHighlight, NgTemplateOutlet],
  templateUrl: './command.html',
  styleUrl: './command.css',
})
export class BsCommandPalette {
  readonly commands = input.required<readonly BsCommand[]>();
  readonly open = model(false);
  /** What was typed. Empty again once it is closed. */
  readonly query = model('');
  /** Such as `Control+K`, which is ⌘K on a Mac. `''` for none. */
  readonly shortcut = input<string>();
  readonly placeholder = input<string>();
  /** More of them are on their way. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The app has searched already, for one on its server. Shows all in the given order. */
  readonly filtered = input(false, { transform: booleanAttribute });
  readonly run = output<BsCommand>();

  private readonly config = ɵinjectBsConfig().command ?? {};
  protected readonly labels = { ...DEFAULT_LABELS, ...this.config.labels };
  private readonly document = inject(DOCUMENT);
  private readonly dialog = viewChild.required<BsDialog, ElementRef<HTMLDialogElement>>(BsDialog, {
    read: ElementRef,
  });
  protected readonly item = contentChild(BsCommandItem);
  protected readonly id = `bs-command-${lastId++}`;
  private readonly keys = ɵinjectShortcut(
    () => this.shortcut() ?? this.config.shortcut ?? 'Control+K',
    (event) => {
      const modals = this.document.querySelectorAll('dialog:modal');
      // Another dialog has made the page behind it unusable.
      if ([...modals].some((modal) => modal !== this.dialog().nativeElement)) return;
      event.preventDefault();
      this.open.update((open) => !open);
    },
  );
  /** For a `<kbd>` on the button that opens it. */
  readonly shortcutLabel = this.keys.label;
  /** For the `aria-keyshortcuts` of that button. */
  readonly ariaShortcut = this.keys.aria;

  /** Also while it fades out. */
  protected readonly isDrawn = linkedSignal<boolean, boolean>({
    source: this.open,
    computation: (open, last) => open || !!last?.value,
  });

  private readonly searchable = computed(() =>
    this.commands().map((command) => ({
      command,
      label: ɵnormalize(command.label),
      text: ɵnormalize([command.label, ...(command.keywords ?? [])].join('\n')),
    })),
  );
  private readonly matches = computed(() => {
    const query = ɵnormalize(this.query().trim());
    if (!query || this.filtered()) return this.commands();
    const words = query.split(/\s+/);
    // Those whose name begins with it come first, then those with it in the name.
    const rank = (label: string) =>
      label.startsWith(query) ? 0 : words.every((word) => label.includes(word)) ? 1 : 2;
    return this.searchable()
      .filter(({ text }) => words.every((word) => text.includes(word)))
      .map(({ command, label }) => ({ command, rank: rank(label) }))
      .sort((a, b) => a.rank - b.rank)
      .map(({ command }) => command);
  });
  protected readonly groups = computed(() => {
    // Those without a heading come first, or they would seem to belong to the one above them.
    const groups = new Map<string, BsCommand[]>([['', []]]);
    for (const command of this.matches()) {
      const name = command.group ?? '';
      groups.set(name, [...(groups.get(name) ?? []), command]);
    }
    let start = 0;
    return [...groups].map(([name, commands]) => {
      const group = { name, commands, start };
      start += commands.length;
      return group;
    });
  });
  /** As they stand in the list. */
  private readonly lines = computed(() => this.groups().flatMap(({ commands }) => commands));
  protected readonly count = computed(() => this.lines().length);
  /** Stays on the same command when others are added, and goes to the first after another query. */
  protected readonly activeIndex = linkedSignal<
    { lines: BsCommand[]; query: string; open: boolean },
    number
  >({
    source: () => ({ lines: this.lines(), query: this.query(), open: this.open() }),
    computation: ({ lines, query, open }, last) => {
      const isSame = open && last?.source.open && query === last.source.query;
      const id = isSame ? last.source.lines[last.value]?.id : undefined;
      const index = lines.findIndex((command) => command.id === id && !command.disabled);
      return index < 0 ? lines.findIndex(({ disabled }) => !disabled) : index;
    },
  });
  protected readonly activeId = computed(() =>
    this.activeIndex() < 0 ? null : `${this.id}-${this.activeIndex()}`,
  );
  protected readonly status = computed(() => {
    if (!this.open()) return '';
    const count = this.count();
    if (this.loading()) return this.labels.loading;
    if (!count) return this.labels.noResults;
    return this.query().trim() ? this.labels.results(count) : '';
  });

  constructor() {
    ɵinjectForcedColors();
    afterRenderEffect(() => {
      const id = this.isDrawn() && this.activeId();
      if (id) this.document.getElementById(id)?.scrollIntoView({ block: 'nearest' });
    });
  }

  protected onHidden(): void {
    this.isDrawn.set(false);
    this.query.set('');
  }

  protected onInput(event: Event): void {
    if (!(event as InputEvent).isComposing) {
      this.query.set((event.target as HTMLInputElement).value);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Safari ends the composing before this event, and then only the old key code tells.
    if (event.isComposing || event.keyCode === 229) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const moves: Record<string, number> = {
      ArrowDown: 1,
      ArrowUp: -1,
      PageDown: PAGE,
      PageUp: -PAGE,
    };
    if (event.key in moves) this.move(moves[event.key]);
    else if (event.key === 'Enter') this.choose(this.lines()[this.activeIndex()]);
    else return;
    event.preventDefault();
  }

  /** One step goes round, a page stops at the ends. Those that cannot be used are passed over. */
  private move(by: number): void {
    const lines = this.lines();
    const usable = lines.flatMap(({ disabled }, index) => (disabled ? [] : [index]));
    if (!usable.length) return;
    const at = usable.indexOf(this.activeIndex()) + by;
    const { length } = usable;
    const next =
      Math.abs(by) === 1 ? (at + length) % length : Math.min(Math.max(at, 0), length - 1);
    this.activeIndex.set(usable[next]);
  }

  protected choose(command: BsCommand | undefined): void {
    if (!command || command.disabled || !this.open()) return;
    this.open.set(false);
    this.run.emit(command);
    command.action?.();
  }
}
