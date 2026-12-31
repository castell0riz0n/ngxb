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
| One of a tree, such as a unit of a company | `<bs-tree-select>` in `@whiteink/ngxb/tree` | what `nodeValue` gives | `null` |
| Several of a tree | the same with `multiple` | a list | `[]` |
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
- A single check box is `<input type="checkbox" class="check">`, right in the field, and a switch is an input in `<div class="switch">`. They get the label behind them.
- Radio buttons and several check boxes are one field, too. See below. Do not put a `<fieldset>` around them.
- Your own text for `required` in the settings is for all fields. Without one, there are `bsRequired`, `bsRequiredOne` (radio buttons), `bsRequiredSome` (a group of check boxes) and `bsRequiredBox` (a single one).
- A summary shows an error of a control outside of a `<bs-form-field>`, but without its name, and in reactive forms without a way to it. So leave none out.

In a group, each option has a `<label>` around it. Radio buttons share one control, and need nothing else. Check boxes are one boolean each, and "at least one" is an error of the object that holds them: give it to the field as `[group]`. In a reactive form, write `formGroupName="ways"` on the `<bs-form-field>` instead, and in a template-driven one `ngModelGroup="ways"`.

```html
<bs-form-field label="Bed">
  <label class="d-flex gap-2">
    <input type="radio" class="radio" value="double" [formField]="booking.bed" /> One double bed
  </label>
  <label class="d-flex gap-2">
    <input type="radio" class="radio" value="twin" [formField]="booking.bed" /> Two single beds
  </label>
</bs-form-field>
<bs-form-field label="How may we reach you?" [group]="booking.ways">
  <label class="d-flex gap-2">
    <input type="checkbox" class="check" [formField]="booking.ways.email" /> E-mail
  </label>
  <label class="d-flex gap-2">
    <input type="checkbox" class="check" [formField]="booking.ways.sms" /> SMS
  </label>
</bs-form-field>
```

```ts
validate(path.ways, ({ value }) =>
  Object.values(value()).some(Boolean) ? null : { kind: 'required' },
);
```

If the value should be an array, such as `['email', 'sms']`, use `<bs-multiselect>`.

Without `<bs-form-field>`, `inputId` is the id of the real input inside a tag, for `<label for>`. A tag draws its red border with `[showInvalid]`, and your own input with Bootstrap's class `is-invalid`. Put the message into `.invalid-feedback` and name it in `aria-describedby`.

## A filter that people build

`<bs-filter-builder>` in `@whiteink/ngxb/filter-builder` lets people put rules together. Its value is plain JSON, so send it to a server or keep it. `bsFilterPredicate()` applies it to rows in the browser, also to those of a `<bs-data-grid>`: filter its `[data]`, and turn its own filters off with `[enableHeaderFilters]="false"`.

```ts
readonly fields: BsFilterField[] = [
  { name: 'tons', label: 'Tons', type: 'number' },
  { name: 'arrives', label: 'Arrives', type: 'date' },
];
readonly filter = signal<BsFilterGroup>({ logic: 'and', rules: [] });
readonly found = computed(() => this.ships().filter(bsFilterPredicate(this.filter(), this.fields)));
```

Dates in the rules are what the date adapter of the app writes. The default is a text such as `2026-12-31`. With an adapter for `Date`, numbers or parts, pass `toDay`, and note that a `Date` does not come back from JSON as one.

A server must check the names of the fields and the ways to compare before it puts them into a query: the filter comes from the browser.

## Lists

`options` takes texts, numbers or objects. For objects, set `optionLabel`, and `optionValue` if the value is not the whole object. For options from a server, load them at `(searchChange)` and set `[loading]`; the example `server` of `combobox` is complete. `ng-template[bsOption]` draws an option. `[bsComboboxEmpty]`, which gets what was typed, and `[bsComboboxLoading]` draw what stands there when nothing is found, or not yet. Only to look at, so no buttons in them.

## Languages

`locale` decides the groups, the decimal sign and the digits, such as `locale="fa"`. People may type digits of any script. The layout follows `dir`.
