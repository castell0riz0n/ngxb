import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  Signal,
  signal,
  untracked,
} from '@angular/core';
import type { AbstractControl, ValidationErrors } from '@angular/forms';
import {
  BsOverlayStackService,
  ɵDirectionKeys,
  ɵFieldBase,
  ɵfitsShortcut,
  ɵformatSize,
  ɵinjectBsConfig,
  ɵinjectLocale,
  ɵinjectStatus,
  ɵisApple,
  ɵmaximize,
  ɵnumberFormat,
  ɵreadShortcut,
  ɵvalidateOnChange,
  ɵwriteShortcut,
} from '@whiteink/ngxb';
import { ɵrefuseFile } from './files';
import { LABELS } from './labels';
import { ɵtoUploadFile, ɵUploadQueue } from './queue';
import type { BsUploadFile, BsUploadFn, BsUploadRejection } from './types';

const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value));
const hasFiles = ({ dataTransfer }: DragEvent) => !!dataTransfer?.types.includes('Files');

/** What the editors have in common: the limits of a text, its files, and filling the window. */
@Directive({
  host: {
    '[class.is-dragging]': 'isDragging()',
    '(dragenter)': 'onDragEnter($event)',
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'onDragLeave($event)',
    '(drop)': 'onDrop($event)',
  },
})
export abstract class ɵEditorBase<R> extends ɵFieldBase<string> {
  /** Fills the window. */
  readonly fullscreen = model(false);
  /** Words, characters, the direction and the view. */
  readonly statusBar = input(true, { transform: booleanAttribute });
  readonly spellcheck = input(true, { transform: booleanAttribute });
  /** Such as `'20rem'`. */
  readonly minHeight = input('12rem');
  readonly maxHeight = input('');
  /** Longer texts are an error, `maxlength`. A letter with its marks counts as one. */
  readonly maxLength = input(undefined, { transform: optionalNumber });

  /** Sends a file that is dropped, pasted or chosen. Without it, the editor takes none. */
  readonly uploadFn = input<BsUploadFn<R>>();
  /** Where the file is then. Default: the answer, if it is a string, or its `url`. */
  readonly uploadUrl = input<(response: R, file: BsUploadFile<R>) => string>();
  /** As the attribute of an input: `image/*`, `.pdf`. */
  abstract readonly accept: () => string;
  /** In bytes, for each file. */
  readonly maxFileSize = input(undefined, { transform: optionalNumber });
  readonly uploadStart = output<BsUploadFile<R>>();
  readonly uploadSuccess = output<BsUploadFile<R>>();
  readonly uploadError = output<BsUploadFile<R>>();
  readonly uploadCancel = output<BsUploadFile<R>>();
  readonly fileRejected = output<BsUploadRejection>();

  private readonly queue = new ɵUploadQueue<R>({
    sender: () => this.uploadFn()!,
    concurrency: () => 3,
    onStart: (file) => this.uploadStart.emit(file),
    onProgress: () => {},
    onEnd: (file) => this.onEnd(file),
    onCancel: (file) => {
      this.say(this.uploadLabels.canceled(file.name));
      this.uploadCancel.emit(file);
    },
  });
  /** The files that are on their way, and those that failed. */
  readonly uploads = this.queue.files;
  private readonly refused = signal<readonly BsUploadRejection[]>([]);
  /** Why files of the last drop or choice were not taken. */
  protected readonly messages = computed(() =>
    this.refused().map(({ file, reason }) =>
      reason === 'size'
        ? this.uploadLabels.tooLarge(file.name, ɵformatSize(this.maxFileSize()!, this.locale))
        : this.uploadLabels.wrongType(file.name),
    ),
  );
  protected readonly isDragging = signal(false);
  private lastEntered: EventTarget | null = null;
  /** Or the browser may forget it before somebody has chosen. */
  private picker: HTMLInputElement | undefined;

  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly document = inject(DOCUMENT);
  private readonly stack = inject(BsOverlayStackService);
  protected readonly locale = ɵinjectLocale();
  private readonly numbers = ɵnumberFormat(this.locale);
  private readonly uploadLabels = { ...LABELS, ...ɵinjectBsConfig().fileUpload?.labels };
  protected readonly say = ɵinjectStatus('status');
  private readonly alarm = ɵinjectStatus('alert');
  protected readonly directionKeys = new ɵDirectionKeys();
  private onValidatorChange: () => void = () => {};

  /** For each tool. The first is shown to people. */
  protected readonly shortcuts: Readonly<Record<string, readonly string[]>> = {};
  /** The names of keys are those of the machine, which a server does not know. */
  protected readonly isApple = signal(false);
  private readonly keys = computed(() =>
    Object.entries(this.shortcuts).map(([tool, shortcuts]) => ({
      tool,
      shortcuts: shortcuts.map((keys) => ɵreadShortcut(keys, this.isApple())),
    })),
  );

  constructor() {
    super();
    ɵvalidateOnChange(
      () => [this.maxLength(), this.queue.isPending(), this.queue.failedCount()],
      () => this.onValidatorChange(),
    );
    afterNextRender(() => this.isApple.set(ɵisApple(this.document.defaultView!)));
    afterRenderEffect((onCleanup) => {
      if (this.fullscreen())
        onCleanup(ɵmaximize(this.host, this.stack, () => this.fullscreen.set(false)));
    });
    inject(DestroyRef).onDestroy(() => this.queue.remove(untracked(this.uploads)));
  }

