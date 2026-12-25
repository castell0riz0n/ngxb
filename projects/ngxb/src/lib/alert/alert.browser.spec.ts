import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsAlert, BsAlertDismiss } from './public-api';

@Component({
  imports: [BsAlert, BsAlertDismiss],
  template: `
    <h1>Trips</h1>
    @if (isThere()) {
      <div id="alert" bsAlert (closed)="onClosed()">
        <p>Check your dates.</p>
        <button id="x" class="btn-close" tabindex="0" bsAlertDismiss aria-label="Close"></button>
      </div>
    }
    <button id="code" class="btn-outline" tabindex="0" (click)="quiet.dismiss()">Dismiss</button>
    <div id="quiet" class="alert-instant" role="status" bsAlert #quiet="bsAlert">
      <p>Saved.</p>
    </div>
    <p id="below">Below</p>
  `,
})
class Host {
  readonly isThere = signal(true);
  readonly removes = signal(false);
  closed = 0;
  onClosed(): void {
    this.closed++;
    if (this.removes()) this.isThere.set(false);
  }
}

const alert = () => el('#alert');

describe('[bsAlert]', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('is an alert, unless it says something else', async () => {
    await Page.open(Host);
    expect(alert().classList.contains('alert')).toBe(true);
    expect(alert().role).toBe('alert');
    expect(el('#quiet').role).toBe('status');
  });

  it('fades out, and then says that it is closed', async () => {
    const page = await Page.open(Host);
    const top = el('#below').getBoundingClientRect().top;
    await page.click('#x');
    expect(alert().classList.contains('hiding')).toBe(true);
    expect(alert().getAnimations().length).toBeGreaterThan(0);
    expect(page.host.closed).toBe(0);
    await vi.waitFor(() => expect(page.host.closed).toBe(1));
    // Also when the app leaves it there.
    expect(alert().getClientRects()).toHaveLength(0);
    expect(el('#below').getBoundingClientRect().top).toBeLessThan(top);
  });

  it('closes once, however often it is asked', async () => {
    const page = await Page.open(Host);
    el('#x').click();
    el('#x').click();
    await vi.waitFor(() => expect(page.host.closed).toBe(1));
    el('#x').click();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(page.host.closed).toBe(1);
  });

  it('can be removed by the app, and shown anew', async () => {
    const page = await Page.open(Host, (host) => host.removes.set(true));
    await page.click('#x');
    await vi.waitFor(() => expect(alert()).toBeNull());
    page.host.isThere.set(true);
    await page.settle();
    expect(alert().getClientRects()).toHaveLength(1);
  });

  it('can be dismissed from code, at once without a transition', async () => {
    const page = await Page.open(Host);
    await page.click('#code');
    expect(el('#quiet').getClientRects()).toHaveLength(0);
    expect(alert().classList.contains('hiding')).toBe(false);
  });

  it('says nothing after it was removed while fading', async () => {
    const page = await Page.open(Host);
    await page.click('#x');
    page.host.isThere.set(false);
    await page.settle();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(page.host.closed).toBe(0);
  });

  it('leaves the form around it alone', async () => {
    @Component({
      imports: [BsAlert, BsAlertDismiss],
      template: `<form (submit)="submits = submits + 1; $event.preventDefault()">
        <div bsAlert>
          <button id="x" class="btn-close" bsAlertDismiss aria-label="Close"></button>
          <button id="send" type="submit" bsAlertDismiss>Send</button>
        </div>
      </form>`,
    })
    class InForm {
      submits = 0;
    }
    const page = await Page.open(InForm);
    el('#x').click();
    expect(page.host.submits).toBe(0);
    el('#send').click();
    expect(page.host.submits).toBe(1);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await Page.open(Host);
    await expectAccessible();
  });

  it('only uses classes that Bootstrap has', () => {
    expect(styledClasses(/^(alert|hiding)/)).toEqual([
      'alert',
      'alert-heading',
      'alert-instant',
      'alert-link',
      'hiding',
    ]);
  });
});
