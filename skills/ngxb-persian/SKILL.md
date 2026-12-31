---
name: ngxb-persian
description: Persian (Farsi) with @whiteink/ngxb. One call that sets up an app in Persian with the texts of all components, and helpers for texts and numbers of Iran. Arabic ي and ك turned into ی and ک, digits, search that ignores half-spaces, numbers in words, slugs, the wrong keyboard, and checks of national IDs, legal IDs, bank cards, Sheba, mobile and landline numbers, as functions, validators, pipes and a directive. Use it for any app in Persian or for people in Iran, before writing such a check.
---

# Persian with @whiteink/ngxb

All of it comes from `@whiteink/ngxb/persian`. Most are plain functions, which also work on a server and in tests.

## Set up the app

```ts
import { ApplicationConfig } from '@angular/core';
import { providePersian } from '@whiteink/ngxb/persian';

export const appConfig: ApplicationConfig = {
  providers: [providePersian({ mobileSheet: { enabled: true } })],
};
```

- It takes the place of `provideBsConfig` and takes the same settings. Never use both side by side, as only the last one counts. Use it once, at the root: in a route or a component, `provideBsConfig` and `provideBsScopedConfig` change single settings, and a second `providePersian` would set all of them again.
- It sets the direction, the locale `fa`, the Jalali calendar, and the texts of all components, also those for screen readers. Do not translate `labels` by hand. Change single ones: `providePersian({ dialog: { labels: { cancel: 'نه' } } })`.
- Another `datepicker.calendar` is also that of the scheduler and the timeline. `datetime` follows the locale, so set `datetime.calendar`, too.
- `{ locale: 'fa-u-nu-latn' }` writes the digits 0 to 9 everywhere.
- Write `<html lang="fa" dir="rtl">` in `index.html` yourself, so that it is right before the app starts. `ng add @whiteink/ngxb --direction rtl --calendar jalali --locale fa` does all of this.
- For a part of an app: `provideBsScopedConfig(bsPersianConfig())` in the `providers` of a component, with `dir="rtl"` and `lang="fa"` on an element around it.
- It does not set Angular's `LOCALE_ID`, which the pipes `date` and `number` of Angular use. Use `bsDateTime` and `bsNumber`.

## What to store

- Store Latin digits, and ی and ک. Show Persian digits with the locale `fa`, `bsNumber` or `bsDigits`, not in the value.
- `bsPersianText` changes the letters while people type. With `digits="latn"`, it changes the digits, too. It is not for texts in Arabic.
- Clean what comes from elsewhere with `bsNormalizePersian(text, { digits: 'latn' })`. Half-spaces stay.
- Search with `bsPersianSearchKey` on both sides. Never store or show what it gives, as آ is ا in it. The searches of the data grid, the combobox and the command palette do this by themselves.

```ts
import { BsPersianText, BsPersianValidators } from '@whiteink/ngxb/persian';

@Component({
  imports: [BsPersianText, ReactiveFormsModule],
  template: `
    <label class="form-label" for="id">کد ملی</label>
    <input class="form-control" id="id" dir="ltr" inputmode="numeric" bsPersianText digits="latn" [formControl]="id" />
    @if (id.hasError('bsNationalId')) { <p>کد ملی درست نیست.</p> }
  `,
})
export class Person {
  readonly id = new FormControl('', [Validators.required, BsPersianValidators.nationalId]);
}
```

With Signal Forms:

```ts
import { bsIsSheba } from '@whiteink/ngxb/persian';

validate(path.sheba, ({ value }) =>
  !value() || bsIsSheba(value()) ? null : { kind: 'sheba', message: 'شماره شبا درست نیست.' },
);
```

## Checks

`bsIsNationalId`, `bsIsLegalId`, `bsIsBankCard`, `bsIsSheba`, `bsIsIranMobile`, `bsIsIranLandline`, `bsIsIranPostalCode`. They take digits of any script, spaces and dashes.

- `BsPersianValidators` has `nationalId`, `legalId`, `bankCard`, `sheba`, `mobile`, `landline` and `postalCode`. The errors are `bsNationalId`, `bsLegalId`, `bsBankCard`, `bsSheba`, `bsIranMobile`, `bsIranLandline` and `bsIranPostalCode`. An empty field is right, so add `Validators.required`.
- They find typing mistakes. Whether somebody has the number, only a service of the bank or the state can tell.
- `bsToIranMobile(text, 'e164')` gives `+989121234567`, or `null`. Store that, or the one with 0, but always the same.
- `bsFormatBankNumber`, or the pipe `bsBankNumber`, writes a card or a Sheba in groups of four. In a page from right to left, the groups change places without `<bdi dir="ltr">`.
- For tests, `bsFakeNationalId(1)`, `bsFakeBankCard(1)` and `bsFakeSheba(1)` pass the checks.

## Words

- `{{ total | bsPersianWords }} تومان` is for cheques. `{ ordinal: true }` gives سوم. `bsPersianWordsToNumber` reads them again.
- Only whole numbers. Anything else gives an empty text, or `null`.

## Only to offer

`bsFixHalfSpaces` and `bsFixKeyboardLayout` guess. The second knows the standard Persian keyboard and the old one of Windows. Show what they give as a button, and never change a text with them while people type.

## Provinces and holidays

`@whiteink/ngxb/persian-data` has `BS_IRAN_PROVINCES`, with `code` such as `IR-23`, `name`, `nameFa` and `areaCode`. Store the code.

```ts
import { ApplicationConfig } from '@angular/core';
import { providePersian } from '@whiteink/ngxb/persian';
import { bsIranSolarHolidayDates } from '@whiteink/ngxb/persian-data';

export const appConfig: ApplicationConfig = {
  providers: [
    providePersian({
      datetime: { holidays: [1405, 1406].flatMap(bsIranSolarHolidayDates) },
    }),
  ],
};
```

Then `isBusinessDay`, `addBusinessDays` and `businessDaysBetween` of `BsDateTimeService` know them. Add the holidays that follow the moon from your server. Where Thursday or Saturday is off, too, set `datetime.weekendDays`, such as `[4, 5]`.

## What is not there, on purpose

- The bank of a card, the operator of a mobile number and cities change over time, so they are not in the library.
- Holidays that follow the moon are fixed late, and calendars disagree about them by a day. Take them from your server, and give them to `dayNote` and `markDisabled` of the datepicker.
- Dates are in `@whiteink/ngxb/datetime` and `@whiteink/ngxb/datepicker`, and Toman and rial in `@whiteink/ngxb/money-input`.
