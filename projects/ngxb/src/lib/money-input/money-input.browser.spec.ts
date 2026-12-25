import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsCurrencyDisplay,
  BsCurrencySymbol,
  BsMoney,
  BsMoneyField,
  BsMoneyInput,
} from './public-api';

@Component({
  imports: [BsMoneyField, BsMoneyInput, BsCurrencySymbol, ReactiveFormsModule],
  template: `
    <h1>Text</h1>
    <div [dir]="dir()">
      <label for="price">Price</label>
      <bs-money-input
        inputId="price"
        [currency]="currency()"
        [currencyDisplay]="display()"
        [currencyPlacement]="placement()"
        [locale]="locale()"
        [max]="5000"
        [(value)]="price"
      >
        <p id="words">One thousand</p>
      </bs-money-input>
    </div>
    <label for="total">Total</label>
    <bs-money-input
      inputId="total"
      [currencies]="['USD', 'EUR', 'IRR']"
      [max]="5000"
      [formControl]="total"
    />
    <div class="form-control form-adorn">
      <span class="form-adorn-text" id="own-symbol">{{ own.symbol() }}</span>
      <input
        bsMoneyInput
        #own="bsMoneyInput"
        currency="JPY"
        id="own"
        class="form-ghost"
        aria-label="Own"
      />
    </div>
    <p id="pipe">{{ 'IRT' | bsCurrencySymbol: 'fa-IR' }} {{ 'IRT' | bsCurrencySymbol }}</p>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly currency = signal('EUR');
  readonly display = signal<BsCurrencyDisplay>('symbol');
  readonly placement = signal<'start' | 'end'>('start');
  readonly locale = signal('en-US');
  readonly price = signal<number | null>(1000);
  readonly total = new FormControl<BsMoney | null>(null);
}

const price = () => el<HTMLInputElement>('#price');
const total = () => el<HTMLInputElement>('#total');
const unit = () => el('#price-unit');

describe('bs-money-input', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('has as many digits after the point as the currency', async () => {
    const page = await Page.open(Host);
    expect(price().value).toBe('1,000.00');
    expect(unit().textContent!.trim()).toBe('€');
    for (const [currency, text, symbol] of [
      ['IRR', '1,000', 'IRR'],
      ['IRT', '1,000', 'IRT'],
      ['KWD', '1,000.000', 'KWD'],
      ['USD', '1,000.00', '$'],
    ]) {
      page.host.currency.set(currency);
      await page.settle();
      expect([currency, price().value, unit().textContent!.trim()]).toEqual([
        currency,
        text,
        symbol,
      ]);
    }
  });

  it('gives a number, never a negative one', async () => {
    const page = await Page.open(Host);
    await userEvent.clear(price());
    expect(page.host.price()).toBeNull();
    await page.press('-1250.509');
    expect(price().value).toBe('1,250.50');
    expect(page.host.price()).toBe(1250.5);
  });

  it.each(['ltr', 'rtl'] as const)('puts the currency at the start or the end, %s', async (dir) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    const isBefore = () =>
      unit().getBoundingClientRect().left < price().getBoundingClientRect().left;
    expect(isBefore()).toBe(dir === 'ltr');
    page.host.placement.set('end');
    page.host.display.set('code');
    await page.settle();
    expect(isBefore()).toBe(dir === 'rtl');
    expect(unit().textContent!.trim()).toBe('EUR');
    expect(price().getAttribute('aria-describedby')).toBe('price-unit');
  });

  it('writes in Persian', async () => {
    await Page.open(Host, (host) => {
      host.locale.set('fa-IR');
      host.currency.set('IRT');
      host.price.set(1250000);
    });
    expect(price().value).toBe('۱٬۲۵۰٬۰۰۰');
    expect(unit().textContent!.trim()).toBe('تومان');
    expect(el('#pipe').textContent).toBe('تومان IRT');
  });

  it('gives the amount and the currency where there is a choice', async () => {
    const page = await Page.open(Host);
    const control = page.host.total;
    expect(control.value).toBeNull();
    total().focus();
    await page.press('12.34');
    expect(control.value).toEqual({ amount: 12.34, currency: 'USD' });
    const select = el<HTMLSelectElement>('select');
    expect(select.ariaLabel).toBe('Currency');
    await userEvent.selectOptions(select, 'EUR');
    await page.settle();
    expect(control.value).toEqual({ amount: 12.34, currency: 'EUR' });
    // One without cents: what is shown is what is sent.
    await userEvent.selectOptions(select, 'IRR');
    await page.settle();
    expect(total().value).toBe('12');
    expect(control.value).toEqual({ amount: 12, currency: 'IRR' });
    expect(control.valid).toBe(true);
    control.setValue({ amount: 9000, currency: 'EUR' });
    await page.settle();
    expect(select.value).toBe('EUR');
    expect(total().value).toBe('9,000.00');
    expect(control.errors).toEqual({ max: { max: 5000, actual: 9000 } });
    control.disable();
    await page.settle();
    expect(select.disabled).toBe(true);
  });

  it('has a directive for a field of your own', async () => {
    const page = await Page.open(Host);
    expect(el('#own-symbol').textContent).toBe('¥');
    el('#own').focus();
    await page.press('1234.5');
    expect(el<HTMLInputElement>('#own').value).toBe('12,345');
  });

  it('takes currencies from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          moneyInput: { currencies: { EUR: { decimals: 4 }, IRR: { symbol: '﷼' } } },
        }),
      ],
    });
    const page = await Page.open(Host);
    expect(price().value).toBe('1,000.0000');
    expect(unit().textContent!.trim()).toBe('€');
    page.host.currency.set('IRR');
    await page.settle();
    expect(unit().textContent!.trim()).toBe('﷼');
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    await Page.open(Host);
    await expectAccessible();
  });
});
