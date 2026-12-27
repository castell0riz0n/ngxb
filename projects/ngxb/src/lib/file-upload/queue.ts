import { computed, signal, untracked } from '@angular/core';
import { Subscription } from 'rxjs';
import { send } from './sending';
import type { BsUploadEvent, BsUploadFile, BsUploadFn } from './types';

/** What browsers draw and nothing else. An SVG could hold scripts and links. */
const PICTURES = /^image\/(png|jpeg|gif|webp|avif|bmp)$/;

let count = 0;

/** A file that is not sent yet. Its preview has to be revoked, which the queue does. */
export function ɵtoUploadFile<R>(
  file: File,
  { path = file.name, showPreview = false } = {},
): BsUploadFile<R> {
  const { name, size, type } = file;
  const previewUrl = showPreview && PICTURES.test(type) ? URL.createObjectURL(file) : undefined;
  const id = `bs-upload-${++count}`;
  return { id, file, name, size, type, path, status: 'queued', progress: 0, previewUrl };
}

export interface ɵUploadQueueOptions<R> {
  /** Asked for each file, when its turn comes. */
  sender: () => BsUploadFn<R>;
  concurrency: () => number;
  onStart: (file: BsUploadFile<R>) => void;
  onProgress: (file: BsUploadFile<R>) => void;
  /** It has arrived or failed. */
  onEnd: (file: BsUploadFile<R>) => void;
  onCancel: (file: BsUploadFile<R>) => void;
}

/** Sends files, some at a time, and knows how far each one is. */
export class ɵUploadQueue<R> {
  private readonly list = signal<readonly BsUploadFile<R>[]>([]);
  readonly files = this.list.asReadonly();
  /** Those that start as soon as others are done, in order. */
  private readonly waiting = signal<readonly string[]>([]);
  /** How to stop each one that is sent now. */
  private readonly running = new Map<string, () => void>();
  readonly isPending = computed(
    () => this.waiting().length > 0 || this.list().some(({ status }) => status === 'uploading'),
  );
  readonly failedCount = computed(
    () => this.list().filter(({ status }) => status === 'error').length,
  );

  constructor(private readonly options: ɵUploadQueueOptions<R>) {}

  /** They wait for `enqueue`. */
  add(files: readonly BsUploadFile<R>[]): void {
    this.list.update((items) => [...items, ...files]);
  }

  /** Also cancels them. Call `startNext` afterwards. */
  remove(files: readonly BsUploadFile<R>[]): void {
    const ids = files.map(({ id }) => id);
    this.halt(ids);
    this.revoke(files);
    this.list.update((items) => items.filter(({ id }) => !ids.includes(id)));
  }

  enqueue(ids: readonly string[]): void {
    const queued = this.idsOf('queued').filter((id) => ids.includes(id));
    this.waiting.update((waiting) => [...new Set([...waiting, ...queued])]);
    this.startNext();
  }

  /** Sends one again that failed or was canceled, from the start. */
  retry(id: string): void {
    if (![...this.idsOf('error'), ...this.idsOf('canceled')].includes(id)) return;
    this.change(id, { status: 'queued', progress: 0, error: undefined });
    this.enqueue([id]);
  }

  cancel(ids: readonly string[]): void {
    const canceled = this.halt(ids).map((id) => this.change(id, { status: 'canceled' }));
    for (const item of canceled) this.options.onCancel(item);
    this.startNext();
  }

  /** Whether it is sent or about to be. */
  isSent({ id, status }: BsUploadFile): boolean {
    return status === 'uploading' || (status === 'queued' && this.waiting().includes(id));
  }

  idsOf(status: BsUploadFile['status']): string[] {
    return untracked(this.list)
      .filter((item) => item.status === status)
      .map(({ id }) => id);
  }

  /** The browser cannot draw it. */
  dropPreview(file: BsUploadFile<R>): void {
    this.revoke([file]);
    this.change(file.id, { previewUrl: undefined });
  }

  startNext(): void {
    const limit = Math.max(untracked(this.options.concurrency), 1);
    for (;;) {
      const [id, ...others] = untracked(this.waiting);
      if (!id || this.running.size >= limit) return;
      this.waiting.set(others);
      this.start(id);
    }
  }

  private start(id: string): void {
    const abort = new AbortController();
    const upload = new Subscription();
    const { signal } = abort;
    this.running.set(id, () => {
      this.running.delete(id);
      upload.unsubscribe();
      abort.abort();
    });
    const item = this.change(id, { status: 'uploading' });
    this.options.onStart(item);
    let response: R | undefined;
    const take = (event: BsUploadEvent<R>) => {
      // From a Promise, it may still come after the end.
      if (signal.aborted || upload.closed) return;
      if (event.type === 'response') response = event.body;
      else this.setProgress(id, event.loaded, event.total ?? item.size);
    };
    const end = (change: Partial<BsUploadFile<R>>) => {
      this.running.delete(id);
      this.options.onEnd(this.change(id, change));
      this.startNext();
    };
    // Whoever hears of the start may have canceled it.
    if (signal.aborted) return;
    const progress = (loaded: number, total?: number) => take({ type: 'progress', loaded, total });
    upload.add(
      send(untracked(this.options.sender), { signal, item, progress }).subscribe({
        next: take,
        error: (error: unknown) => end({ status: 'error', error }),
        complete: () => end({ status: 'success', progress: 100, response }),
      }),
    );
  }

  private setProgress(id: string, loaded: number, total: number): void {
    const progress = Math.min(Math.floor((loaded / total) * 100) || 0, 100);
    this.options.onProgress(this.change(id, { progress }));
  }

  private change(id: string, change: Partial<BsUploadFile<R>>): BsUploadFile<R> {
    let changed!: BsUploadFile<R>;
    this.list.update((items) =>
      items.map((item) => (item.id === id ? (changed = { ...item, ...change }) : item)),
    );
    return changed;
  }

  private revoke(files: readonly BsUploadFile[]): void {
    for (const { previewUrl } of files) if (previewUrl) URL.revokeObjectURL(previewUrl);
  }

  /** Stops those that are sent or wait for it, and gives their ids. */
  private halt(ids: readonly string[]): string[] {
    const waiting = untracked(this.waiting);
    const halted = ids.filter((id) => waiting.includes(id) || this.running.has(id));
    this.waiting.set(waiting.filter((id) => !halted.includes(id)));
    for (const id of halted) this.running.get(id)?.();
    return halted;
  }
}
