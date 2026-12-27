import { ɵformatSize as formatSize } from '@whiteink/ngxb';
import { matchesAccept, readDropped } from './files';

const file = (name: string, type = '') => new File(['x'], name, { type });

describe('matchesAccept', () => {
  it.each([
    ['', file('a.exe'), true],
    [' , ', file('a.exe'), true],
    ['.png,.jpg', file('A.PNG'), true],
    ['.png,.jpg', file('a.gif', 'image/gif'), false],
    ['.png', file('png'), false],
    ['image/*', file('a', 'image/webp'), true],
    ['image/*', file('a.png'), false],
    ['image/*, .png', file('a.png'), true],
    ['application/pdf', file('a', 'application/pdf'), true],
    ['Application/PDF', file('a', 'application/pdf'), true],
    ['application/pdf', file('a.pdf', 'application/pdf2'), false],
    ['*/*', file('a'), true],
    ['.tar.gz', file('a.tar.gz', 'application/gzip'), true],
  ])('%s', (accept, candidate, expected) => {
    expect(matchesAccept(candidate, accept)).toBe(expected);
  });
});

describe('formatSize', () => {
  it.each([
    [0, 'en', '0 bytes'],
    [1, 'en', '1 byte'],
    [1023, 'en', '1,023 bytes'],
    [1024, 'en', '1 kB'],
    [1536, 'en', '1.5 kB'],
    [1024 * 1024 - 1, 'en', '1 MB'],
    [5 * 1024 * 1024, 'en', '5 MB'],
    [2.5 * 1024 ** 3, 'de', '2,5 GB'],
    [5000 * 1024 ** 4, 'en', '5,000 TB'],
  ])('writes %d in %s', (bytes, locale, expected) => {
    expect(formatSize(bytes, locale).replace(/\s/g, ' ')).toBe(expected);
  });
});

describe('readDropped', () => {
  const fileEntry = (path: string) => ({
    isDirectory: false,
    fullPath: path,
    file: (resolve: (file: File) => void) => resolve(file(path.split('/').at(-1)!)),
  });
  /** Gives two at a time, as browsers give a hundred. */
  const folderEntry = (path: string, children: object[]) => ({
    isDirectory: true,
    name: path.slice(1),
    fullPath: path,
    createReader: () => {
      const left = [...children];
      return { readEntries: (resolve: (entries: object[]) => void) => resolve(left.splice(0, 2)) };
    },
  });
  const drop = (...items: { entry: object | null; file: File | null; kind?: string }[]) =>
    ({
      items: items.map(({ entry, file, kind = 'file' }) => ({
        kind,
        webkitGetAsEntry: () => entry,
        getAsFile: () => file,
      })),
    }) as unknown as DataTransfer;
  const folder = folderEntry('/trip', [
    fileEntry('/trip/a.txt'),
    folderEntry('/trip/day 1', [fileEntry('/trip/day 1/b.txt')]),
    folderEntry('/trip/empty', []),
    {
      isDirectory: false,
      fullPath: '/trip/locked',
      file: (_: unknown, reject: () => void) => reject(),
    },
    fileEntry('/trip/c.txt'),
  ]);
  const data = () =>
    drop(
      { entry: fileEntry('/x.txt'), file: file('x.txt') },
      { entry: null, file: null, kind: 'string' },
      { entry: folder, file: null },
      { entry: null, file: file('y.txt') },
    );

  it('reads folders to the end, where they are wanted', async () => {
    const found = await readDropped(data(), true);
    expect(found.map(({ path }) => path)).toEqual([
      'x.txt',
      'trip/a.txt',
      'trip/day 1/b.txt',
      'trip/c.txt',
      'y.txt',
    ]);
    expect(found.some(({ isFolder }) => isFolder)).toBe(false);
  });

  it('marks them, where they are not', async () => {
    const found = await readDropped(data(), false);
    expect(found.map(({ path, isFolder }) => [path, !!isFolder])).toEqual([
      ['x.txt', false],
      ['trip', true],
      ['y.txt', false],
    ]);
  });
});
