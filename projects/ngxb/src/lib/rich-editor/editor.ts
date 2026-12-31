import { NgTemplateOutlet } from '@angular/common';
import {
  afterEveryRender,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NG_VALIDATORS, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  ɵBsInnerField,
  ɵBsTablePicker,
  ɵBsToolIcon,
  ɵBsTools,
  ɵcountCharacters,
  ɵcountText,
  ɵinjectBsConfig,
  ɵisSafeImage,
  ɵisSafeLink,
  ɵlisten,
  ɵonFormReset,
  ɵTOOL_ICONS,
} from '@whiteink/ngxb';
import { BsUploadFile, ɵBsUploadRows, ɵEditorBase } from '@whiteink/ngxb/file-upload';
import { BsMenu, BsMenuRadio, BsMenuRadioGroup, BsMenuToggle } from '@whiteink/ngxb/menu';
import { BsPopover } from '@whiteink/ngxb/popover';
import type { Node, Slice } from 'prosemirror-model';
import { EditorState, Selection, TextSelection, Transaction } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import {
  activeValue,
  commandOf,
  dirAt,
  imageAt,
  insertFile,
  linkAt,
  placeForImage,
  setImage,
  setLink,
} from './commands';
import { Float } from './float';
import { parseHtml, prettify, roughTextOf, sliceOf, textOf, toHtml } from './html';
import { ImageForm, Picture } from './image-form';
import { ImageView } from './image-view';
import { COLORS, HIGHLIGHTS, LABELS, LANGUAGES } from './labels';
import { Link, LinkForm } from './link-form';
import { cleanPasted, fileOf } from './paste';
import { dropPlace, holdPlace, placeOf, pluginsOf } from './plugins';
import { createSchema } from './schema';
import { BsRichEditorMedia, BsRichEditorTools, MediaContext } from './slots';
import { Surface } from './surface';
import { TABLE_ACTIONS, tableSize } from './tables';
import type {
  BsRichEditorAsset,
  BsRichEditorColor,
  BsRichEditorDir,
  BsRichEditorLabels,
  BsRichEditorMode,
  BsRichEditorNode,
  BsRichEditorPreset,
  BsRichEditorTableAction,
  BsRichEditorTool,
  BsRichEditorToolbar,
} from './types';

const DIRECTIONS = ['dirLtr', 'dirRtl', 'dirAuto'] as const;
const ALIGNS = ['alignStart', 'alignCenter', 'alignEnd', 'alignJustify'] as const;
const TOOLBARS: Record<BsRichEditorPreset, readonly (readonly BsRichEditorTool[])[]> = {
  minimal: [
    ['undo', 'redo'],
    ['bold', 'italic', 'link'],
    ['bulletList', 'orderedList'],
    DIRECTIONS,
  ],
  standard: [
    ['undo', 'redo'],
    ['heading', 'bold', 'italic', 'underline', 'strike', 'code'],
    ALIGNS,
    ['bulletList', 'orderedList', 'quote', 'link', 'image', 'table'],
    DIRECTIONS,
    ['mode'],
  ],
  full: [
    ['undo', 'redo'],
    ['heading', 'bold', 'italic', 'underline', 'strike', 'sub', 'sup', 'code'],
    ['color', 'highlight', 'clear'],
    ALIGNS,
    ['bulletList', 'orderedList', 'taskList', 'indent', 'outdent'],
    ['quote', 'codeBlock', 'rule', 'link', 'image', 'attachment', 'table'],
    DIRECTIONS,
    ['inlineLtr', 'inlineRtl', 'bdi', 'insertMark'],
    ['mode', 'fullscreen'],
  ],
};
/** The first is shown to people. */
const KEYS: Partial<Record<BsRichEditorTool, string[]>> = {
  bold: ['Control+B'],
  italic: ['Control+I'],
  underline: ['Control+U'],
  link: ['Control+K'],
  undo: ['Control+Z'],
  redo: ['Control+Shift+Z', 'Control+Y'],
  fullscreen: ['Control+Shift+F'],
};
/** They do something once, and have no state. */
const ACTIONS: readonly BsRichEditorTool[] = [
  'undo',
  'redo',
  'clear',
  'indent',
  'outdent',
  'rule',
  'link',
  'image',
  'attachment',
];
const PAUSE = 150;
const SELECTION_TOOLS: readonly BsRichEditorTool[] = [
  'bold',
  'italic',
  'code',
  'link',
  'inlineLtr',
  'inlineRtl',
];

