import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  forwardRef,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
} from '@angular/forms';
import {
  ɵBsTablePicker,
  ɵBsToolIcon,
  ɵBsTools,
  ɵcountCharacters,
  ɵcountText,
  ɵfitsShortcut,
  ɵinjectBsConfig,
  ɵisApple,
  ɵlisten,
  ɵonFormReset,
  ɵreadShortcut,
  ɵTOOL_ICONS,
  ɵwriteShortcut,
} from '@whiteink/ngxb';
import { BsUploadFile, ɵBsUploadRows, ɵEditorBase } from '@whiteink/ngxb/file-upload';
import { BsMenu, BsMenuRadio, BsMenuRadioGroup, BsMenuToggle } from '@whiteink/ngxb/menu';
import { BsPopover } from '@whiteink/ngxb/popover';
import { change, continueList, format, FormatOptions, indent, linkTo, TextState } from './actions';
import { TextHistory } from './history';
import { EDITOR_LABELS } from './labels';
import { BsMarkdown } from './markdown';
import { BsMarkdownTools } from './slots';
import type {
  BsMarkdownDir,
  BsMarkdownEditorLabels,
  BsMarkdownHtml,
  BsMarkdownMode,
  BsMarkdownTool,
  BsMarkdownToolbar,
} from './types';

const TOOLBARS: Record<'minimal' | 'full', BsMarkdownTool[][]> = {
  minimal: [['bold', 'italic', 'link'], ['bulletList', 'orderedList'], ['mode']],
  full: [
    ['undo', 'redo'],
    ['heading', 'bold', 'italic', 'strike', 'code'],
    ['bulletList', 'orderedList', 'taskList'],
    ['quote', 'codeBlock', 'link', 'image', 'table', 'rule'],
    ['dir'],
    ['mode', 'fullscreen'],
  ],
};
/** The first is shown to people. */
const KEYS: Partial<Record<BsMarkdownTool, string[]>> = {
  bold: ['Control+B'],
  italic: ['Control+I'],
  link: ['Control+K'],
  undo: ['Control+Z'],
  redo: ['Control+Shift+Z', 'Control+Y'],
  fullscreen: ['Control+Shift+F'],
};
/** Narrower than this, two panes are too narrow to read. As in the styles. */
const NARROW = 640;
const PAUSE = 150;

let count = 0;

/** As a `<textarea>` gives it back. */
const normalize = (text: string | null) => (text ?? '').replace(/\r\n?/g, '\n');

/** Stands in the text as the address of a file that is on its way. */
const addressOf = (id: string) => new RegExp(`${id}(?!\\d)`);
/** The same with the link or picture around it. */
const signOf = (id: string) =>
  new RegExp(`(?:!?\\[(?:\\\\.|[^\\]\\\\\\n])*\\]\\()?${id}(?!\\d)\\)?`);

/**
 * A field to write Markdown in, with a toolbar and a preview. Its value is the text. Works in every
 * kind of form.
 */
@Component({
  selector: 'bs-markdown-editor',
  exportAs: 'bsMarkdownEditor',
  imports: [
    BsMarkdown,
    BsMenu,
    BsMenuRadio,
    BsMenuRadioGroup,
    BsMenuToggle,
    BsPopover,
    NgTemplateOutlet,
    ɵBsTablePicker,
    ɵBsToolIcon,
    ɵBsTools,
    ɵBsUploadRows,
  ],
  templateUrl: './editor.html',
  styleUrl: './editor.css',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsMarkdownEditor), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BsMarkdownEditor), multi: true },
  ],
})
export class BsMarkdownEditor<R = unknown> extends ɵEditorBase<R> {
  readonly value = model('');
  /** In a narrow place, `'split'` shows only one of the two, with buttons for both. */
  readonly mode = model<BsMarkdownMode>('write');
  /** Of the text, and of the preview. */
  readonly dir = model<BsMarkdownDir>('auto');

  protected readonly config = ɵinjectBsConfig().markdown?.editor ?? {};
  readonly toolbar = input<BsMarkdownToolbar | false>(this.config.toolbar ?? 'full');
  /** Side by side, the two scroll together. */
  readonly syncScroll = input(true, { transform: booleanAttribute });
  /** Grows with the text, up to `maxHeight`. */
  readonly autoResize = input(false, { transform: booleanAttribute });
  /** For the preview: what happens to HTML in the text. */
  readonly html = input<BsMarkdownHtml>('escape');
  /** As the attribute of an input: `image/*`, `.pdf`. What is no picture becomes a link. */
  readonly accept = input('image/*');

