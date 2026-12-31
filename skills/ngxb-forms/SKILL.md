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

Put each control into a `<bs-form-field>`, and the form into `bsForm`. This works the same with Signal Forms, reactive forms and `ngModel`.

```html
<form [bsForm]="booking" (submit)="send()">
  <bs-error-summary headingLevel="2" />
  <bs-form-field label="Price" help="For one night." [messages]="{ required: 'Enter a price.' }">
    <bs-money-input currency="EUR" [formField]="booking.price" />
  </bs-form-field>
  <bs-form-field label="E-mail">
    <input class="form-control" type="email" [formField]="booking.email" />
  </bs-form-field>
  <button type="submit" class="btn-solid theme-primary">Book</button>
</form>
```

```ts
import { BsErrorSummary, BsForm, BsFormField } from '@whiteink/ngxb/form';
```

- `BsFormField` is the tag around a control. `FormField` is the directive `[formField]` of Angular. Most components need both.
- The field sets `for`, the id, `aria-describedby`, `aria-invalid` and the red border. Do not set `showInvalid`, `is-invalid` or an `.invalid-feedback` yourself in it. A text of your own that you name in `aria-describedby` stays.
- A reactive form is `<form bsForm [formGroup]="group">`, and a template-driven one `<form bsForm>`. Only one of Signal Forms goes into `[bsForm]`. In a form with steps, give it the part that is on the page: `[bsForm]="steps[active()]"`.
- A message shows once people have left the control or tried to send. When they send, all of them show, and focus goes to the `<bs-error-summary>`, or without one to the first wrong field.
- `bsForm` does not stop your handler. Begin it with `if (!booking().valid()) return;`, or use `[formRoot]` of Angular, which does so. What the `action` of that form returns as errors is shown, too. After any other answer of a server, set the errors and call `showErrors()` of `#form="bsForm"`.
- The text is that of `messages`, else the `message` of the error, else that of `provideBsConfig({ form: { labels: { errors } } })`, which has one for every error of Angular and of this library. `min`, `max` and the like get the limit: `{ min: (limit) => 'At least ' + limit }`.
- A check box stands in `<div class="check">` and gets its label behind it. For a group of radio buttons, use a `<fieldset>` with a `<legend>` and a message of your own: it has several controls.
- A summary shows an error of a control outside of a `<bs-form-field>`, but without its name, and in reactive forms without a way to it. So leave none out.

Without `<bs-form-field>`, `inputId` is the id of the real input inside a tag, for `<label for>`. A tag draws its red border with `[showInvalid]`, and your own input with Bootstrap's class `is-invalid`. Put the message into `.invalid-feedback` and name it in `aria-describedby`.

## Lists

`options` takes texts, numbers or objects. For objects, set `optionLabel`, and `optionValue` if the value is not the whole object. For options from a server, load them at `(searchChange)` and set `[loading]`; the example `server` of `combobox` is complete. `ng-template[bsOption]` draws an option. `[bsComboboxEmpty]`, which gets what was typed, and `[bsComboboxLoading]` draw what stands there when nothing is found, or not yet. Only to look at, so no buttons in them.

## Languages

`locale` decides the groups, the decimal sign and the digits, such as `locale="fa"`. People may type digits of any script. The layout follows `dir`.