  /** Whether people can change the text now. */
  protected abstract readonly canWrite: Signal<boolean>;
  /** How long the text of a value is. */
  protected abstract lengthOf(value: string): number;
  /** Shows where the files will be in the text. */
  protected abstract hold(files: readonly BsUploadFile<R>[]): void;
  /** The file is at this address now. */
  protected abstract finish(file: BsUploadFile<R>, url: string): void;
  /** Takes the place of a file out of the text. */
  protected abstract letGo(file: BsUploadFile<R>): void;
  abstract focus(): void;

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  validate({ value }: AbstractControl<string | null>): ValidationErrors | null {
    const requiredLength = untracked(this.maxLength);
    const actualLength = requiredLength === undefined || !value ? 0 : this.lengthOf(value);
    const count = untracked(this.queue.failedCount);
    const errors: ValidationErrors = {
      ...(requiredLength !== undefined &&
        actualLength > requiredLength && { maxlength: { requiredLength, actualLength } }),
      ...(untracked(this.queue.isPending) && { bsUploading: true }),
      ...(count && { bsUploadFailed: { count } }),
    };
    return Object.keys(errors).length ? errors : null;
  }

  /** Sends files, and puts them where the caret is. */
  upload(files: readonly File[]): void {
    if (!untracked(this.uploadFn) || !untracked(this.canWrite) || !files.length) return;
    const added: BsUploadFile<R>[] = [];
    const refused: BsUploadRejection[] = [];
    for (const file of files) {
      const reason = ɵrefuseFile(file, this.accept(), untracked(this.maxFileSize));
      if (reason) refused.push({ file, reason });
      else added.push(ɵtoUploadFile<R>(file, { showPreview: true }));
    }
    this.refused.set(refused);
    if (refused.length) this.alarm(untracked(this.messages).join(' '));
    for (const rejection of refused) this.fileRejected.emit(rejection);
    if (!added.length) return;
    this.queue.add(added);
    this.hold(added);
    this.queue.enqueue(added.map(({ id }) => id));
  }

  /** Stops one, or takes one away that failed. */
  cancelUpload(id: string): void {
    const file = untracked(this.uploads).find((item) => item.id === id);
    if (!file) return;
    this.queue.cancel([id]);
    this.letGo(file);
    this.queue.remove([file]);
  }

  /** Sends one again that failed. */
  retryUpload(id: string): void {
    this.queue.retry(id);
  }

  protected toolFor(event: KeyboardEvent): string | undefined {
    const fits = (keys: readonly string[]) => ɵfitsShortcut(event, keys);
    return this.keys().find(({ shortcuts }) => shortcuts.some(fits))?.tool;
  }

  /** For `aria-keyshortcuts`. */
  protected keysOf(tool: string): string | null {
    return this.firstKeys(tool)?.join('+') ?? null;
  }

  protected titleOf(tool: string, label: string): string {
    const keys = this.firstKeys(tool);
    return keys ? `${label} (${ɵwriteShortcut(keys, this.isApple())})` : label;
  }

  private firstKeys(tool: string): string[] | undefined {
    return this.keys().find((shortcut) => shortcut.tool === tool)?.shortcuts[0];
  }

  /** Escape goes back to the text. In a menu, it only closes the menu. */
  protected leaveTools(event: Event): void {
    const menu = (event.target as Element).closest('[popover], [aria-expanded="true"]');
    if (menu && (event.currentTarget as Element).contains(menu)) return;
    // Else it would leave the full screen as well.
    event.preventDefault();
    this.focus();
  }

  /** Lets people choose files. */
  protected browse(accept = this.accept()): void {
    const picker = (this.picker = this.document.createElement('input'));
    picker.type = 'file';
    picker.multiple = true;
    picker.accept = accept;
    picker.onchange = () => this.upload([...picker.files!]);
    picker.click();
  }

  /** Files that were copied. Many programs give a picture of a text along with the text. */
  protected copiedFiles(data: DataTransfer | null): File[] {
    return !data || data.types.includes('text/plain') ? [] : [...data.files];
  }

  protected numeral(value: number): string {
    return this.numbers.format(value);
  }

  protected onDragEnter(event: DragEvent): void {
    if (!hasFiles(event)) return;
    this.lastEntered = event.target;
    this.isDragging.set(this.takesFiles());
  }

  protected onDragOver(event: DragEvent): void {
    if (!hasFiles(event)) return;
    // Also when it takes none: the browser would leave the page for the file, and lose the text.
    event.preventDefault();
    event.dataTransfer!.dropEffect = this.takesFiles() ? 'copy' : 'none';
  }

  protected onDragLeave({ target }: DragEvent): void {
    if (target === this.lastEntered) this.isDragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    if (!hasFiles(event)) return;
    event.preventDefault();
    this.isDragging.set(false);
    this.upload([...event.dataTransfer!.files]);
  }

  private takesFiles(): boolean {
    return !!this.uploadFn() && untracked(this.canWrite);
  }

  /** A method of input would lose what somebody is composing, if the text changed under it. */
  protected whenIdle(run: () => void): void {
    run();
  }

  private onEnd(file: BsUploadFile<R>): void {
    if (file.status === 'error') {
      this.alarm(this.uploadLabels.failed(file.name));
      this.uploadError.emit(file);
    } else this.whenIdle(() => this.arrive(file));
  }

  private arrive(file: BsUploadFile<R>): void {
    const response = file.response as R;
    const { url } = (response ?? {}) as { url?: string };
    const address =
      untracked(this.uploadUrl)?.(response, file) ??
      (typeof response === 'string' ? response : url);
    if (address) this.finish(file, address);
    else {
      this.letGo(file);
      console.error('The answer to an upload has no address. Say where it is with [uploadUrl].');
    }
    this.queue.remove([file]);
    this.say(this.uploadLabels.uploaded(file.name));
    this.uploadSuccess.emit(file);
  }
}
