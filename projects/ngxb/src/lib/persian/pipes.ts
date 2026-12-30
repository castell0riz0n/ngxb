import { Pipe, PipeTransform } from '@angular/core';
import { bsFormatBankNumber } from './ids';
import { bsNumberToPersianWords, BsPersianWordsOptions } from './words';

/** A whole number in words, such as `{{ total | bsPersianWords }} تومان`. */
@Pipe({ name: 'bsPersianWords' })
export class BsPersianWordsPipe implements PipeTransform {
  transform(value: number | null | undefined, options?: BsPersianWordsOptions): string {
    return bsNumberToPersianWords(value, options);
  }
}

/** A bank card or a Sheba in groups of four. Put it into `<bdi dir="ltr">`. */
@Pipe({ name: 'bsBankNumber' })
export class BsBankNumberPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return bsFormatBankNumber(value ?? '');
  }
}
