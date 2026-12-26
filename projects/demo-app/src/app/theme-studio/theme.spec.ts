// @ts-expect-error: TypeScript does not know the `loader` attribute yet.
import css from '../../../../../node_modules/bootstrap/dist/css/bootstrap.css' with {
  loader: 'text',
};
import {
  contrast,
  DEFAULTS,
  readableOn,
  readChoices,
  themeCss,
  themeVariables,
  warnings,
} from './theme';

describe('theme', () => {
  const UNCHANGED = themeCss(DEFAULTS);

  it('changes only the text on the three colours of Bootstrap that white cannot be read on', () => {
    expect(themeVariables(DEFAULTS)).toEqual([
      ['--bs-primary-bg', '#0087fe'],
      ['--bs-primary-contrast', '#000000'],
      ['--bs-success-bg', '#00b15a'],
      ['--bs-success-contrast', '#000000'],
      ['--bs-danger-bg', '#e62845'],
      ['--bs-danger-contrast', '#000000'],
    ]);
  });

  it('writes only variables that Bootstrap 6 reads', () => {
    const choices = readChoices(
      JSON.stringify({
        colors: {
          primary: '#4F46E5',
          secondary: '#111111',
          success: '#00ff00',
          danger: '#aa0000',
          warning: '#ffee00',
          info: '#00aaff',
        },
        radius: 'pill',
        surface: 'slate',
        font: 'serif',
        density: 'compact',
      }),
    );
    const names = themeVariables(choices).map(([name]) => name);
    expect(names.length).toBeGreaterThan(60);
    expect(names.filter((name) => !css.includes(`${name}:`))).toEqual([]);
    expect(themeCss(choices)).toContain(
      '  --bs-primary-bg: #4f46e5;\n  --bs-primary-contrast: #ffffff;',
    );
    expect(themeCss(choices)).toContain('--bs-warning-contrast: #000000;');
    expect(themeCss({ ...choices, radius: 'sharp' })).toContain('--bs-radius-9: 0;');
  });

  it('gives every colour a text that can be read on it', () => {
    for (const color of [
      '#000000',
      '#ffffff',
      '#777777',
      '#767676',
      '#ff0000',
      '#ffc107',
      '#4f46e5',
    ]) {
      expect(contrast(color, readableOn(color)), color).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
    expect(warnings(DEFAULTS)).toEqual([]);
    expect(
      warnings({ ...DEFAULTS, colors: { ...DEFAULTS.colors, info: '#ffff00', danger: '#aa0000' } }),
    ).toEqual(['info']);
  });

  it.each([
    null,
    '',
    'not json',
    '[]',
    '"text"',
    '{"colors":"red"}',
    '{"colors":{"primary":"red;} body{display:none}"},"radius":"huge","font":"constructor","surface":"__proto__"}',
    '{"colors":{"primary":"#12345","danger":"#1234567","info":5,"__proto__":{"primary":"#000000"}},"density":{},"scheme":"url(x)"}',
  ])('falls back to the defaults for %s', (text) => {
    expect(readChoices(text)).toEqual(DEFAULTS);
  });

  it('never lets a stored text into the CSS', () => {
    const css = themeCss(
      readChoices('{"colors":{"primary":"#fff;}</style><script>"},"font":"x;} *{}"}'),
    );
    expect(css).toBe(UNCHANGED);
  });
});