  protected readonly labels: BsMarkdownEditorLabels = {
    ...EDITOR_LABELS,
    ...this.config.labels,
    tools: { ...EDITOR_LABELS.tools, ...this.config.labels?.tools },
    modes: { ...EDITOR_LABELS.modes, ...this.config.labels?.modes },
    dirs: { ...EDITOR_LABELS.dirs, ...this.config.labels?.dirs },
  };
  protected readonly icons = ɵTOOL_ICONS;
  protected readonly dirIcons = { auto: 'dirAuto', ltr: 'dirLtr', rtl: 'dirRtl' };
  protected readonly dirs: BsMarkdownDir[] = ['auto', 'ltr', 'rtl'];
  protected readonly levels = [1, 2, 3, 4, 5, 6, 0];
  protected readonly hintId = `bs-markdown-editor-hint-${++count}`;
  protected readonly tools = contentChild(BsMarkdownTools);
  protected readonly groups = computed(() => {
    const toolbar = this.toolbar();
    return typeof toolbar === 'string' ? TOOLBARS[toolbar] : toolbar;
  });
  protected readonly describedBy = computed(() =>
    [this.ariaDescribedby(), this.hintId].filter(Boolean).join(' '),
  );

  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');
  private readonly panes = viewChild.required<ElementRef<HTMLElement>>('panes');
  private readonly previewPane = viewChild<ElementRef<HTMLElement>>('preview');
  private readonly bar = viewChild(ɵBsTools);
  protected readonly preview = computed(() => this.previewPane()?.nativeElement);
  /** What stands in the field. In place of a file that is on its way, it has a sign. */
  protected readonly text = linkedSignal<string, string>({
    source: () => normalize(this.value()),
    computation: (value, last) =>
      last && this.withoutSigns(last.value) === value ? last.value : value,
  });
  private readonly history = new TextHistory({ text: '', start: 0, end: 0 });
  /** While somebody types, the preview and the numbers wait, and this is the text that they show. */
  private readonly held = signal<string | null>(null);
  protected readonly settled = computed(() => this.withoutSigns(this.held() ?? this.text()));
  private timer: ReturnType<typeof setTimeout> | undefined;

  protected readonly counts = computed(() => ɵcountText(this.settled(), this.locale));
  protected readonly isOver = computed(
    () => this.counts().characters > (this.maxLength() ?? Infinity),
  );
  protected readonly caret = signal(0);
  protected readonly place = computed(() => {
    const before = this.text().slice(0, this.caret());
    const line = before.lastIndexOf('\n') + 1;
    return { line: before.split('\n').length, column: before.length - line + 1 };
  });

  /** Known in the browser only. */
  private readonly isNarrow = signal(false);
  protected readonly modes = computed<BsMarkdownMode[]>(() =>
    this.isNarrow() ? ['write', 'preview'] : ['write', 'split', 'preview'],
  );
  /** What is really shown. */
  protected readonly view = computed(() =>
    this.mode() === 'split' && this.isNarrow() ? 'write' : this.mode(),
  );
  protected readonly canWrite = computed(
    () => !this.isDisabled() && !this.readonly() && this.view() !== 'preview',
  );

  /** The names of keys are those of the machine, which a server does not know. */
  private readonly isApple = signal(false);
  private readonly keys = computed(() =>
    Object.entries(KEYS).map(([tool, shortcuts]) => ({
      tool: tool as Exclude<BsMarkdownTool, 'dir' | 'mode'>,
      shortcuts: shortcuts.map((keys) => ɵreadShortcut(keys, this.isApple())),
    })),
  );
  /** While the editor fills the window, a `<label>` outside of it names nothing. */
  protected readonly labelText = signal<string | null>(null);
  /** After Escape, Tab leaves the field also in a list. */
  private isLeaving = false;
  private isComposing = false;
  /** Waits until a method of input is done. */
  private readonly afterComposing: (() => void)[] = [];
  /** The pane that the other one follows. */
  private leader: Element | null = null;

