import { Component, signal, ViewEncapsulation } from '@angular/core';
import { BsAlert } from '@whiteink/ngxb/alert';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';

@Component({
  imports: [BsAlert],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['./theme-signal.css', './theme-slate-indigo.css'],
  template: `
    <div class="p-3" [attr.data-ngxb-theme]="theme()" [style.color-scheme]="scheme()">
      <h1>Theme</h1>
      <a href="#here">A link</a>
      <p class="fg-2">Less</p>
      <p class="fg-3">Least</p>
      <p class="bg-2 fg-3">Least, on a surface</p>
      <input type="checkbox" class="check" checked aria-label="Chosen" />
      @for (role of roles; track role) {
        <div>
          <button type="button" [class]="'btn-solid theme-' + role">Solid</button>
          <button type="button" [class]="'btn-outline theme-' + role">Outline</button>
          <button type="button" [class]="'btn-subtle theme-' + role">Subtle</button>
          <span [class]="'badge theme-' + role">Badge</span>
        </div>
      }
      <div bsAlert class="theme-warning">Mind the tide</div>
      <input class="form-control" aria-label="Name" />
    </div>
  `,
})
class Host {
  readonly roles = ['primary', 'success', 'danger', 'warning', 'secondary'];
  readonly theme = signal('signal');
  readonly scheme = signal('light');
}

describe.each(['signal', 'slate-indigo'])('the theme %s', (theme) => {
  it.each(['light', 'dark'])('gives a part of the page all of its colours, %s', async (scheme) => {
    await Page.open(Host, (host) => {
      host.theme.set(theme);
      host.scheme.set(scheme);
    });
    // Controls fade to their colours.
    await Promise.allSettled(document.getAnimations().map(({ finished }) => finished));
    const probe = document.createElement('i');
    el('[data-ngxb-theme]').append(probe);
    const colorOf = (value: string) => {
      probe.style.color = value;
      return getComputedStyle(probe).color;
    };
    const base = colorOf('var(--bs-primary-base)');
    expect(getComputedStyle(el('.check')).backgroundColor).toBe(base);
    const link = scheme === 'light' ? base : colorOf('var(--bs-primary-fg)');
    expect(getComputedStyle(el('a')).color).toBe(link);
    probe.style.outline = 'var(--bs-focus-ring)';
    expect(getComputedStyle(probe).outlineColor).toBe(colorOf('var(--bs-primary-focus-ring)'));
    probe.remove();
    if (theme === 'signal') await expectAccessible();
  });
});
