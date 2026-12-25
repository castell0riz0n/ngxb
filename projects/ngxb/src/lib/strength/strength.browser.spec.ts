import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsStrength, BsStrengthLevel } from './public-api';

@Component({
  imports: [BsStrength],
  template: `
    <h1>New password</h1>
    <div class="strength" [bsStrength]="password()" [scorer]="scorer()" #strength="bsStrength">
      <div class="strength-segment"></div>
      <div class="strength-segment"></div>
      <div class="strength-segment"></div>
      <div class="strength-segment"></div>
    </div>
    <span class="strength-text" aria-live="polite" [attr.data-bs-strength]="strength.level()">{{
      strength.message()
    }}</span>
    <div class="strength-bar" [bsStrength]="password()" minLength="4"></div>
  `,
})
class Host {
  readonly password = signal<string | null>('');
  readonly scorer = signal<((password: string) => BsStrengthLevel) | undefined>(undefined);
}

const meter = () => el('.strength');
const active = () =>
  [...document.querySelectorAll('.strength-segment')].map((segment) =>
    segment.classList.contains('active'),
  );
const level = () => meter().dataset['bsStrength'];

afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

describe('bsStrength', () => {
  it('shows nothing for no password', async () => {
    const page = await Page.open(Host);
    expect(level()).toBeUndefined();
    expect(active()).toEqual([false, false, false, false]);
    expect(el('.strength-text').textContent).toBe('');
    expect(meter().getAttribute('aria-valuenow')).toBe('0');
    expect(meter().ariaValueText).toBeNull();
    page.host.password.set(null);
    await page.settle();
    expect(level()).toBeUndefined();
  });

  it.each([
    ['abc', 'weak'],
    // Long enough, and two kinds of characters.
    ['abcdefg1', 'fair'],
    ['Abcdefg1', 'fair'],
    ['Abcdefg1!', 'good'],
    ['Abcdefg1!?xyz', 'strong'],
    // Letters without upper and lower case count too, and so do other digits.
    ['گذرواژه', 'weak'],
    ['گذرواژه۱۲', 'fair'],
  ])('rates %s as %s', async (password, expected) => {
    await Page.open(Host, (host) => host.password.set(password));
    expect(level()).toBe(expected);
  });

  it('shows how far it is in every way', async () => {
    const page = await Page.open(Host, (host) => host.password.set('Abcdefg1!'));
    expect(active()).toEqual([true, true, true, false]);
    expect(el('.strength-text').textContent).toBe('Good');
    expect(meter().role).toBe('meter');
    expect(meter().ariaLabel).toBe('Password strength');
    expect(meter().getAttribute('aria-valuemin')).toBe('0');
    expect(meter().getAttribute('aria-valuemax')).toBe('4');
    expect(meter().getAttribute('aria-valuenow')).toBe('3');
    expect(meter().ariaValueText).toBe('Good');
    page.host.password.set('');
    await page.settle();
    expect(active()).toEqual([false, false, false, false]);
  });

  it('can ask for another length', async () => {
    await Page.open(Host, (host) => host.password.set('ab1'));
    const bar = el('.strength-bar');
    expect(bar.dataset['bsStrength']).toBe('weak');
    TestBed.resetTestingModule();
    await Page.open(Host, (host) => host.password.set('ab12'));
    expect(level()).toBe('weak');
    expect(el('.strength-bar').dataset['bsStrength']).toBe('fair');
  });

  it('can be rated by the page', async () => {
    const page = await Page.open(Host, (host) => {
      host.scorer.set((password) => (password === 'secret' ? 'weak' : 'strong'));
      host.password.set('secret');
    });
    expect(level()).toBe('weak');
    page.host.password.set('x');
    await page.settle();
    expect(level()).toBe('strong');
    page.host.password.set('');
    await page.settle();
    expect(level()).toBeUndefined();
  });

  it('speaks the language of the page', async () => {
    const labels = { name: 'قدرت گذرواژه', weak: 'ضعیف' };
    TestBed.configureTestingModule({ providers: [provideBsConfig({ strength: { labels } })] });
    await Page.open(Host, (host) => host.password.set('a'));
    expect(meter().ariaLabel).toBe('قدرت گذرواژه');
    expect(el('.strength-text').textContent).toBe('ضعیف');
  });

  it('keeps a name of your own', async () => {
    @Component({
      imports: [BsStrength],
      template: `<div class="strength-bar" bsStrength="abc" [attr.aria-label]="name"></div>`,
    })
    class Named {
      readonly name = 'How strong it is';
    }
    await Page.open(Named);
    expect(el('.strength-bar').ariaLabel).toBe('How strong it is');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    const page = await Page.open(Host);
    for (const password of ['', 'abc', 'abcdefg1', 'Abcdefg1!', 'Abcdefg1!?xyz']) {
      page.host.password.set(password);
      await page.settle();
      await expectAccessible();
    }
  });

  it('uses the class names of Bootstrap', () => {
    expect(styledClasses(/^strength/)).toEqual(
      expect.arrayContaining(['strength', 'strength-bar', 'strength-segment', 'strength-text']),
    );
  });
});
