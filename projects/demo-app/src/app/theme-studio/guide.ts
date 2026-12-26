/** The steps of the guide. Every name here is one of Bootstrap 6 alpha 2 or of the library. */
export const GUIDE: { title: string; text: string; code?: string }[] = [
  {
    title: 'How the library sits on Bootstrap 6',
    text: 'The components draw themselves with Bootstrap 6 classes, and those read CSS variables. Bootstrap keeps its CSS in cascade layers; a rule of yours outside every layer wins without !important. The names are not those of Bootstrap 5: --bs-primary is now --bs-primary-bg with --bs-primary-contrast, --bs-primary-fg, --bs-primary-bg-subtle, --bs-primary-border and --bs-primary-focus-ring; --bs-body-bg and --bs-body-color are --bs-bg-body and --bs-fg-body; --bs-border-radius is the scale --bs-radius-1 to --bs-radius-9 and --bs-radius-pill; --bs-font-sans-serif is --bs-body-font-family.',
  },
  {
    title: 'Step 1: a file for your theme, light and dark',
    text: 'In Bootstrap 6, data-bs-theme only sets color-scheme to light or dark, and every colour is a light-dark() pair. So give your theme an attribute of its own and write each colour as a pair: one rule then serves both, and "light", "dark" and the system keep working.',
    code: `/* my-theme.css */
[data-theme='my-theme'] {
  --bs-bg-body: light-dark(#ffffff, #0f172a);
  --bs-fg-body: light-dark(#0f172a, #f1f5f9);
}`,
  },
  {
    title: 'Step 2: colours, type, corners and components',
    text: 'Override the role, not the button. The scheduler and the timeline read --ngxb-scheduler-event-radius and --ngxb-timeline-grid-color; the toast reads Bootstrap’s --bs-toast-box-shadow, which Bootstrap sets on .toast itself, so set it there too. The library ships one such file to start from: @whiteink/ngxb/themes/theme-slate-indigo.css.',
    code: `[data-theme='my-theme'] {
  --bs-primary-base: #4f46e5;
  --bs-primary-bg: #4f46e5;
  --bs-primary-contrast: #fff;
  --bs-primary-fg: light-dark(#4338ca, #a5b4fc);
  --bs-primary-bg-subtle: light-dark(#e0e7ff, #312e81);
  --bs-primary-border: light-dark(#a5b4fc, #4f46e5);
  --bs-primary-focus-ring: color-mix(in oklch, #6366f1 60%, var(--bs-bg-body));
  --bs-body-font-family: 'Inter', system-ui, sans-serif;
  --bs-radius-5: 0.625rem;
  --bs-btn-input-padding-y: 0.1875rem; /* compact */
  --ngxb-scheduler-event-radius: var(--bs-radius-5);
  --ngxb-timeline-grid-color: light-dark(#e2e8f0, #334155);
}
/* A variable that Bootstrap sets on a component needs the component. */
[data-theme='my-theme'] .toast {
  --bs-toast-box-shadow: var(--bs-box-shadow-lg);
}`,
  },
  {
    title: 'Step 3: load it after Bootstrap',
    text: 'In the styles of angular.json, or with @import in styles.css. The order matters only between files outside layers; Bootstrap’s layers lose either way.',
    code: `"styles": [
  "node_modules/bootstrap/dist/css/bootstrap.css",
  "node_modules/@whiteink/ngxb/themes/theme-slate-indigo.css",
  "src/my-theme.css",
  "src/styles.css"
]`,
  },
  {
    title: 'Step 4: switch at runtime',
    text: 'Two attributes on <html>: yours for the theme, Bootstrap’s for light or dark. Without data-bs-theme the system decides.',
    code: `@Service()
export class Themes {
  readonly theme = signal<'none' | 'my-theme' | 'slate-indigo'>('none');
  readonly scheme = signal<'auto' | 'light' | 'dark'>('auto');

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    effect(() => {
      const theme = this.theme();
      // The shipped file listens to data-ngxb-theme="slate-indigo".
      if (theme === 'none') root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', theme);
    });
    effect(() => {
      const scheme = this.scheme();
      if (scheme === 'auto') root.removeAttribute('data-bs-theme');
      else root.setAttribute('data-bs-theme', scheme);
    });
  }
}`,
  },
  {
    title: 'Step 5: contrast, and both directions',
    text: 'Text needs 4.5 to 1 against what is behind it (WCAG 1.4.3). Give every -bg its -contrast, check -fg on --bs-bg-body in light and in dark, and keep it visible where the keyboard is: with the ring, or with @whiteink/ngxb/themes/focus-fill.css and data-ngxb-focus="fill" on <html>, which fills instead. A theme of variables needs nothing for right to left; if you add rules, use logical properties such as margin-inline-start and border-start-start-radius, never left and right.',
    code: `/* Yellow needs dark text. */
--bs-warning-bg: #ffc107;
--bs-warning-contrast: #000;`,
  },
];
