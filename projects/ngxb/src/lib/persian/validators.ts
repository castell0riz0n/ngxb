import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import {
  bsIsBankCard,
  bsIsIranLandline,
  bsIsIranMobile,
  bsIsIranPostalCode,
  bsIsLegalId,
  bsIsNationalId,
  bsIsSheba,
} from './ids';

const validator =
  (key: string, isRight: (text: string) => boolean): ValidatorFn =>
  ({ value }: AbstractControl): ValidationErrors | null =>
    value == null || value === '' || isRight(String(value)) ? null : { [key]: true };

/** For reactive forms. An empty field is right, as `Validators.required` tells of that. */
export class BsPersianValidators {
  /** Gives `bsNationalId`. */
  static readonly nationalId = validator('bsNationalId', bsIsNationalId);
  /** Gives `bsLegalId`. */
  static readonly legalId = validator('bsLegalId', bsIsLegalId);
  /** Gives `bsBankCard`. */
  static readonly bankCard = validator('bsBankCard', bsIsBankCard);
  /** Gives `bsSheba`. */
  static readonly sheba = validator('bsSheba', bsIsSheba);
  /** Gives `bsIranMobile`. */
  static readonly mobile = validator('bsIranMobile', bsIsIranMobile);
  /** Gives `bsIranLandline`. */
  static readonly landline = validator('bsIranLandline', bsIsIranLandline);
  /** Gives `bsIranPostalCode`. */
  static readonly postalCode = validator('bsIranPostalCode', bsIsIranPostalCode);
}