interface Choice {
  value: string | number;
  label: string;
  /** As the text would look. */
  class?: string;
}

let count = 0;

/**
 * An editor for texts with headings, lists, links and more, in which every paragraph can have its
 * own direction. Its value is HTML that passes Angular's sanitizer as it is, and nothing for an
 * empty text. Works in every kind of form.
 */
@Component({
  selector: 'bs-rich-editor',
  exportAs: 'bsRichEditor',
  imports: [
    BsMenu,
    BsMenuRadio,
    BsMenuRadioGroup,
    BsMenuToggle,
    BsPopover,
    Float,
    ImageForm,
    LinkForm,
    NgTemplateOutlet,
    Surface,
    ɵBsInnerField,
    ɵBsTablePicker,
    ɵBsToolIcon,
    ɵBsTools,
    ɵBsUploadRows,
  ],
  templateUrl: './editor.html',
  styleUrls: ['../file-upload/editor-base.css', './editor.css'],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsRichEditor), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BsRichEditor), multi: true },
  ],
})
export class BsRichEditor<R = unknown> extends ɵEditorBase<R> {
  readonly value = model('');
  readonly mode = model<BsRichEditorMode>('wysiwyg');
  readonly previewWidth = model<'desktop' | 'mobile'>('desktop');

  protected readonly config = ɵinjectBsConfig().richEditor ?? {};
  readonly toolbar = input<BsRichEditorToolbar | false>(this.config.toolbar ?? 'standard');
  /** Of new paragraphs, and of those that come without one. */
  readonly defaultDir = input<BsRichEditorDir>(this.config.defaultDir ?? 'auto');
  /** Only these stay in a text. Others are taken out of it. */
  readonly colors = input<readonly BsRichEditorColor[]>(this.config.colors ?? COLORS);
  readonly highlights = input<readonly BsRichEditorColor[]>(this.config.highlights ?? HIGHLIGHTS);
  /** A small menu beside selected words. */
  readonly bubbleMenu = input(true, { transform: booleanAttribute });
  /** The direction of each block, beside it. Only for those who write. */
  readonly dirBadges = input(false, { transform: booleanAttribute });
  /** As the attribute of an input: `image/*`, `.pdf`. What is no picture becomes a link. */
  readonly accept = input('');

  protected readonly labels: BsRichEditorLabels = {
    ...LABELS,
    ...this.config.labels,
    tools: { ...LABELS.tools, ...this.config.labels?.tools },
    modes: { ...LABELS.modes, ...this.config.labels?.modes },
    dirs: { ...LABELS.dirs, ...this.config.labels?.dirs },
    dirBadges: { ...LABELS.dirBadges, ...this.config.labels?.dirBadges },
    marks: { ...LABELS.marks, ...this.config.labels?.marks },
    table: { ...LABELS.table, ...this.config.labels?.table },
  };
  protected override readonly shortcuts = KEYS as Record<string, string[]>;
  protected readonly icons = ɵTOOL_ICONS;
  protected readonly modes: BsRichEditorMode[] = ['wysiwyg', 'preview', 'source'];
  protected readonly directed: BsRichEditorTool[] = [
    ...['bulletList', 'quote', 'indent', 'outdent'],
    ...['alignStart', 'alignEnd'],
  ] as BsRichEditorTool[];
  protected readonly tableActions = TABLE_ACTIONS;
  protected readonly selectionTools = SELECTION_TOOLS;
  protected readonly keysId = `bs-rich-editor-keys-${++count}`;
  /** Angular does not know what a template gets. */
  protected readonly toolOf = (name: BsRichEditorTool) => name;
  protected readonly isText = (text: string | null) => !!text;
  protected readonly tools = contentChild(BsRichEditorTools);
  protected readonly groups = computed(() => {
    const toolbar = this.toolbar();
    const groups = typeof toolbar === 'string' ? TOOLBARS[toolbar] : toolbar;
    // Without somebody who sends files, that button could do nothing.
    return groups && !this.uploadFn()
      ? groups.map((group) => group.filter((tool) => tool !== 'attachment'))
      : groups;
  });
  protected readonly menus = computed<Partial<Record<BsRichEditorTool, Choice[]>>>(() => {
    const { labels } = this;
    const colored = (colors: readonly BsRichEditorColor[]) =>
      colors.map(({ label, class: name }) => ({ label, value: name, class: name }));
    return {
      heading: [0, 1, 2, 3, 4, 5, 6].map((level) => ({
        value: level,
        label: labels.heading(level),
      })),
      codeBlock: [{ value: '', label: labels.plainCode }, ...(this.config.languages ?? LANGUAGES)],
      color: [{ value: '', label: labels.noColor }, ...colored(this.colors())],
      highlight: [
        { value: '', label: labels.noColor },
        { value: 'mark', label: labels.plainHighlight, class: 'mark' },
        ...colored(this.highlights()),
      ],
      insertMark: [
        { value: '\u200c', label: labels.marks.zwnj },
        { value: '\u200e', label: labels.marks.lrm },
        { value: '\u200f', label: labels.marks.rlm },
      ],
    };
  });

