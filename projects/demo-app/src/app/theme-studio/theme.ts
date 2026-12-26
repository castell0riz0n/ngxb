/** The theme of the studio: what is chosen, what is stored, and the CSS that it gives. */

export const COLORS = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'] as const;
export type ThemeColor = (typeof COLORS)[number];

export const SURFACES = {
  default: null,
  slate: { bg: ['#ffffff', '#0f172a'], bg1: ['#f8fafc', '#131c31'], fg: ['#0f172a', '#f1f5f9'] },
  warm: { bg: ['#fffdf8', '#1c1917'], bg1: ['#faf5eb', '#231f1d'], fg: ['#292524', '#f5f5f4'] },
} as const;
export const FONTS = {
  system: null,
  humanist: "'Segoe UI', Candara, 'Noto Sans', Verdana, sans-serif",
  serif: "Georgia, Cambria, 'Times New Roman', serif",
  mono: "ui-monospace, 'Cascadia Code', Consolas, monospace",
} as const;
export const RADII = ['sharp', 'rounded', 'pill'] as const;
export const DENSITIES = ['comfortable', 'compact'] as const;
export const SCHEMES = ['auto', 'light', 'dark'] as const;

export interface ThemeChoices {
  colors: Record<ThemeColor, string>;
  radius: (typeof RADII)[number];
  surface: keyof typeof SURFACES;
  font: keyof typeof FONTS;
  density: (typeof DENSITIES)[number];
  scheme: (typeof SCHEMES)[number];
}

/** Bootstrap 6's own colours in sRGB. It writes them as oklch(); secondary is its light one. */
export const DEFAULTS: ThemeChoices = {
  colors: {
    primary: '#0087fe',
    secondary: '#e4e7ea',
    success: '#00b15a',
    danger: '#e62845',
    warning: '#ffc900',
    info: '#00b4f8',
  },
  radius: 'rounded',
  surface: 'default',
  font: 'system',
  density: 'comfortable',
  scheme: 'auto',
};

const HEX = /^#[0-9a-f]{6}$/i;
const own = <T extends object>(map: T, key: unknown): key is keyof T =>
  typeof key === 'string' && Object.hasOwn(map, key);
const oneOf = <T extends string>(list: readonly T[], value: unknown, or: T): T =>
  list.find((item) => item === value) ?? or;

/** What was stored, with every value that is not one of ours replaced by the default. */
export function readChoices(text: string | null | undefined): ThemeChoices {
  let stored: Record<string, unknown> = {};
  try {
    stored = Object(JSON.parse(text ?? '{}'));
  } catch {
    // Not JSON: the defaults.
  }
  const colors: Record<string, unknown> = Object(stored['colors']);
  const pick = (name: ThemeColor) => {
    const value = Object.hasOwn(colors, name) ? colors[name] : null;
    return typeof value === 'string' && HEX.test(value)
      ? value.toLowerCase()
      : DEFAULTS.colors[name];
  };
  return {
    colors: Object.fromEntries(COLORS.map((name) => [name, pick(name)])) as ThemeChoices['colors'],
    radius: oneOf(RADII, stored['radius'], DEFAULTS.radius),
    surface: own(SURFACES, stored['surface']) ? stored['surface'] : DEFAULTS.surface,
    font: own(FONTS, stored['font']) ? stored['font'] : DEFAULTS.font,
    density: oneOf(DENSITIES, stored['density'], DEFAULTS.density),
    scheme: oneOf(SCHEMES, stored['scheme'], DEFAULTS.scheme),
  };
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast of WCAG between two colours as #rrggbb, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Black or white, whichever is read better on the colour. One of them always reaches 4.5. */
export function readableOn(hex: string): '#000000' | '#ffffff' {
  return contrast(hex, '#000000') >= contrast(hex, '#ffffff') ? '#000000' : '#ffffff';
}

/** The chosen colours that do not reach 4.5 to 1 as text on the light page. Bootstrap's own are left alone. */
export function warnings(choices: ThemeChoices): ThemeColor[] {
  const page = SURFACES[choices.surface]?.bg[0] ?? '#ffffff';
  return COLORS.filter(
    (name) =>
      choices.colors[name] !== DEFAULTS.colors[name] && contrast(choices.colors[name], page) < 4.5,
  );
}

const WHITE_TEXT: readonly ThemeColor[] = ['primary', 'success', 'danger'];
// Bootstrap 6's own scale, in rem.
const RADIUS = [0.125, 0.1875, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];

/** The variables of Bootstrap 6 that the choices change, in the order of the file. */
export function themeVariables(choices: ThemeChoices): [name: string, value: string][] {
  const out: [string, string][] = [];
  for (const name of COLORS) {
    const color = choices.colors[name];
    if (color === DEFAULTS.colors[name]) {
      // Bootstrap's own blue, green and red have white text, which does not reach 4.5 to 1.
      if (WHITE_TEXT.includes(name) && readableOn(color) !== '#ffffff') {
        // With the colour, so that the pair also holds inside another theme.
        out.push([`--bs-${name}-bg`, color], [`--bs-${name}-contrast`, readableOn(color)]);
      }
      continue;
    }
    const mix = (share: number, other: string) =>
      `color-mix(in oklch, ${color} ${share}%, ${other})`;
    out.push(
      [`--bs-${name}-base`, color],
      [`--bs-${name}-bg`, color],
      [`--bs-${name}-contrast`, readableOn(color)],
      [`--bs-${name}-fg`, `light-dark(${mix(80, '#000')}, ${mix(60, '#fff')})`],
      [`--bs-${name}-fg-emphasis`, `light-dark(${mix(50, '#000')}, ${mix(35, '#fff')})`],
      [`--bs-${name}-bg-subtle`, `light-dark(${mix(15, '#fff')}, ${mix(35, '#000')})`],
      [`--bs-${name}-bg-muted`, `light-dark(${mix(30, '#fff')}, ${mix(50, '#000')})`],
      [`--bs-${name}-border`, `light-dark(${mix(45, '#fff')}, ${mix(80, '#000')})`],
      [`--bs-${name}-focus-ring`, mix(55, 'var(--bs-bg-body)')],
    );
  }
  if (choices.radius !== 'rounded') {
    RADIUS.forEach((rem, index) =>
      out.push([`--bs-radius-${index + 1}`, choices.radius === 'sharp' ? '0' : `${rem * 3}rem`]),
    );
  }
  const surface = SURFACES[choices.surface];
  if (surface) {
    out.push(
      ['--bs-bg-body', `light-dark(${surface.bg.join(', ')})`],
      ['--bs-bg-1', `light-dark(${surface.bg1.join(', ')})`],
      ['--bs-fg-body', `light-dark(${surface.fg.join(', ')})`],
    );
  }
  const font = FONTS[choices.font];
  if (font) out.push(['--bs-body-font-family', font]);
  if (choices.density === 'compact') {
    out.push(
      ['--bs-btn-input-padding-y', '0.1875rem'],
      ['--bs-btn-input-padding-x', '0.5rem'],
      ['--bs-btn-input-min-height', '2rem'],
    );
  }
  return out;
}

/** The CSS to copy: one rule for the whole page. */
export function themeCss(choices: ThemeChoices): string {
  const lines = themeVariables(choices).map(([name, value]) => `  ${name}: ${value};`);
  return `:root {\n${lines.join('\n')}\n}\n`;
}
