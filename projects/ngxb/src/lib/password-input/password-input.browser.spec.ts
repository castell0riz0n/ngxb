import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideBsConfig } from '@whiteink/ngxb';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsPasswordInput, BsPasswordRule, BsPasswordRules, BsPasswordToggle } from './public-api';

@Component({
  imports: [BsPasswordInput, BsPasswordRules, BsPasswordToggle, ReactiveFormsModule],
  template: `
    <h1>New password</h1>
    <form (submit)="$event.preventDefault()">
      <label for="password">Password</label>
      <div class="form-control form-adorn form-adorn-end">
        <input
          id="password"
          class="form-ghost"
          bsPasswordInput
          #field="bsPasswordInput"
          [(visible)]="visible"
          [formControl]="control"
        />
        <button id="toggle" class="btn-icon" [bsPasswordToggle]="field">o</button>
      </div>
      <bs-password-rules #list [password]="control.value" [rules]="rules" />
      <output>{{ list.isMet() }}</output>
      <button id="save" class="btn-outline">Save</button>
    </form>
    <form (submit)="$event.preventDefault()">
      <button id="other" class="btn-outline">Go</button>
    </form>
  `,
})
class Host {
  readonly visible = signal(false);
  readonly control = new FormControl('abc');
  readonly rules: BsPasswordRule[] = [
    { label: 'At least 4 characters', test: (password) => password.length >= 4 },
    { label: 'A letter', test: (password) => /\p{L}/u.test(password) },
  ];
}

const input = () => el<HTMLInputElement>('#password');
const toggle = () => el('#toggle');
const rules = () =>
  [...document.querySelectorAll('li')].map((rule) => rule.textContent.replace(/\s+/g, ' ').trim());

afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

describe('bsPasswordInput', () => {
  it('shows and hides the password, and leaves the caret where it is', async () => {
    const page = await Page.open(Host);
    expect(input().type).toBe('password');
    expect(toggle().ariaLabel).toBe('Show password');
    expect(toggle().getAttribute('aria-controls')).toBe('password');
    await page.click('#password');
    input().setSelectionRange(1, 1);
    await page.click('#toggle');
    expect(input().type).toBe('text');
    expect(page.host.visible()).toBe(true);
    expect(toggle().ariaLabel).toBe('Hide password');
    expect(document.activeElement).toBe(input());
    await page.press('x');
    expect(page.host.control.value).toBe('axbc');
    page.host.visible.set(false);
    await page.settle();
    expect(input().type).toBe('password');
  });

  it('is hidden again when the form is sent', async () => {
    const page = await Page.open(Host, (host) => host.visible.set(true));
    expect(input().type).toBe('text');
    await page.click('#other');
    expect(input().type).toBe('text');
    // The browser looks at the fields right after the event, before anything is drawn.
    const types: string[] = [];
    window.addEventListener('submit', () => types.push(input().type), { once: true });
    await page.click('#save');
    expect(types).toEqual(['password']);
    expect(input().type).toBe('password');
    expect(page.host.visible()).toBe(false);
  });

  it('says of every rule whether it is met', async () => {
    const page = await Page.open(Host);
    expect(rules()).toEqual(['At least 4 characters (not met)', 'A letter (met)']);
    expect(el('output').textContent).toBe('false');
    await page.click('#password');
    await page.press('{End}d');
    expect(rules()[0]).toBe('At least 4 characters (met)');
    expect(el('output').textContent).toBe('true');
    page.host.control.reset();
    await page.settle();
    expect(rules()[1]).toBe('A letter (not met)');
  });

  it('speaks the language of the page', async () => {
    const labels = { show: 'نمایش گذرواژه', met: 'درست' };
    TestBed.configureTestingModule({ providers: [provideBsConfig({ passwordInput: { labels } })] });
    await Page.open(Host);
    expect(toggle().ariaLabel).toBe('نمایش گذرواژه');
    expect(rules()[1]).toBe('A letter (درست)');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(Host);
    await expectAccessible();
    page.host.visible.set(true);
    await page.settle();
    await expectAccessible();
  });
});
