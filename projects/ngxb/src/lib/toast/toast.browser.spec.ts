import { Component, effect, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsToast, BsToastDismiss } from './public-api';

@Component({
  imports: [BsToast, BsToastDismiss],
  template: `
    <h1>Trips</h1>
    <button id="before" class="btn-outline" tabindex="0">Before</button>
    <div
      id="toast"
      bsToast
      [(open)]="open"
      [autohide]="autohide()"
      [delay]="delay()"
      [animation]="animation()"
      [politeness]="politeness()"
      (shown)="log.push('shown')"
      (hidden)="log.push('hidden')"
    >
      <div class="toast-header">
        <strong class="me-auto">Saved</strong>
        <button id="x" class="btn-close" tabindex="0" bsToastDismiss aria-label="Close"></button>
      </div>
      <div class="toast-body">Your trip is saved.</div>
    </div>
  `,
})
class Host {
  readonly open = signal(true);
  readonly autohide = signal<boolean | undefined>(false);
  readonly delay = signal<number | undefined>(undefined);
  readonly animation = signal<boolean | undefined>(undefined);
  readonly politeness = signal<'polite' | 'assertive'>('polite');
  readonly log: string[] = [];
}

const toast = () => el('#toast');
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const isDrawn = () => toast().getClientRects().length > 0;

describe('[bsToast]', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('shows and hides with its input', async () => {
    const page = await Page.open(Host, (host) => host.open.set(false));
    expect(isDrawn()).toBe(false);
    page.host.open.set(true);
    await page.settle();
    expect(isDrawn()).toBe(true);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    page.host.open.set(false);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown', 'hidden']));
    expect(isDrawn()).toBe(false);
  });

  it('fades out before it goes', async () => {
    const page = await Page.open(Host);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    page.host.open.set(false);
    await page.settle();
    expect(toast().classList.contains('show')).toBe(false);
    expect(isDrawn()).toBe(true);
    expect(toast().getAnimations().length).toBeGreaterThan(0);
    await vi.waitFor(() => expect(isDrawn()).toBe(false));
  });

  it('may be shown again while it goes', async () => {
    const page = await Page.open(Host);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    page.host.open.set(false);
    await page.settle();
    page.host.open.set(true);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown', 'shown']));
    await wait(200);
    expect(isDrawn()).toBe(true);
    expect(page.host.log).toEqual(['shown', 'shown']);
  });

  it('does without fading when told to', async () => {
    await Page.open(Host, (host) => host.animation.set(false));
    expect(toast().classList.contains('toast-instant')).toBe(true);
    expect(toast().getAnimations()).toEqual([]);
  });

  it('goes by itself after a while', async () => {
    const page = await Page.open(Host, (host) => {
      host.autohide.set(undefined);
      host.delay.set(150);
    });
    expect(page.host.open()).toBe(true);
    await vi.waitFor(() => expect(page.host.open()).toBe(false));
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown', 'hidden']));
  });

  it('waits five seconds unless told otherwise', async () => {
    const timers = vi.spyOn(window, 'setTimeout');
    const page = await Page.open(Host, (host) => host.autohide.set(true));
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    expect(timers.mock.calls.map(([, ms]) => ms)).toContain(5000);
    timers.mockRestore();
  });

  it('stays while told not to go by itself, and goes once it may', async () => {
    const page = await Page.open(Host, (host) => host.delay.set(50));
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    await wait(200);
    expect(page.host.open()).toBe(true);
    page.host.autohide.set(true);
    await vi.waitFor(() => expect(page.host.open()).toBe(false));
  });

  it('stays while the mouse is on it', async () => {
    const page = await Page.open(Host);
    await userEvent.hover(el('.toast-body'));
    page.host.delay.set(100);
    page.host.autohide.set(true);
    await wait(400);
    expect(page.host.open()).toBe(true);
    await userEvent.hover(el('h1'));
    await vi.waitFor(() => expect(page.host.open()).toBe(false));
  });

  it('stays while focus is in it', async () => {
    const page = await Page.open(Host);
    el('#x').focus();
    page.host.delay.set(100);
    page.host.autohide.set(true);
    await wait(400);
    expect(page.host.open()).toBe(true);
    el('#before').focus();
    await vi.waitFor(() => expect(page.host.open()).toBe(false));
  });

  it('starts its time again when the mouse leaves', async () => {
    const page = await Page.open(Host, (host) => {
      host.autohide.set(true);
      host.delay.set(600);
    });
    await wait(400);
    toast().dispatchEvent(new MouseEvent('mouseleave'));
    await wait(400);
    expect(page.host.open()).toBe(true);
    await vi.waitFor(() => expect(page.host.open()).toBe(false));
  });

  it('closes with its button, and gives focus back', async () => {
    const page = await Page.open(Host);
    el('#before').focus();
    await page.press('{Tab}');
    expect(document.activeElement).toBe(el('#x'));
    await page.press('{Enter}');
    expect(page.host.open()).toBe(false);
    expect(document.activeElement).toBe(el('#before'));
  });

  it('is announced politely, or at once', async () => {
    const page = await Page.open(Host);
    const said = () =>
      ['role', 'aria-live', 'aria-atomic'].map((name) => toast().getAttribute(name));
    expect(said()).toEqual(['status', 'polite', 'true']);
    page.host.politeness.set('assertive');
    await page.settle();
    expect(said()).toEqual(['alert', 'assertive', 'true']);
  });

  it('takes its defaults from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ toast: { animation: false, delay: 50 } })],
    });
    const page = await Page.open(Host, (host) => host.autohide.set(undefined));
    expect(toast().classList.contains('toast-instant')).toBe(true);
    await vi.waitFor(() => expect(page.host.open()).toBe(false));
  });

  it('leaves nothing waiting when it is destroyed', async () => {
    const page = await Page.open(Host, (host) => {
      host.autohide.set(true);
      host.delay.set(100);
    });
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    page.fixture.destroy();
    await wait(200);
    expect(page.host.open()).toBe(true);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    const page = await Page.open(Host);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    await expectAccessible();
  });

  it('can be shown, although an effect has hidden it, and leaves a form alone', async () => {
    @Component({
      imports: [BsToast, BsToastDismiss],
      template: `<form (submit)="submits = submits + 1; $event.preventDefault()">
        <div bsToast [(open)]="open"><button id="x" bsToastDismiss>X</button></div>
      </form>`,
    })
    class Hiding {
      readonly open = signal(false);
      submits = 0;
      private readonly toast = viewChild.required(BsToast);
      constructor() {
        effect(() => this.toast().hide());
      }
    }
    const page = await Page.open(Hiding);
    page.host.open.set(true);
    await page.settle();
    expect(page.host.open()).toBe(true);
    el('#x').click();
    expect(page.host.submits).toBe(0);
    expect(page.host.open()).toBe(false);
  });

  it('only uses classes that Bootstrap has', () => {
    expect(styledClasses(/^toast/)).toEqual([
      'toast',
      'toast-body',
      'toast-container',
      'toast-header',
      'toast-instant',
      'toast-translucent',
    ]);
  });
});
