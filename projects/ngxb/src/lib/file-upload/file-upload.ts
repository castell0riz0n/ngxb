import { NgTemplateOutlet } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  isDevMode,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import {
  ɵinjectLocale,
  ɵBsInnerField,
  ɵActiveTemplate,
  ɵinjectBsConfig,
  ɵjoinFrame,
  ɵvalidateOnChange,
  ɵformatSize,
} from '@whiteink/ngxb';
import { BsActiveDialog, BsDialogService } from '@whiteink/ngxb/dialog';
import { BsCircularProgress, BsCircularProgressStatus } from '@whiteink/ngxb/progress';
import { Found, matchesAccept, readDropped, ɵrefuseFile } from './files';
import { LABELS } from './labels';
import { ɵtoUploadFile, ɵUploadQueue } from './queue';
import { sendWithHttp } from './sending';
import { BsUploadDropzone, BsUploadIcon, BsUploadItem, BsUploadItemContext } from './slots';
import type {
  BsFileUploadLabels,
  BsUploadFile,
  BsUploadFn,
  BsUploadIconName,
  BsUploadRejection,
} from './types';

const optionalNumber = (value: unknown): number | undefined =>
  value == null || value === '' ? undefined : numberAttribute(value);

const isEmpty = (value: unknown) => value == null || (Array.isArray(value) && !value.length);

const RINGS: Partial<Record<BsUploadFile['status'], BsCircularProgressStatus>> = {
  success: 'success',
  error: 'error',
  canceled: 'muted',
};

const ICONS: Record<BsUploadIconName, string> = {
  dropzone: 'M8 10.5v-8M4.75 5.5 8 2.25l3.25 3.25M2.5 10.5v3h11v-3',
  upload: 'M8 13V3M4 7l4-4 4 4',
  cancel: 'm4 4 8 8M12 4l-8 8',
  remove: 'm4 4 8 8M12 4l-8 8',
  retry: 'M13 8a5 5 0 1 1-1.5-3.55M13 2.5V5h-2.5',
  success: 'M3.5 8.5l3 3 6-7',
  error: 'M8 3v6M8 12.5v.01',
  file: '',
};

let count = 0;

/**
 * Takes files, by a drop or from the picker of the system, and sends them if it knows where to.
 * The limits help the person. A server has to check type, size and number again.
 */
