import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  input,
  LOCALE_ID,
  model,
  Pipe,
  PipeTransform,
  untracked,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  RequiredValidator,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ɵBsInnerField, ɵinjectBsConfig, ɵonFormReset } from '@whiteink/ngxb';
import {
  BsNumberField,
  BsNumberInput,
  ɵNumberFieldBase,
  ɵNumberFormat,
  ɵtoNumber,
} from '@whiteink/ngxb/number-input';

export interface BsCurrency {
  symbol?: string;
  /** How many digits after the point. */
  decimals?: number;
}

export interface BsMoneyInputConfig {
  /** Currencies that browsers do not know, or know otherwise. Merged over those of the library. */
  currencies?: Record<string, BsCurrency>;
  labels?: Partial<BsMoneyInputLabels>;
}

export interface BsMoneyInputLabels {
  /** The list of currencies. */
  currency: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    moneyInput?: BsMoneyInputConfig;
  }
}

export interface BsMoney {
  amount: number | null;
  currency: string;
}

export type BsCurrencyDisplay = 'symbol' | 'code';

/** Knows how currencies are written. Call in an injection context. */
function injectCurrencies() {
  const own = ɵinjectBsConfig().moneyInput?.currencies ?? {};
  return (code: string, locale: string): Required<BsCurrency> => {
    const format = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
    });
    const symbol = format.formatToParts(0).find(({ type }) => type === 'currency')?.value;
    const known = {
      symbol: symbol ?? code,
      decimals: format.resolvedOptions().maximumFractionDigits ?? 2,
    };
    // Iran counts in it, but it is no official currency, so browsers know nothing about it.
    const toman = { symbol: locale.startsWith('fa') ? 'تومان' : 'IRT', decimals: 0 };
    // Browsers do not agree on the rial, which nobody writes with digits after the point.
    const rial = { decimals: 0 };
    return { ...known, ...{ IRT: toman, IRR: rial }[code], ...own[code] };
  };
}

/** An amount of money in a field of your own. Its value is a number. */
@Directive({
  selector: 'input[bsMoneyInput]',
  exportAs: 'bsMoneyInput',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsMoneyInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BsMoneyInput), multi: true },
  ],
})
export class BsMoneyInput extends BsNumberInput {
  /** Three letters, such as `'EUR'`. */
  readonly currency = input.required<string>();

  private readonly getCurrency = injectCurrencies();
  private readonly info = computed(() => this.getCurrency(this.currency(), this.currentLocale()));
  /** For a `.form-adorn-text` beside the field. */
  readonly symbol = computed(() => this.info().symbol);

  protected override readonly defaults = computed(() => ({
    decimals: this.info().decimals,
    fixedDecimals: true,
    allowNegative: false,
  }));
}

/** `'EUR' | bsCurrencySymbol` gives €. */
@Pipe({ name: 'bsCurrencySymbol' })
export class BsCurrencySymbol implements PipeTransform {
  private readonly getCurrency = injectCurrencies();
  private readonly locale = ɵinjectBsConfig().numberInput?.locale ?? inject(LOCALE_ID);

  transform(currency: string, locale = this.locale): string {
    return this.getCurrency(currency, locale).symbol;
  }
}

/**
 * A field for money. Its value is the amount, or with a choice of `currencies` the amount and the
 * currency.
 */
@Component({
  selector: 'bs-money-input',
  exportAs: 'bsMoneyField',
  imports: [ɵBsInnerField, BsNumberField, NgTemplateOutlet],
  templateUrl: './money-input.html',
  styles: `
    :host {
      display: block;
    }
    select {
      flex: none !important;
      inline-size: auto;
      appearance: auto;
    }
  `,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsMoneyField), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BsMoneyField), multi: true },
  ],
})
export class BsMoneyField<
  V extends number | BsMoney | null = number | BsMoney | null,
> extends ɵNumberFieldBase<V> {
  /** Three letters, such as `'EUR'`. */
  readonly currency = model<string>();
  /** Lets someone choose one of these. The value then is `{ amount, currency }`. */
  readonly currencies = input<readonly string[]>();
  readonly currencyDisplay = input<BsCurrencyDisplay>('symbol');
  readonly currencyPlacement = input<'start' | 'end'>('start');
  /** Fills the digits after the point with zeros. */
  readonly fixedDecimals = input(true, { transform: booleanAttribute });
  readonly allowNegative = input(false, { transform: booleanAttribute });

  private readonly config = ɵinjectBsConfig();
  protected readonly labels = { currency: 'Currency', ...this.config.moneyInput?.labels };
  private readonly appLocale = this.config.numberInput?.locale ?? inject(LOCALE_ID);
  private readonly getCurrency = injectCurrencies();

  protected readonly amount = computed(() => this.amountOf(this.value()));
  protected readonly code = computed(() => {
    const value = this.value();
    const own = value !== null && typeof value === 'object' ? value.currency : undefined;
    return own ?? this.currency() ?? this.currencies()?.[0] ?? 'USD';
  });
  private readonly choice = viewChild<ElementRef<HTMLSelectElement>>('choice');
  private readonly required = inject(RequiredValidator, { self: true, optional: true });
  private readonly info = computed(() => this.infoOf(this.code()));
  protected readonly text = computed(() => this.textOf(this.code()));
  protected readonly mostDecimals = computed(() => this.decimals() ?? this.info().decimals);

  /** The currency is not in the name of the field, so it is read out after it. */
  protected readonly unitId = computed(() => `${this.inputId()}-unit`);
  protected readonly describedBy = computed(() => {
    const own = this.ariaDescribedby();
    if (this.currencies()) return own;
    return own ? `${this.unitId()} ${own}` : this.unitId();
  });

  constructor() {
    super();
    ɵonFormReset(() => {
      const select = this.choice()?.nativeElement;
      if (select) select.value = this.code();
    });
  }

  /** A currency without an amount is empty, though not `null`. */
  override validate(control: AbstractControl<V>): ValidationErrors | null {
    const { value } = control;
    if (value === null || untracked(() => this.amountOf(value)) !== null)
      return super.validate(control);
    const isRequired =
      control.hasValidator(Validators.required) || this.required?.validate(new FormControl(null));
    return isRequired ? { required: true } : null;
  }

  /** The current one too, or the browser would show another. */
  protected listOf(codes: readonly string[]): readonly string[] {
    return codes.includes(this.code()) ? codes : [...codes, this.code()];
  }

  protected textOf(code: string): string {
    return this.currencyDisplay() === 'code' ? code : this.infoOf(code).symbol;
  }

  protected amountOf(value: V): number | null {
    return typeof value === 'object' ? ((value as BsMoney | null)?.amount ?? null) : value;
  }

  protected onAmount(amount: number | null): void {
    this.send(amount, this.code());
  }

  protected onCurrency(event: Event): void {
    const code = (event.target as HTMLSelectElement).value;
    this.currency.set(code);
    // It may have fewer digits after the point, and what is shown has to be what is sent.
    const decimals = this.decimals() ?? this.infoOf(code).decimals;
    const plain = new ɵNumberFormat('en-US').write(this.amount(), decimals);
    this.send(ɵtoNumber(plain), code);
  }

  private send(amount: number | null, currency: string): void {
    this.write((this.currencies() ? { amount, currency } : amount) as V);
  }

  private infoOf(code: string): Required<BsCurrency> {
    return this.getCurrency(code, this.locale() ?? this.appLocale);
  }
}
