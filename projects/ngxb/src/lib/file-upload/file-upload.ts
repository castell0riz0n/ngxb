import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  isDevMode,
  LOCALE_ID,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ɵinjectBsConfig } from '@whiteink/ngxb';
import { formatSize, Found, matchesAccept, readDropped } from './files';
import { LABELS } from './labels';
import { BsUploadDropzone, BsUploadItem, BsUploadItemContext } from './slots';
import type { BsFileUploadLabels, BsUploadFile, BsUploadRejection } from './types';

const optionalNumber = (value: unknown): number | undefined =>
  value == null || value === '' ? undefined : numberAttribute(value);

const isEmpty = (value: unknown) => value == null || (Array.isArray(value) && !value.length);

let count = 0;

/**
 * Takes files, by a drop or from the picker of the system.
 * The limits help the person. A server has to check type, size and number again.
 */
@Component({
  selector: 'bs-file-upload',
  exportAs: 'bsFileUpload',
  imports: [NgTemplateOutlet],
  templateUrl: './file-upload.html',
  styleUrl: './file-upload.css',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsFileUpload), multi: true },
  ],
  host: {
    // They are for the button inside.
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
    '(dragenter)': 'onDragEnter($event)',
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'onDragLeave($event)',
    '(drop)': 'onDrop($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class BsFileUpload<R = unknown, V = BsUploadFile<R>> implements ControlValueAccessor {
  /** The files in the list: an array with `multiple`, else one or `null`. An app can only empty it. */
  readonly value = model<V[] | V | null>(null);
  readonly multiple = input(false, { transform: booleanAttribute });
  /** As the attribute of an input: `.png`, `image/*`, `application/pdf`. */
  readonly accept = input('');
  /** In bytes, for each file. */
  readonly maxFileSize = input(undefined, { transform: optionalNumber });
  /** With `multiple`. */
  readonly maxFiles = input(undefined, { transform: optionalNumber });
  /** Takes a folder with everything in it. */
  readonly directory = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** What is in the form. Default is the file of the list. */
  readonly valueMapper = input<(file: BsUploadFile<R>) => V>();
  /** Draws the red border. A form binds `invalid` itself, before anyone has touched the field. */
  readonly showInvalid = input(false, { transform: booleanAttribute });
  /** For sizes, such as `'de-DE'`. */
  readonly locale = input<string>();
  /** For the `for` of a label. */
  readonly inputId = input(`bs-file-upload-${++count}`);
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });

  readonly fileAdded = output<BsUploadFile<R>>();
  /** Not when a form is reset. */
  readonly fileRemoved = output<BsUploadFile<R>>();
  readonly fileRejected = output<BsUploadRejection>();

  private readonly list = signal<readonly BsUploadFile<R>[]>([]);
  readonly files = this.list.asReadonly();
  private readonly refused = signal<readonly BsUploadRejection[]>([]);
  /** Those of the last drop or choice. */
  readonly rejections = this.refused.asReadonly();
  private readonly dragging = signal(false);
  /** Whether files are held over it. */
  readonly isDragging = this.dragging.asReadonly();

  protected readonly dropzone = contentChild(BsUploadDropzone);
  protected readonly itemSlot = contentChild(BsUploadItem);
  private readonly button = viewChild<ElementRef<HTMLButtonElement>>('button');
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly config = ɵinjectBsConfig().fileUpload ?? {};
  private readonly appLocale = inject(LOCALE_ID);
  private readonly currentLocale = computed(
    () => this.locale() ?? this.config.locale ?? this.appLocale,
  );
  protected readonly labels: BsFileUploadLabels = { ...LABELS, ...this.config.labels };
  protected readonly messagesId = `bs-file-upload-messages-${count}`;
  /** For screen readers. */
  protected readonly news = signal('');

  private readonly disabledByForm = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  private readonly limit = computed(() => (this.multiple() ? (this.maxFiles() ?? Infinity) : 1));
  protected readonly messages = computed(() => {
    const max = formatSize(this.maxFileSize() ?? 0, this.currentLocale());
    const texts = this.refused().map(({ file, reason }) => {
      if (reason === 'count') return this.labels.tooMany(this.limit());
      return reason === 'size'
        ? this.labels.tooLarge(file.name, max)
        : this.labels.wrongType(file.name);
    });
    return [...new Set(texts)];
  });
  protected readonly describedBy = computed(
    () =>
      [this.messages().length ? this.messagesId : null, this.ariaDescribedby()]
        .filter(Boolean)
        .join(' ') || null,
  );

  /** Child elements enter and leave, too, but always the next one before the last one. */
  private lastEntered: EventTarget | null = null;
  /** The files behind the value, and the value itself. */
  private inValue: readonly File[] = [];
  private written: V[] | V | null = null;
  private onChange: (value: V[] | V | null) => void = () => {};
  private onTouched: () => void = () => {};
  private isGone = false;

  constructor() {
    // An app may also empty it without a form, with `[(value)]`.
    effect(() => {
      const value = this.value();
      untracked(() => this.take(value));
    });
    inject(DestroyRef).onDestroy(() => (this.isGone = true));
  }

  /** Opens the picker of the system. */
  browse(): void {
    if (this.isDisabled()) return;
    this.news.set('');
    this.input().nativeElement.click();
  }

  /** Empties the list. */
  clear(): void {
    const files = untracked(this.list);
    this.list.set([]);
    this.refused.set([]);
    this.updateValue();
    for (const file of files) this.fileRemoved.emit(file);
  }

  remove(id: string): void {
    const file = untracked(this.list).find((item) => item.id === id);
    if (!file) return;
    this.list.update((items) => items.filter((item) => item !== file));
    this.updateValue();
    this.fileRemoved.emit(file);
  }

  writeValue(value: V[] | V | null): void {
    this.value.set(value ?? null);
    // Also when nothing of the list is in the value yet.
    if (isEmpty(value)) this.empty();
    this.take(value ?? null);
  }

  registerOnChange(fn: (value: V[] | V | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledByForm.set(isDisabled);
  }

  protected readonly open = () => this.browse();

  protected contextOf(item: BsUploadFile<R>): BsUploadItemContext {
    return { $implicit: item, remove: () => this.removeAndMove(item.id) };
  }

  protected sizeOf({ size }: BsUploadFile): string {
    return formatSize(size, this.currentLocale());
  }

  protected extensionOf({ name }: BsUploadFile): string {
    return /\.([^.]{1,4})$/.exec(name)?.[1].toUpperCase() ?? '';
  }

  /** Focus would be lost with the button that was pressed. */
  protected removeAndMove(id: string): void {
    if (this.isDisabled()) return;
    const items = untracked(this.list);
    const index = items.findIndex((item) => item.id === id);
    const next = items[index + 1] ?? items[index - 1];
    this.remove(id);
    afterNextRender(
      () => {
        const row = next && this.element.querySelector(`[data-id="${next.id}"]`);
        const buttons = row?.querySelectorAll('button');
        (buttons?.[buttons.length - 1] ?? this.button()?.nativeElement)?.focus();
      },
      { injector: this.injector },
    );
  }

  protected onChoose(): void {
    const input = this.input().nativeElement;
    const found = [...input.files!].map((file) => ({
      file,
      path: file.webkitRelativePath || file.name,
    }));
    // Else the same file could not be chosen again.
    input.value = '';
    this.add(found);
  }

  protected onDragEnter(event: DragEvent): void {
    if (!hasFiles(event)) return;
    this.lastEntered = event.target;
    this.news.set('');
    this.dragging.set(!this.isDisabled());
  }

  protected onDragOver(event: DragEvent): void {
    if (!hasFiles(event)) return;
    // Also when disabled: a browser that may take the file itself would leave the page.
    event.preventDefault();
    event.dataTransfer!.dropEffect = this.isDisabled() ? 'none' : 'copy';
  }

  protected onDragLeave(event: DragEvent): void {
    if (event.target === this.lastEntered) this.dragging.set(false);
  }

  protected async onDrop(event: DragEvent): Promise<void> {
    if (!hasFiles(event)) return;
    event.preventDefault();
    this.dragging.set(false);
    if (this.isDisabled()) return;
    const found = await readDropped(event.dataTransfer!, this.directory());
    if (!this.isGone) this.add(found);
  }

  protected onFocusOut({ relatedTarget }: FocusEvent): void {
    // The picker takes the focus from the whole window.
    if (!this.element.ownerDocument.hasFocus()) return;
    if (!this.element.contains(relatedTarget as Node | null)) this.onTouched();
  }

  private add(found: Found[]): void {
    if (!found.length) return;
    const limit = this.limit();
    const max = this.maxFileSize() ?? Infinity;
    // One more file takes the place of the only one.
    const kept = this.multiple() ? this.list().length : 0;
    const added: BsUploadFile<R>[] = [];
    const refused: BsUploadRejection[] = [];
    for (const { file, path, isFolder } of found) {
      const reason =
        isFolder || !matchesAccept(file, this.accept())
          ? 'type'
          : file.size > max
            ? 'size'
            : kept + added.length >= limit
              ? 'count'
              : null;
      if (reason) refused.push({ file, reason });
      else added.push(this.toItem(file, path));
    }
    const replaced = added.length && !this.multiple() ? this.list() : [];
    if (added.length) {
      this.list.update((items) => [...(this.multiple() ? items : []), ...added]);
    }
    this.refused.set(refused);
    this.news.set(
      [added.length ? this.labels.added(added.length) : '', ...this.messages()].join(' ').trim(),
    );
    this.updateValue();
    for (const file of replaced) this.fileRemoved.emit(file);
    for (const file of added) this.fileAdded.emit(file);
    for (const rejection of refused) this.fileRejected.emit(rejection);
  }

  private toItem(file: File, path: string): BsUploadFile<R> {
    const { name, size, type } = file;
    const id = `bs-upload-${++count}`;
    return { id, file, name, size, type, path, status: 'queued', progress: 0 };
  }

  private updateValue(): void {
    const files = untracked(this.list);
    const sources = files.map(({ file }) => file);
    const { inValue } = this;
    if (sources.length === inValue.length && sources.every((file, i) => file === inValue[i]))
      return;
    this.inValue = sources;
    const map = untracked(this.valueMapper) ?? ((file) => file as V);
    const values = files.map(map);
    this.written = untracked(this.multiple) ? values : (values[0] ?? null);
    this.value.set(this.written);
    this.onChange(this.written);
  }

  /** From the app. A file cannot be made from what a form stores, so it can only empty the list. */
  private take(value: V[] | V | null): void {
    if (value === this.written) return;
    this.written = value;
    if (isEmpty(value)) this.empty();
    else if (isDevMode()) {
      console.warn('bs-file-upload: a value from the app is ignored, unless it is null or [].');
    }
  }

  private empty(): void {
    this.inValue = [];
    this.list.set([]);
    this.refused.set([]);
  }
}

const hasFiles = ({ dataTransfer }: DragEvent): boolean => !!dataTransfer?.types.includes('Files');
