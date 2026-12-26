/** Whether the file fits `accept`, by the rules of the attribute of an input. */
export function matchesAccept({ name, type }: File, accept: string): boolean {
  const kinds = accept
    .split(',')
    .map((kind) => kind.trim().toLowerCase())
    .filter(Boolean);
  if (!kinds.length) return true;
  return kinds.some((kind) => {
    if (kind.startsWith('.')) return name.toLowerCase().endsWith(kind);
    if (kind === '*/*') return true;
    if (kind.endsWith('/*')) return type.toLowerCase().startsWith(kind.slice(0, -1));
    return type.toLowerCase() === kind;
  });
}

/** Such as `1.5 MB`. A megabyte has 1024 kilobytes, as in most systems. */
export function formatSize(bytes: number, locale: string): string {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'];
  let size = bytes;
  let unit = 0;
  // From 1023.95, it would be written as 1,024.
  while (size >= 1023.95 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: units[unit],
    unitDisplay: unit ? 'short' : 'long',
    maximumFractionDigits: 1,
  }).format(size);
}

/** A file, and where it was in its folder. */
export interface Found {
  file: File;
  path: string;
  /** A folder where none is wanted. */
  isFolder?: boolean;
}

/** What was dropped, with everything in its folders if they are wanted. */
export async function readDropped(data: DataTransfer, withFolders: boolean): Promise<Found[]> {
  // The browser forgets all of it at the first `await`.
  const dropped = [...data.items]
    .filter(({ kind }) => kind === 'file')
    .map((item) => ({ entry: item.webkitGetAsEntry(), file: item.getAsFile() }));
  const found: Found[] = [];
  for (const { entry, file } of dropped) {
    if (entry?.isDirectory && withFolders) found.push(...(await readFolder(entry)));
    else if (entry?.isDirectory) {
      const folder = file ?? new File([], entry.name);
      found.push({ file: folder, path: entry.name, isFolder: true });
    } else if (file) found.push({ file, path: file.name });
  }
  return found;
}

async function readFolder(entry: FileSystemEntry): Promise<Found[]> {
  if (!entry.isDirectory) {
    // One that cannot be read does not keep the others out.
    const file = await new Promise<File | null>((resolve) =>
      (entry as FileSystemFileEntry).file(resolve, () => resolve(null)),
    );
    return file ? [{ file, path: entry.fullPath.replace(/^\//, '') }] : [];
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const found: Found[] = [];
  // It gives some at a time, and none at the end.
  for (;;) {
    const entries = await new Promise<FileSystemEntry[]>((resolve) =>
      reader.readEntries(resolve, () => resolve([])),
    );
    if (!entries.length) return found;
    for (const child of entries) found.push(...(await readFolder(child)));
  }
}