  constructor() {
    super();
    ɵonFormReset(() => (this.field().nativeElement.value = this.text()));
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));

    afterRenderEffect((onCleanup) => {
      this.isApple.set(ɵisApple(this.document.defaultView!));
      onCleanup(ɵlisten(this.document, ['selectionchange'], () => this.readCaret()));
      // The browser of unit tests has none.
      if (typeof ResizeObserver === 'undefined') return;
      const { nativeElement: panes } = this.panes();
      const observer = new ResizeObserver(
        // Hidden, it has no size.
        () => panes.offsetWidth && this.isNarrow.set(panes.offsetWidth < NARROW),
      );
      observer.observe(panes);
      onCleanup(() => observer.disconnect());
    });
    afterRenderEffect((onCleanup) => {
      if (!this.fullscreen()) return;
      const { labels } = this.field().nativeElement;
      this.labelText.set(
        [...labels].map(({ textContent }) => textContent.trim()).join(' ') || null,
      );
      onCleanup(() => this.labelText.set(null));
    });
    // Whoever takes the sign of a file out of the text wants no file.
    effect(() => {
      const text = this.text();
      for (const { id } of untracked(this.uploads))
        if (!signOf(id).test(text)) untracked(() => this.cancelUpload(id));
    });
    // Not every browser has `field-sizing`.
    afterRenderEffect(() => {
      const { nativeElement: field } = this.field();
      this.text();
      const isGrowing = this.autoResize() && this.view() !== 'preview' && !this.fullscreen();
      if ('fieldSizing' in (field.style as object)) return;
      field.style.blockSize = '';
      if (isGrowing) field.style.blockSize = `${field.scrollHeight}px`;
    });
  }

  protected lengthOf(value: string): number {
    return ɵcountCharacters(value);
  }

  focus(): void {
    this.field().nativeElement.focus();
  }

  /** Does what a button does. */
  run(tool: Exclude<BsMarkdownTool, 'dir' | 'mode'>, options?: FormatOptions): void {
    if (!this.can(tool)) return;
    if (tool === 'fullscreen') return this.fullscreen.update((isOn) => !isOn);
    if (tool === 'undo') return this.undo();
    if (tool === 'redo') return this.redo();
    if (tool === 'image' && this.uploadFn()) return this.browse();
    this.apply(format(this.read(), tool, options));
  }

  undo(): void {
    if (this.can('undo')) this.show(this.history.undo());
  }

  redo(): void {
    if (this.can('redo')) this.show(this.history.redo());
  }

  /** Puts a text where the caret is, in place of what is selected. */
  insert(added: string): void {
    if (!this.canWrite()) return;
    const { text, start, end } = this.read();
    const at = start + added.length;
    this.apply({ text: text.slice(0, start) + added + text.slice(end), start: at, end: at });
  }

  protected can(tool: BsMarkdownTool): boolean {
    if (tool === 'fullscreen') return true;
    if (!this.canWrite()) return false;
    if (tool !== 'undo' && tool !== 'redo') return true;
    const isKnown = this.history.has(this.text());
    return isKnown && (tool === 'undo' ? this.history.canUndo() : this.history.canRedo());
  }

  protected setMode(mode: BsMarkdownMode): void {
    this.mode.set(mode);
  }

  protected titleOf(tool: BsMarkdownTool): string {
    const keys = this.keys().find((shortcut) => shortcut.tool === tool)?.shortcuts[0];
    const label = this.labels.tools[tool];
    return keys ? `${label} (${ɵwriteShortcut(keys, this.isApple())})` : label;
  }

  protected keysOf(tool: BsMarkdownTool): string | null {
    const keys = this.keys().find((shortcut) => shortcut.tool === tool)?.shortcuts[0];
    return keys?.join('+') ?? null;
  }

  protected onBeforeInput(event: Event): void {
    const { inputType } = event as InputEvent;
    // From the menu of the browser, or a gesture. Its own history knows nothing of the buttons.
    if (inputType === 'historyUndo' || inputType === 'historyRedo') {
      event.preventDefault();
      this.run(inputType === 'historyUndo' ? 'undo' : 'redo');
      return;
    }
    this.history.see(this.read());
  }

  protected onInput(): void {
    // Some browsers have keys or a menu for the direction, and tell in this way.
    const dir = this.field().nativeElement.dir as BsMarkdownDir;
    if (dir !== this.dir()) this.dir.set(dir);
    const state = this.read();
    this.history.push(state, Date.now());
    this.held.update((held) => held ?? this.text());
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.held.set(null), PAUSE);
    this.setText(state.text);
  }

  protected onKeyup(): void {
    const dir = this.directionKeys.release();
    if (dir && !this.isApple()) this.dir.set(dir);
  }

  protected onKeydown(event: KeyboardEvent): void {
    this.directionKeys.press(event);
    // Safari ends the composing before this event, and then only the old key code tells.
    if (event.isComposing || event.keyCode === 229) return;
    const wasLeaving = this.isLeaving;
    // Shift alone is the beginning of Shift+Tab.
    if (event.key !== 'Shift') this.isLeaving = event.key === 'Escape';
    if (event.altKey && event.key === 'F10') {
      event.preventDefault();
      this.bar()?.focus();
      return;
    }
    const found = this.keys().find(({ shortcuts }) =>
      shortcuts.some((keys) => ɵfitsShortcut(event, keys)),
    );
    if (found) {
      event.preventDefault();
      this.run(found.tool);
      return;
    }
    if (!this.canWrite() || event.ctrlKey || event.metaKey || event.altKey) return;
    let state: TextState | null = null;
    if (event.key === 'Enter' && !event.shiftKey) state = continueList(this.read());
    if (event.key === 'Tab' && !wasLeaving) state = indent(this.read(), event.shiftKey);
    if (!state) return;
    event.preventDefault();
    this.apply(state);
  }

  protected onPaste(event: ClipboardEvent): void {
    if (!this.canWrite()) return;
    const files = this.uploadFn() ? this.copiedFiles(event.clipboardData) : [];
    if (files.length) {
      event.preventDefault();
      this.upload(files);
      return;
    }
    const state = linkTo(this.read(), event.clipboardData?.getData('text/plain') ?? '');
    if (!state) return;
    event.preventDefault();
    this.apply(state);
  }

  /** Scrolls the other pane as far, in its own measure. */
  protected follow(from: Element, to: Element | undefined): void {
    if (this.leader && this.leader !== from) {
      this.leader = null;
      return;
    }
    if (!to || !this.syncScroll() || this.view() !== 'split') return;
    const ratio = from.scrollTop / (from.scrollHeight - from.clientHeight || 1);
    const top = Math.round(ratio * (to.scrollHeight - to.clientHeight));
    if (Math.abs(to.scrollTop - top) < 1) return;
    this.leader = from;
    to.scrollTop = top;
  }

  protected focusPicker(): void {
    this.host.querySelector<HTMLElement>('bs-table-picker input')?.focus();
  }

  private read(): TextState {
    const { value: text, selectionStart: start, selectionEnd: end } = this.field().nativeElement;
    return { text, start, end };
  }

  private readCaret(): void {
    const { nativeElement: field } = this.field();
    if (this.document.activeElement === field) this.caret.set(field.selectionEnd);
  }

  protected hold(files: readonly BsUploadFile<R>[]): void {
    this.insert(
      files
        .map(({ id, name, type }) => {
          const label = name.replace(/[\\[\]]/g, '\\$&');
          return `${type.startsWith('image/') ? '!' : ''}[${label}](${id})`;
        })
        .join('\n'),
    );
  }

  protected finish({ id }: BsUploadFile<R>, url: string): void {
    // These would end the address, or the link.
    const address = url.replace(/[\s()<>]/g, (sign) => `%${sign.charCodeAt(0).toString(16)}`);
    this.amend(addressOf(id), address);
  }

  protected letGo({ id }: BsUploadFile<R>): void {
    this.amend(signOf(id), '');
  }

  /** Changes what the editor itself has written, in every step that can be undone, too. */
  private amend(what: RegExp, by: string): void {
    const swap = (state: TextState) => {
      const found = what.exec(state.text);
      if (!found) return state;
      const [{ length }] = found;
      return change(state, [{ from: found.index, to: found.index + length, text: by }]);
    };
    this.history.change(swap);
    const { nativeElement: field } = this.field();
    // A text from the app is on its way into the field.
    if (field.value !== this.text()) return;
    const state = swap(this.read());
    if (state.text === field.value) return;
    const { scrollTop } = field;
    field.value = state.text;
    // Safari would move the focus.
    if (this.document.activeElement === field) field.setSelectionRange(state.start, state.end);
    field.scrollTop = scrollTop;
    this.setText(state.text);
  }

  /** What a form gets: nothing of files that are not there yet. */
  private withoutSigns(text: string): string {
    return untracked(this.uploads).reduce((left, { id }) => left.replace(signOf(id), ''), text);
  }

  protected override whenIdle(run: () => void): void {
    if (this.isComposing) this.afterComposing.push(run);
    else run();
  }

  protected onCompose(isComposing: boolean): void {
    this.isComposing = isComposing;
    if (!isComposing) for (const run of this.afterComposing.splice(0)) run();
  }

  /** A change that is not from typing. */
  private apply(state: TextState): void {
    this.history.see(this.read());
    this.history.push(state);
    this.show(state);
  }

  private show(state: TextState | null): void {
    if (!state) return;
    const { nativeElement: field } = this.field();
    field.value = state.text;
    field.focus();
    field.setSelectionRange(state.start, state.end);
    this.caret.set(state.end);
    this.setText(state.text);
  }

  private setText(text: string): void {
    if (text === this.text()) return;
    this.text.set(text);
    const value = this.withoutSigns(text);
    if (value !== normalize(this.value())) this.write(value);
  }
}
