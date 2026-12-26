---
name: ngxb-forms
description: The form fields of @whiteink/ngxb, for numbers, money, codes, passwords, masks, search, selects, multiselects, comboboxes and tags. Use it to choose a field, bind it to reactive forms, ngModel or Signal Forms, or show its errors.
---

# Form fields of @whiteink/ngxb

## Choose the field

| For | Use | Value | Empty |
| --- | --- | --- | --- |
| A number | `<bs-number-input>` or `input[bsNumberInput]` | `number` | `null` |
| Money | `<bs-money-input>` or `input[bsMoneyInput]` | `number`, or `{ amount, currency }` if people choose the currency | `null` |
| A code from a message | `input[bsOtpInput]` | `string` | `''` |
| A text in a pattern | `input[bsMask]` | `string` | `''` |
| A search | `<bs-search-input>` or `input[bsSearchInput]` | `string` | `''` |
| One of a list | `<bs-select>` | the type of the options | `null` |
| One of a long list, with typing | `<bs-combobox>` | the type of the options | `null` |
| Several of a list | `<bs-multiselect>` | a list | `[]` |
| Several short texts | `<bs-tags-input>` | a list | `[]` |
| Free text with proposals | `<bs-autocomplete>` | `string` | `''` |
| Two ends of a range | `<bs-dual-range>` | `[number, number]` | `null` |
| A time of the day | `<bs-time-input>` or `input[bsTimeInput]`, with `minTime` and `maxTime` | `'HH:mm'` | `null` |
| A date | `input[bsDatepicker]`, see the skill `ngxb-datepicker` | ISO string | `null` |

`input[bsPasswordInput]` goes on a normal password field that has its own form directive. `button[bsPasswordToggle]` shows the password and `<bs-password-rules>` tells which rules it meets.

## Bind it

Each field works in all four ways. Use one of them, never `[(value)]` together with a form directive.

```html
<bs-number-input aria-label="Guests" [(value)]="guests" />
<bs-number-input aria-label="Guests" [formControl]="guestsControl" />
<bs-number-input aria-label="Guests" [(ngModel)]="guestsModel" />
<bs-number-input aria-label="Guests" [formField]="booking.guests" />
```

```ts
import { FormField } from '@angular/forms/signals';
import { BsNumberField } from '@whiteink/ngxb/number-input';
```

- The tag `<bs-number-input>` is the class `BsNumberField`; `BsNumberInput` is the directive for your own input. Money has `BsMoneyField` and `BsMoneyInput` in the same way.
- They are `ControlValueAccessor`s already. Do not wrap them in one of your own only to bind them.
- The value is what the field means, never the text on screen: `1234.5`, not `'1.234,50'`.

## Label and errors

- `inputId` is the id of the real input inside a tag, for `<label for>`. Without a label, set `aria-label`.
- A tag draws its red border with `[showInvalid]`. On your own input use Bootstrap's class `is-invalid`.
- A field never shows a message. Put yours into `.invalid-feedback` and name it in `aria-describedby`.

```html
<label class="form-label" for="price">Price</label>
<bs-money-input
  inputId="price"
  currency="EUR"
  aria-describedby="price-error"
  [formControl]="price"
  [showInvalid]="price.touched && price.invalid"
/>
<div class="invalid-feedback" id="price-error">Enter a price.</div>
```

## Lists

`options` takes texts, numbers or objects. For objects, set `optionLabel`, and `optionValue` if the value is not the whole object. For options from a server, load them at `(searchChange)` and set `[loading]`; the example `server` of `combobox` is complete. `ng-template[bsOption]` draws an option. `[bsComboboxEmpty]`, which gets what was typed, and `[bsComboboxLoading]` draw what stands there when nothing is found, or not yet. Only to look at, so no buttons in them.

## Languages

`locale` decides the groups, the decimal sign and the digits, such as `locale="fa"`. People may type digits of any script. The layout follows `dir`.