@Component({
  selector: 'bs-file-upload',
  exportAs: 'bsFileUpload',
  imports: [ɵBsInnerField, BsCircularProgress, NgTemplateOutlet],
  templateUrl: './file-upload.html',
  styleUrl: './file-upload.css',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsFileUpload), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BsFileUpload), multi: true },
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
export class BsFileUpload<R = unknown, V = BsUploadFile<R>>
  implements ControlValueAccessor, Validator
{
  /**
   * An array with `multiple`, else one or `null`: the files in the list, or with `uploadFn` or
   * `url` those that are uploaded. An app can only empty it.
   */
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
  /** Sends a file. Wins over `url`. */
  readonly uploadFn = input<BsUploadFn<R>>();
  /** Where `HttpClient` sends each file. It knows how far it is only with `withXhr()`. */
  readonly url = input<string>();
  readonly method = input('POST');
  readonly headers = input<Record<string, string>>({});
  readonly withCredentials = input(false, { transform: booleanAttribute });
  /** Under which name the file is in the form that `url` gets. */
  readonly fieldName = input('file');
  /** Without it, files wait for `upload()` or `uploadAll()`. */
  readonly autoUpload = input(true, { transform: booleanAttribute });
  /** How many are sent at once. */
  readonly concurrency = input(3, { transform: (value: unknown) => numberAttribute(value, 3) });
  /** Shows pictures small. */
  readonly showPreview = input(true, { transform: booleanAttribute });
  /** A press on a small picture shows it in a dialog. */
  readonly previewZoom = input(false, { transform: booleanAttribute });
  /** Shows how much of all files is sent, by their sizes. */
  readonly summary = input(false, { transform: booleanAttribute });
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
  /** With what a `bs-form-field` around it says. */
  protected readonly frame = ɵjoinFrame(this);

  readonly fileAdded = output<BsUploadFile<R>>();
  /** Not when a form is reset. */
  readonly fileRemoved = output<BsUploadFile<R>>();
  readonly fileRejected = output<BsUploadRejection>();
  readonly uploadStart = output<BsUploadFile<R>>();
  readonly uploadProgress = output<BsUploadFile<R>>();
  readonly uploadSuccess = output<BsUploadFile<R>>();
  readonly uploadError = output<BsUploadFile<R>>();
  readonly uploadCancel = output<BsUploadFile<R>>();

  private readonly queue = new ɵUploadQueue<R>({
    sender: () => this.sender(),
    concurrency: () => this.concurrency(),
    onStart: (file) => this.uploadStart.emit(file),
    onProgress: (file) => this.uploadProgress.emit(file),
    onEnd: (file) => {
      const hasFailed = file.status === 'error';
      this.news.set(this.labels[hasFailed ? 'failed' : 'uploaded'](file.name));
      this.updateValue();
      (hasFailed ? this.uploadError : this.uploadSuccess).emit(file);
    },
    onCancel: (file) => {
      this.news.set(this.labels.canceled(file.name));
      this.uploadCancel.emit(file);
    },
  });
  readonly files = this.queue.files;
  private readonly refused = signal<readonly BsUploadRejection[]>([]);
  /** Those of the last drop or choice. */
  readonly rejections = this.refused.asReadonly();
  private readonly dragging = signal(false);
  /** Whether files are held over it. */
  readonly isDragging = this.dragging.asReadonly();

  protected readonly dropzone = contentChild(BsUploadDropzone);
  protected readonly itemSlot = contentChild(BsUploadItem);
  private readonly iconSlots = contentChildren(BsUploadIcon);
  private readonly zoomed = viewChild.required<ɵActiveTemplate<BsActiveDialog>>('zoomed');
  /** The picture in the dialog. */
  protected readonly picture = signal<BsUploadFile<R> | null>(null);
  private readonly button = viewChild<ElementRef<HTMLButtonElement>>('button');
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly config = ɵinjectBsConfig().fileUpload ?? {};
  private readonly appLocale = ɵinjectLocale();
  protected readonly currentLocale = computed(
    () => this.locale() ?? this.config.locale ?? this.appLocale,
  );
  protected readonly labels: BsFileUploadLabels = { ...LABELS, ...this.config.labels };
  private readonly sender = computed(
    () =>
      this.uploadFn() ??
      sendWithHttp<R>(this.injector.get(HttpClient), {
        url: this.url()!,
        method: this.method(),
        headers: this.headers(),
        withCredentials: this.withCredentials(),
        fieldName: this.fieldName(),
      }),
  );
  /** Those that are canceled do not count. */
  protected readonly total = computed(() => {
    const items = this.files().filter(({ status }) => status !== 'canceled');
    if (!this.summary() || !this.canSend() || !items.length) return null;
    const bytes = (item: BsUploadFile) => item.size || 1;
    const all = items.reduce((sum, item) => sum + bytes(item), 0);
    const sent = items.reduce((sum, item) => sum + (bytes(item) * item.progress) / 100, 0);
    const percent = Math.floor((sent / all) * 100);
    const hasFailed = items.some(({ status }) => status === 'error');
    const isDone = items.every(({ status }) => status === 'success');
    const format = new Intl.NumberFormat(this.currentLocale(), { style: 'percent' });
    return {
      percent,
      text: this.labels.summary(format.format(percent / 100)),
      status: isDone ? 'success' : hasFailed && !this.queue.isPending() ? 'error' : 'active',
    } as const;
  });
  protected readonly paths: Record<string, string> = ICONS;
  protected readonly zoomId = `bs-file-upload-zoom-${count}`;
  private readonly dialogs = inject(BsDialogService);
  protected readonly messagesId = `bs-file-upload-messages-${count}`;
  protected readonly textId = `bs-file-upload-text-${count}`;
  /** With what stands on the button: people say that to press it. */
  protected readonly name = computed(() => {
    const own = this.ariaLabel();
    return own && `${own}, ${this.labels.dropzone} ${this.labels.browse}`;
  });
  /** Of each `<label for>`. */
  private readonly ownLabels = signal('');
  protected readonly labelledBy = computed(() => {
    const ids = this.ariaLabelledby() || (this.ariaLabel() ? '' : this.ownLabels());
    return ids ? `${ids} ${this.textId}` : null;
  });
  /** For screen readers. */
  protected readonly news = signal('');

  private readonly disabledByForm = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  protected readonly canSend = computed(() => !!this.uploadFn() || !!this.url());
  private readonly limit = computed(() => (this.multiple() ? (this.maxFiles() ?? Infinity) : 1));
  protected readonly messages = computed(() => {
    const max = ɵformatSize(this.maxFileSize() ?? 0, this.currentLocale());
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
      [this.messages().length ? this.messagesId : null, this.frame.description()]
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
  private onValidatorChange: () => void = () => {};
  private isGone = false;

  constructor() {
    // An app may also empty it without a form, with `[(value)]`.
    effect(() => {
      const value = this.value();
      untracked(() => this.take(value));
    });
    ɵvalidateOnChange(
      () => [this.queue.isPending(), this.queue.failedCount()],
      () => this.onValidatorChange(),
    );
    afterNextRender(() => {
      const labels = [...(this.button()?.nativeElement.labels ?? [])];
      labels.forEach((label, index) => (label.id ||= `${this.textId}-label-${index}`));
      this.ownLabels.set(labels.map(({ id }) => id).join(' '));
    });
    inject(DestroyRef).onDestroy(() => {
      this.isGone = true;
      this.queue.remove(untracked(this.files));
    });
  }

  /** Opens the picker of the system. */
  browse(): void {
    if (this.isDisabled()) return;
    this.news.set('');
    this.input().nativeElement.click();
  }

  /** Empties the list. */
  clear(): void {
    const files = untracked(this.files);
    this.queue.remove(files);
    this.refused.set([]);
    this.updateValue();
    for (const file of files) this.fileRemoved.emit(file);
  }

  remove(id: string): void {
    const file = untracked(this.files).find((item) => item.id === id);
    if (!file) return;
    this.queue.remove([file]);
    this.updateValue();
    this.fileRemoved.emit(file);
    this.queue.startNext();
  }

  /** Sends one that waits for it, without `autoUpload`. */
  upload(id: string): void {
    this.enqueue([id]);
  }

  uploadAll(): void {
    this.enqueue(this.queue.idsOf('queued'));
  }

  cancel(id: string): void {
    this.queue.cancel([id]);
  }

  cancelAll(): void {
    this.queue.cancel(untracked(this.files).map((item) => item.id));
  }

  /** Sends one again that failed or was canceled, from the start. */
  retry(id: string): void {
    this.queue.retry(id);
  }

  validate(): ValidationErrors | null {
    const count = this.queue.failedCount();
    if (!this.queue.isPending() && !count) return null;
    return {
      ...(this.queue.isPending() && { bsUploading: true }),
      ...(count && { bsUploadFailed: { count } }),
    };
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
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
    const { id } = item;
    return {
      $implicit: item,
      upload: () => this.pressed(id, () => this.upload(id)),
      cancel: () => this.pressed(id, () => this.cancel(id)),
      retry: () => this.pressed(id, () => this.retry(id)),
      remove: () => this.pressed(id, () => this.remove(id)),
    };
  }

  protected isSent(file: BsUploadFile): boolean {
    return this.queue.isSent(file);
  }

  protected ringOf({ status }: BsUploadFile): BsCircularProgressStatus {
    return RINGS[status] ?? 'active';
  }

  /** What went wrong, in place of the size. */
  protected noteOf({ name, status }: BsUploadFile): string | null {
    if (status === 'error') return this.labels.failed(name);
    return status === 'canceled' ? this.labels.canceled(name) : null;
  }

  protected iconSlot(name: BsUploadIconName): TemplateRef<unknown> | undefined {
    return this.iconSlots().find((slot) => slot.name() === name)?.template;
  }

  /** Whether the app has one for the end of an upload. Else the ring draws its own. */
  protected hasIcon(status: BsUploadFile['status']): boolean {
    if (status !== 'success' && status !== 'error') return false;
    return !!(this.iconSlot(status) ?? this.iconClass(status));
  }

  /** From the settings. */
  protected iconClass(name: BsUploadIconName, item?: BsUploadFile): string | undefined {
    const { icons, fileIcons = {} } = this.config;
    const kind = item && Object.keys(fileIcons).find((accept) => matchesAccept(item.file, accept));
    return (name === 'file' && kind && fileIcons[kind]) || icons?.[name];
  }

  protected zoom(item: BsUploadFile<R>): void {
    this.picture.set(item);
    this.dialogs.open(this.zoomed(), { size: 'lg', ariaLabelledBy: this.zoomId });
  }

  protected onBroken(item: BsUploadFile<R>): void {
    this.queue.dropPreview(item);
  }

  protected sizeOf({ size }: BsUploadFile): string {
    return ɵformatSize(size, this.currentLocale());
  }

  protected extensionOf({ name }: BsUploadFile): string {
    return /\.([^.]{1,4})$/.exec(name)?.[1].toUpperCase() ?? '';
  }

  /** Focus would be lost with the button that was pressed, if that goes. */
  private pressed(id: string, act: () => void): void {
    if (this.isDisabled()) return;
    const items = untracked(this.files);
    const index = items.findIndex((item) => item.id === id);
    const neighbors = [id, items[index + 1]?.id, items[index - 1]?.id];
    act();
    afterNextRender(
      () => {
        const { activeElement } = this.element.ownerDocument;
        const isLeaving = activeElement?.closest('.is-leaving');
        if (!isLeaving && this.element.contains(activeElement)) return;
        const left = neighbors.find((one) => this.files().some((item) => item.id === one));
        const buttons = this.element.querySelectorAll<HTMLElement>(`[data-id="${left}"] button`);
        (buttons[buttons.length - 1] ?? this.button()?.nativeElement)?.focus();
      },
      { injector: this.injector },
    );
  }

  private enqueue(ids: string[]): void {
    if (untracked(this.canSend)) this.queue.enqueue(ids);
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
    // One more file takes the place of the only one.
    const kept = this.multiple() ? this.files().length : 0;
    const added: BsUploadFile<R>[] = [];
    const refused: BsUploadRejection[] = [];
    for (const { file, path, isFolder } of found) {
      const reason = isFolder
        ? 'type'
        : (ɵrefuseFile(file, this.accept(), this.maxFileSize()) ??
          (kept + added.length >= limit ? 'count' : null));
      if (reason) refused.push({ file, reason });
      else added.push(ɵtoUploadFile(file, { path, showPreview: this.showPreview() }));
    }
    const replaced = added.length && !this.multiple() ? this.files() : [];
    this.queue.remove(replaced);
    this.queue.add(added);
    this.refused.set(refused);
    this.news.set(
      [added.length ? this.labels.added(added.length) : '', ...this.messages()].join(' ').trim(),
    );
    this.updateValue();
    for (const file of replaced) this.fileRemoved.emit(file);
    for (const file of added) this.fileAdded.emit(file);
    for (const rejection of refused) this.fileRejected.emit(rejection);
    if (this.autoUpload()) this.enqueue(added.map(({ id }) => id));
  }

  private updateValue(): void {
    const files = untracked(this.files).filter(
      ({ status }) => status === 'success' || !untracked(this.canSend),
    );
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
    this.queue.remove(untracked(this.files));
    this.inValue = [];
    this.refused.set([]);
  }
}

const hasFiles = ({ dataTransfer }: DragEvent): boolean => !!dataTransfer?.types.includes('Files');