  private readonly surface = viewChild.required(Surface);
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  private readonly spot = viewChild.required<ElementRef<HTMLElement>>('spot');
  private readonly bar = viewChild(ɵBsTools);

  private readonly schema = computed(() =>
    createSchema({
      colors: this.colors().map((color) => color.class),
      highlights: this.highlights().map((color) => color.class),
    }),
  );
  /** Only in a browser. */
  private view: EditorView | undefined;
  private readonly state = signal<EditorState | null>(null);
  protected readonly isReady = computed(() => !!this.state());
  /** The value that the document stands for. */
  private known: string | null = null;
  protected readonly canWrite = computed(
    () => !this.isDisabled() && !this.readonly() && this.mode() === 'wysiwyg',
  );
  readonly isEmpty = computed(() => !this.value());
  /** Of the paragraph, list, quote or cell that the caret is in. */
  readonly activeDir = computed(() => {
    const state = this.state();
    return state && this.mode() === 'wysiwyg' ? dirAt(state) : null;
  });

  /** While somebody types, the numbers wait. */
  private readonly counted = signal<EditorState | null>(null);
  readonly counts = computed(() => {
    const state = this.counted();
    if (!state) return ɵcountText(roughTextOf(this.value() ?? ''), this.locale);
    const { words } = ɵcountText(textOf(state.doc), this.locale);
    return { words, characters: ɵcountCharacters(textOf(state.doc, '')) };
  });
  protected readonly isOver = computed(
    () => this.counts().characters > (this.maxLength() ?? Infinity),
  );
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** What stands in the field for the HTML. It is only made anew when the value changes elsewhere. */
  protected readonly sourceText = signal('');
  /** Of the `<label>` outside. It reaches a field, and this is none. */
  protected readonly labelText = signal<string | null>(null);

  /** The form that is open. */
  protected readonly asking = signal<'link' | 'image' | null>(null);
  protected readonly link = signal<Link | null>(null);
  protected readonly picture = signal<Picture | null>(null);
  protected readonly media = contentChild(BsRichEditorMedia);
  protected readonly mediaContext: MediaContext = {
    insert: (asset) => this.insertAsset(asset),
    close: () => this.stopAsking(true),
  };
  private readonly hasFocus = signal(false);
  private readonly isPressing = signal(false);
  /** The selection for which somebody has closed the menu. */
  private readonly closedFor = signal<Selection | null>(null);
  private readonly isTouch = signal(false);
  protected readonly menuPlacement = signal<'top' | 'bottom'>('top');
  protected readonly isSelecting = computed(() => {
    const state = this.state();
    if (!state || !this.bubbleMenu() || !this.canWrite() || this.asking()) return false;
    const { selection } = state;
    return (
      this.hasFocus() &&
      !this.isPressing() &&
      selection instanceof TextSelection &&
      !selection.empty &&
      this.can('bold') &&
      !this.closedFor()?.eq(selection)
    );
  });
  /** Where pictures belong that were written out in what was pasted. */
  private readonly landings = new Map<File, number>();
  /** After Escape, Tab leaves the field also in a list. */
  private isLeaving = false;
  private readonly places = new Map<string, HTMLElement>();
  private readonly afterComposing: (() => void)[] = [];

