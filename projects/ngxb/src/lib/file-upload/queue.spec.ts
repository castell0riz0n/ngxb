import { Subject } from 'rxjs';
import { ɵrefuseFile as refuseFile } from './files';
import { ɵtoUploadFile as toUploadFile, ɵUploadQueue as UploadQueue } from './queue';
import type { BsUploadContext, BsUploadEvent } from './types';

function setUp(concurrency = 1) {
  const log: string[] = [];
  const running = new Map<string, Subject<BsUploadEvent<string>>>();
  const contexts = new Map<string, BsUploadContext<string>>();
  const queue = new UploadQueue<string>({
    sender: () => (file, context) => {
      const events = new Subject<BsUploadEvent<string>>();
      running.set(file.name, events);
      contexts.set(file.name, context);
      return events;
    },
    concurrency: () => concurrency,
    onStart: ({ name }) => log.push(`start ${name}`),
    onProgress: ({ name, progress }) => log.push(`${progress} ${name}`),
    onEnd: ({ name, status }) => log.push(`${status} ${name}`),
    onCancel: ({ name }) => log.push(`cancel ${name}`),
  });
  const add = (...names: string[]) => {
    const items = names.map((name) => toUploadFile<string>(new File(['1234'], name)));
    queue.add(items);
    queue.enqueue(items.map(({ id }) => id));
    return items;
  };
  const succeed = (name: string) => {
    running.get(name)!.next({ type: 'response', body: `/${name}` });
    running.get(name)!.complete();
  };
  return { queue, log, running, contexts, add, succeed };
}

describe('the queue of uploads', () => {
  it('sends in order, as many at once as it may', () => {
    const { queue, log, running, add, succeed } = setUp();
    add('a', 'b');
    expect(queue.isPending()).toBe(true);
    running.get('a')!.next({ type: 'progress', loaded: 2 });
    succeed('a');
    succeed('b');
    expect(log).toEqual(['start a', '50 a', 'success a', 'start b', 'success b']);
    expect(queue.files().map(({ response }) => response)).toEqual(['/a', '/b']);
    expect(queue.isPending()).toBe(false);
  });

  it('counts what failed, and tries it again', () => {
    const { queue, log, running, add, succeed } = setUp();
    const [{ id }] = add('a');
    running.get('a')!.error(new Error('No'));
    expect(queue.failedCount()).toBe(1);
    queue.retry(id);
    expect(queue.failedCount()).toBe(0);
    succeed('a');
    expect(log).toEqual(['start a', 'error a', 'start a', 'success a']);
  });

  it('aborts what is canceled or removed, and goes on with the next', () => {
    const { queue, log, contexts, add } = setUp();
    const [a, b] = add('a', 'b', 'c');
    queue.cancel([a.id]);
    expect(contexts.get('a')!.signal.aborted).toBe(true);
    queue.remove([b]);
    queue.startNext();
    expect(contexts.get('b')!.signal.aborted).toBe(true);
    expect(log).toEqual(['start a', 'cancel a', 'start b', 'start c']);
    expect(queue.files().map(({ name }) => name)).toEqual(['a', 'c']);
  });
});

it('says why a file does not fit', () => {
  const file = new File(['12345'], 'a.png', { type: 'image/png' });
  expect(refuseFile(file, 'image/*', 5)).toBeNull();
  expect(refuseFile(file, '.pdf', 5)).toBe('type');
  expect(refuseFile(file, '', 4)).toBe('size');
  expect(refuseFile(file, '', undefined)).toBeNull();
});
