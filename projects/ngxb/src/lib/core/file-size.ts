const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'];

/**
 * Such as `1.5 MB`. A megabyte has 1024 kilobytes, as in most systems, or 1000 with that `base`.
 */
export function ɵformatSize(
  bytes: number,
  locale: string,
  base: 1000 | 1024 = 1024,
  digits = 1,
): string {
  let size = Math.abs(bytes);
  let unit = 0;
  // From 1023.95, it would be written as 1,024.
  while (size >= base - 0.5 / 10 ** digits && unit < UNITS.length - 1) {
    size /= base;
    unit++;
  }
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: UNITS[unit],
    unitDisplay: unit ? 'short' : 'long',
    maximumFractionDigits: digits,
  }).format(bytes < 0 ? -size : size);
}