  constructor() {
    super();
    afterNextRender(() => this.mount());
    afterNextRender(() => {
      const stop = ɵlisten(this.document, ['click'], (event) =>
        this.onPageClick(event as MouseEvent),
      );
      destroyRef.onDestroy(stop);
      // The menu waits until the selection is made. On phones, it leaves the place above to theirs.
      const stopPress = ɵlisten(this.document, ['pointerup', 'pointercancel'], () =>
        this.isPressing.set(false),
      );
      destroyRef.onDestroy(stopPress);
      this.isTouch.set(matchMedia('(pointer: coarse)').matches);
    });
    afterRenderEffect(() => {
      const state = this.state();
      if (!this.isSelecting()) return;
      this.putSpot(state!.selection);
      // Above the first lines, it would cover the toolbar.
      const isNearBar =
        !!this.toolbar() &&
        this.spot().nativeElement.offsetTop - this.box().nativeElement.scrollTop < 48;
      this.menuPlacement.set(isNearBar || this.isTouch() ? 'bottom' : 'top');
    });
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => {
      clearTimeout(this.timer);
      this.view?.destroy();
      this.view = undefined;
    });
    ɵonFormReset(() => {
      const source = this.box().nativeElement.querySelector('textarea');
      if (source) source.value = this.sourceText();
    });
    afterEveryRender({
      read: () =>
        this.labelText.set(
          this.ariaLabel() ??
            (this.namesOutside()
              .map(({ textContent }) => textContent.trim())
              .join(' ') ||
              null),
        ),
    });

    // A value from the app, or other colours.
    effect(() => {
      const value = this.value() ?? '';
      const schema = this.schema();
      const state = this.state();
      if (!state || (value === this.known && state.schema === schema)) return;
      untracked(() => this.load(value));
    });
    effect(() => {
      if (this.mode() === 'source')
        untracked(() => this.sourceText.set(prettify(this.value() ?? '')));
      untracked(() => this.stopAsking(false));
    });
    // ProseMirror asks for these only when it is told to.
    effect(() => {
      this.isDisabled();
      this.canWrite();
      this.describedBy();
      this.labelText();
      this.frame.isWrong();
      this.spellcheck();
      this.placeholder();
      this.dirBadges();
      this.inputId();
      if (this.isReady()) untracked(() => this.view!.setProps({}));
    });
    effect(() => this.drawPlaces(this.uploads()));
  }

  focus(): void {
    if (untracked(this.mode) === 'source')
      this.box().nativeElement.querySelector('textarea')?.focus();
    else this.view?.focus();
  }

  /** Whether a button would do something now. `value` is that of `run`. */
  can(tool: BsRichEditorTool, value?: string | number): boolean {
    if (tool === 'fullscreen' || tool === 'mode') return true;
    const state = this.state();
    if (!state || !this.canWrite()) return false;
    // One of the two is what it is already.
    if (tool === 'heading') return [0, 1].some((level) => commandOf(tool, level)(state));
    return commandOf(tool, tool === 'table' ? value : undefined)(state);
  }

  /** Whether the text at the caret is like this, or which level, colour or language it has. */
  isActive(tool: BsRichEditorTool): string | number | boolean {
    const state = this.state();
    return !!state && this.mode() === 'wysiwyg' && activeValue(state, tool);
  }

  /**
   * Does what a button does. `heading` takes a level, or 0 for a paragraph; `color` and
   * `highlight` a class of their list, or `''` for none; `codeBlock` a language; `insertMark` a
   * sign; `table` a size such as `3x2`, rows first, or a `BsRichEditorTableAction`.
   */
  run(tool: BsRichEditorTool, value?: string | number): void {
    if (tool === 'fullscreen') return this.fullscreen.update((isOn) => !isOn);
    if (!this.can(tool, value)) return;
    if (tool === 'link') return this.askForLink();
    if (tool === 'image') return this.askForImage();
    if (tool === 'attachment') return this.browse();
    commandOf(tool, value)(this.view!.state, this.view!.dispatch, this.view);
    if (tool === 'table') this.sayTable(value);
    this.view!.focus();
  }

  /** Puts HTML where the caret is. What the editor does not know is left out. */
  insertHtml(html: string): void {
    if (!untracked(this.canWrite) || !this.view) return;
    const { state } = this.view;
    this.view.dispatch(
      state.tr
        .replaceSelection(sliceOf(this.schema(), html, state.selection.$from))
        .scrollIntoView(),
    );
    this.view.focus();
  }

  /** The text without its formatting, with a line for each paragraph. */
  getText(): string {
    const state = untracked(this.state);
    return state ? textOf(state.doc) : roughTextOf(untracked(this.value) ?? '');
  }

  /** The text as data. There is none before the editor is drawn, and none on a server. */
  getJSON(): BsRichEditorNode | null {
    return untracked(this.state)?.doc.toJSON() ?? null;
  }

  protected lengthOf(value: string): number {
    const state = untracked(this.state);
    if (!this.document.defaultView?.DOMParser) return ɵcountCharacters(roughTextOf(value));
    const doc =
      state && value === this.known
        ? state.doc
        : parseHtml(untracked(this.schema), value, untracked(this.defaultDir));
    return ɵcountCharacters(textOf(doc, ''));
  }

  /** Nobody hears that a row is there. */
  private sayTable(value: string | number | undefined): void {
    const size = tableSize(this.view!.state);
    const action = this.labels.table[value as BsRichEditorTableAction];
    const { rows, columns } = size ?? {};
    this.say(
      [action, size && this.labels.tableSize(this.numeral(rows!), this.numeral(columns!))]
        .filter(Boolean)
        .join('. '),
    );
  }

  protected focusPicker(): void {
    this.host.querySelector<HTMLElement>('bs-table-picker input')?.focus();
  }

  protected isToggle(tool: BsRichEditorTool): boolean {
    return !ACTIONS.includes(tool);
  }

  /** For the marks of a menu. */
  protected choiceOf(tool: BsRichEditorTool): string | number | null {
    const value = this.isActive(tool);
    return typeof value === 'boolean' ? null : value;
  }

  protected onSource(html: string): void {
    if (!this.view || this.readonly() || this.isDisabled()) return;
    const { tr } = this.view.state;
    const doc = parseHtml(this.schema(), html, this.defaultDir());
    this.view.dispatch(tr.replaceWith(0, tr.doc.content.size, doc.content));
  }

  protected applyLink(link: Link | null): void {
    setLink(link)(this.view!.state, this.view!.dispatch);
    this.stopAsking(true);
  }

  protected applyPicture(picture: Picture | null): void {
    const { state, dispatch } = this.view!;
    const isNew = !imageAt(state);
    setImage(picture && { ...picture, ...(isNew && this.dirOfImage()) })(state, dispatch);
    this.stopAsking(true);
  }

  protected chooseImage(): void {
    this.browse('image/*');
    this.stopAsking(true);
  }

  private insertAsset({ url, kind, name, alt, width, height }: BsRichEditorAsset): void {
    if (!this.view || !untracked(this.canWrite)) return;
    const { state, dispatch } = this.view;
    if (kind === 'file') {
      if (ɵisSafeLink(url)) insertFile(url, name || url)(state, dispatch);
    } else if (ɵisSafeImage(url)) {
      const size = { width: width ?? null, height: height ?? null };
      setImage({ src: url, alt: alt ?? '', ...size, ...this.dirOfImage() })(state, dispatch);
    }
  }

  /** It has no letters, so it can only follow the page. */
  private dirOfImage(): { dir: BsRichEditorDir | null } {
    const dir = untracked(this.defaultDir);
    return { dir: dir === 'auto' ? null : dir };
  }

  protected stopAsking(focuses: boolean): void {
    if (!untracked(this.asking)) return;
    this.asking.set(null);
    if (focuses) this.focus();
  }

  private askForLink(): void {
    const { state } = this.view!;
    const found = linkAt(state);
    const attrs = found?.mark.attrs;
    this.link.set(attrs ? { href: attrs['href'], newTab: attrs['newTab'] } : null);
    this.putSpot(state.selection.empty && found ? found : state.selection);
    this.asking.set('link');
  }

  private askForImage(): void {
    const { state } = this.view!;
    this.picture.set((imageAt(state)?.node.attrs as Picture | undefined) ?? null);
    this.putSpot(state.selection);
    this.asking.set('image');
  }

  /** What floats stands beside this. */
  private putSpot({ from, to }: { from: number; to: number }): void {
    const image = imageAt(this.view!.state) && this.view!.nodeDOM(from);
    const rect = image instanceof Element && image.getBoundingClientRect();
    const start = rect || this.view!.coordsAtPos(from);
    const end = rect || this.view!.coordsAtPos(to, -1);
    const { nativeElement: box } = this.box();
    const outer = box.getBoundingClientRect();
    const isOneLine = Math.abs(start.top - end.top) < 2;
    const left = isOneLine ? Math.min(start.left, end.left) : outer.left + 16;
    const right = isOneLine ? Math.max(start.right, end.right) : outer.right - 16;
    const { style } = this.spot().nativeElement;
    style.top = `${start.top - outer.top - box.clientTop + box.scrollTop}px`;
    style.left = `${left - outer.left - box.clientLeft + box.scrollLeft}px`;
    style.width = `${right - left}px`;
    style.height = `${end.bottom - start.top}px`;
  }

  private mount(): void {
    const { element } = this.surface();
    const view = new EditorView(
      { mount: element },
      {
        state: this.createState(this.value() ?? ''),
        editable: () => untracked(this.canWrite),
        attributes: () => untracked(() => this.attributesOf()),
        dispatchTransaction: (tr) => this.dispatch(tr),
        nodeViews: { image: (node, view, getPos) => new ImageView(node, view, getPos) },
        handleDoubleClickOn: (_, __, node) => {
          if (node.type.name !== 'image' || !untracked(this.canWrite)) return false;
          this.askForImage();
          return true;
        },
        handleKeyDown: (_, event) => this.onKeydown(event),
        transformPastedHTML: (html) => cleanPasted(html, !!untracked(this.uploadFn)),
        handlePaste: (_, event, slice) => this.onPaste(event, slice),
        handleDrop: (view, event, slice, moved) => {
          const place = view.posAtCoords({ left: event.clientX, top: event.clientY });
          return !moved && !!place && this.insertWithPictures(slice, place.pos);
        },
        handleDOMEvents: {
          keydown: (_, event) => this.passesBy(event),
          keyup: () => this.onKeyup(),
          focus: () => this.hasFocus.set(true),
          blur: (_, { relatedTarget }) => {
            this.onTouched();
            this.hasFocus.set(this.isInMenu(relatedTarget));
          },
          pointerdown: () => this.isPressing.set(true),
          compositionend: () => {
            // ProseMirror reads the last letters first.
            setTimeout(() => this.afterComposing.splice(0).forEach((run) => run()));
          },
        },
      },
    );
    this.view = view;
    this.known = this.value() ?? '';
    this.state.set(view.state);
    this.counted.set(view.state);
  }

  private createState(html: string): EditorState {
    return EditorState.create({
      doc: parseHtml(this.schema(), html, this.defaultDir()),
      plugins: pluginsOf({
        dir: () => untracked(this.defaultDir),
        pageDir: () => getComputedStyle(this.host).direction,
        placeholder: () => untracked(this.placeholder),
        badges: () => (untracked(this.dirBadges) ? this.labels.dirBadges : null),
      }),
    });
  }

  /** Shows a value of the app. A form that is only filled is not changed, so nothing is sent. */
  private load(value: string): void {
    const { from } = this.view!.state.selection;
    let state = this.createState(value);
    const $from = state.doc.resolve(Math.min(from, state.doc.content.size));
    state = state.apply(state.tr.setSelection(Selection.near($from)));
    this.known = value;
    this.show(state);
    if (this.mode() === 'source') this.sourceText.set(prettify(value));
  }

  private show(state: EditorState): void {
    this.view!.updateState(state);
    this.state.set(state);
    if (!this.closedFor()?.eq(state.selection)) this.closedFor.set(null);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.counted.set(this.state()), PAUSE);
    this.dropLostUploads();
  }

  private dispatch(tr: Transaction): void {
    untracked(() => {
      if (!this.view) return;
      const { state: old } = this.view;
      const state = old.apply(tr);
      const isChanged = !state.doc.eq(old.doc);
      const html = isChanged ? toHtml(state.doc) : this.known;
      const isNew = html !== this.known;
      this.known = html;
      this.show(state);
      if (isNew) this.write(html!);
    });
  }

  private attributesOf(): Record<string, string> {
    const isDisabled = this.isDisabled();
    const names = this.ariaLabelledby();
    const attributes: Record<string, string | false | null> = {
      id: this.inputId(),
      role: 'textbox',
      'aria-multiline': 'true',
      'aria-label': !names && this.labelText(),
      'aria-labelledby': names,
      'aria-describedby': this.describedBy(),
      'aria-invalid': this.frame.isWrong() && 'true',
      'aria-readonly': this.readonly() && 'true',
      'aria-disabled': isDisabled && 'true',
      'aria-placeholder': this.placeholder(),
      spellcheck: `${this.spellcheck()}`,
      // Without it, a text that cannot be changed could not be reached with the keyboard.
      tabindex: !isDisabled && '0',
    };
    return Object.fromEntries(
      Object.entries(attributes).filter((entry): entry is [string, string] => !!entry[1]),
    );
  }

  private readonly describedBy = computed(() =>
    [this.frame.description(), this.keysId].filter(Boolean).join(' '),
  );

  private namesOutside(): HTMLElement[] {
    const id = CSS.escape(this.inputId());
    return [...this.document.querySelectorAll<HTMLElement>(`label[for="${id}"]`)];
  }

  /** A `<label>` moves the focus only to fields. */
  private onPageClick({ target }: MouseEvent): void {
    const label = target instanceof Element && target.closest('label');
    if (label && label.htmlFor === this.inputId() && !this.isDisabled()) this.focus();
  }

  /** Keys that ProseMirror must not see, because it would keep them from the page. */
  private passesBy(event: KeyboardEvent): boolean {
    this.directionKeys.press(event);
    if (this.view!.composing) return false;
    const { key } = event;
    const wasLeaving = this.isLeaving;
    // Shift alone is the beginning of Shift+Tab.
    if (key !== 'Shift') this.isLeaving = key === 'Escape';
    return key === 'Escape' || (key === 'Tab' && wasLeaving);
  }

  private onKeydown(event: KeyboardEvent): boolean {
    if (event.altKey && event.key === 'F10') {
      this.bar()?.focus();
      return true;
    }
    const tool = this.toolFor(event) as BsRichEditorTool | undefined;
    if (tool) this.run(tool);
    return !!tool;
  }

  protected onMenuDismissed(reason: 'escape' | 'outside'): void {
    if (reason !== 'escape') return;
    this.closedFor.set(this.view!.state.selection);
    this.view!.focus();
  }

  protected onMenuBlur({ relatedTarget }: FocusEvent): void {
    if (!this.isInMenu(relatedTarget) && relatedTarget !== this.view?.dom) this.hasFocus.set(false);
  }

  private isInMenu(target: EventTarget | null): boolean {
    return target instanceof Element && !!target.closest('.is-small');
  }

  private onKeyup(): void {
    const dir = this.directionKeys.release();
    if (dir && !this.isApple()) this.run(dir === 'rtl' ? 'dirRtl' : 'dirLtr');
  }

  private onPaste(event: ClipboardEvent, slice: Slice): boolean {
    if (!this.canWrite()) return false;
    const files = this.uploadFn() ? this.copiedFiles(event.clipboardData) : [];
    if (files.length) {
      this.upload(files);
      return true;
    }
    // An address over some words makes a link of them.
    const { state, dispatch } = this.view!;
    const address = event.clipboardData?.getData('text/plain').trim() ?? '';
    const isLink =
      !state.selection.empty &&
      /^(?:https?:\/\/|mailto:)\S+$/i.test(address) &&
      ɵisSafeLink(address) &&
      commandOf('link')(state);
    if (isLink) return setLink({ href: address, newTab: false })(state, dispatch);
    return this.insertWithPictures(slice);
  }

  /** Sends the pictures that are written out in what is pasted. Without any, it does nothing. */
  private insertWithPictures(slice: Slice, place?: number): boolean {
    const isWrittenOut = ({ attrs }: Node) => /^data:/i.test(attrs['src'] ?? '');
    let hasSome = false;
    slice.content.descendants((node) => {
      hasSome ||= isWrittenOut(node);
    });
    if (!hasSome || !this.uploadFn() || !this.canWrite()) return false;
    const { tr } = this.view!.state;
    if (place !== undefined) tr.setSelection(Selection.near(tr.doc.resolve(place)));
    tr.replaceSelection(slice);
    const found: { pos: number; node: Node }[] = [];
    // Not those of the app, which were there before.
    tr.mapping.maps.forEach((map, index) =>
      map.forEach((_, __, start, end) => {
        const later = tr.mapping.slice(index + 1);
        tr.doc.nodesBetween(later.map(start, -1), later.map(end), (node, pos) => {
          if (isWrittenOut(node) && !found.some((other) => other.pos === pos))
            found.push({ pos, node });
        });
      }),
    );
    for (const { pos, node } of found.reverse()) {
      const start = tr.steps.length;
      tr.delete(pos, pos + node.nodeSize);
      for (const [file, landing] of this.landings)
        this.landings.set(file, tr.mapping.slice(start).map(landing));
      const file = fileOf(node.attrs['src']);
      if (file) this.landings.set(file, pos);
    }
    this.view!.dispatch(tr.scrollIntoView());
    this.upload([...this.landings.keys()].reverse());
    this.landings.clear();
    return true;
  }

  protected override onDrop(event: DragEvent): void {
    const place = this.view?.posAtCoords({ left: event.clientX, top: event.clientY });
    if (place && this.canWrite() && event.dataTransfer?.types.includes('Files')) {
      const { tr } = this.view!.state;
      this.view!.dispatch(tr.setSelection(Selection.near(tr.doc.resolve(place.pos))));
    }
    super.onDrop(event);
  }

  protected override whenIdle(run: () => void): void {
    if (this.view?.composing) this.afterComposing.push(run);
    else run();
  }

  protected hold(files: readonly BsUploadFile<R>[]): void {
    const { state, dispatch } = this.view!;
    const held = files.map((file) => {
      const dom = this.document.createElement('span');
      dom.className = 'ngxb-upload';
      if (file.previewUrl) {
        const picture = this.document.createElement('img');
        picture.src = file.previewUrl;
        picture.alt = '';
        dom.append(picture);
      }
      const name = this.document.createElement('bdi');
      name.textContent = file.name;
      dom.append(name, this.document.createElement('span'));
      this.places.set(file.id, dom);
      // A picture is a block, and stands behind the paragraph that somebody writes in.
      const isImage = file.type.startsWith('image/');
      const pos =
        this.landings.get(file.file) ?? (isImage ? placeForImage(state) : state.selection.to);
      return { id: file.id, pos, dom };
    });
    dispatch(holdPlace(state.tr, held));
  }

  protected finish(file: BsUploadFile<R>, url: string): void {
    const { state, dispatch } = this.view!;
    const pos = placeOf(state, file.id);
    const tr = dropPlace(state.tr, file.id);
    const schema = this.schema();
    if (pos !== undefined) {
      if (file.type.startsWith('image/')) {
        tr.insert(pos, schema.nodes.image.create({ src: url, ...this.dirOfImage() }));
      } else {
        const link = schema.marks.link.create({ href: url, isFile: true });
        tr.insert(pos, schema.text(file.name, [link]));
      }
    }
    dispatch(tr);
  }

  protected letGo({ id }: BsUploadFile<R>): void {
    if (this.view) this.view.dispatch(dropPlace(this.view.state.tr, id));
  }

  /** Whoever deletes the place of a file wants no file. */
  private dropLostUploads(): void {
    for (const { id } of untracked(this.uploads))
      if (this.places.has(id) && placeOf(this.view!.state, id) === undefined) {
        this.places.delete(id);
        this.cancelUpload(id);
      }
  }

  private drawPlaces(files: readonly BsUploadFile<R>[]): void {
    for (const { id, progress, status } of files) {
      const dom = this.places.get(id);
      if (!dom) continue;
      dom.classList.toggle('has-failed', status === 'error');
      (dom.lastElementChild as HTMLElement).style.inlineSize = `${progress}%`;
    }
  }
}
