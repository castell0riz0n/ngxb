import { FormControl } from '@angular/forms';
import {
  bsBidiIsolate,
  bsFakeBankCard,
  bsFakeNationalId,
  bsFakeSheba,
  bsFixHalfSpaces,
  bsFixKeyboardLayout,
  bsFormatBankNumber,
  bsIsBankCard,
  bsIsIranLandline,
  bsIsIranMobile,
  bsIsIranPostalCode,
  bsIsLegalId,
  bsIsNationalId,
  bsIsSheba,
  bsNormalizePersian,
  bsNumberToPersianWords,
  bsPersianSearchKey,
  bsPersianSlug,
  bsPersianWordsToNumber,
  BsPersianValidators,
  bsToIranMobile,
} from './public-api';

const inPersian = (text: string) =>
  text.replace(/\d/g, (digit) => String.fromCharCode(0x6f0 + Number(digit)));

describe('Persian texts', () => {
  it('writes the letters as Persian does, and keeps the half-space', () => {
    expect(bsNormalizePersian('كتاب‌هاي علي')).toBe('کتاب‌های علی');
    expect(bsNormalizePersian('مـــن')).toBe('من');
    // Letters that old programs have stored in the shape that they are drawn in.
    expect(bsNormalizePersian('\uFEB3\uFEFC\uFEE1')).toBe('سلام');
    expect(bsNormalizePersian('آب، ½ و é')).toBe('آب، ½ و é');
    // Signs that stand for whole words stay as they are.
    expect(bsNormalizePersian('۵۰۰ ﷼')).toBe('۵۰۰ ﷼');
  });

  it('changes digits only when it is told to', () => {
    expect(bsNormalizePersian('۱۲ ٣٤ 56')).toBe('۱۲ ٣٤ 56');
    expect(bsNormalizePersian('۱۲ ٣٤ 56', { digits: 'latn' })).toBe('12 34 56');
    expect(bsNormalizePersian('۱۲ ٣٤ 56', { digits: 'arabext' })).toBe('۱۲ ۳۴ ۵۶');
  });

  it('gives texts the same key that people take for the same', () => {
    const key = bsPersianSearchKey('کتاب‌های آبی ۱۲');
    expect(bsPersianSearchKey('كتابهاي ابي 12')).toBe(key);
    expect(bsPersianSearchKey('  کتاب‌های   آبی ١٢ ')).toBe(key);
    expect(bsPersianSearchKey('فاطمة')).toBe(bsPersianSearchKey('فاطمه'));
  });

  it('puts half-spaces where they belong', () => {
    expect(bsFixHalfSpaces('من می روم و نمی دانم')).toBe('من می‌روم و نمی‌دانم');
    expect(bsFixHalfSpaces('کتاب ها و کتاب های بزرگ تر')).toBe('کتاب‌ها و کتاب‌های بزرگ‌تر');
    expect(bsFixHalfSpaces('بزرگ ترین شهر')).toBe('بزرگ‌ترین شهر');
    for (const text of ['قدیمی ساز', 'هاله تران', 'می‌روم', 'ترک ها'.replace(' ', '‌')])
      expect(bsFixHalfSpaces(text)).toBe(text);
  });

  it('makes addresses that can be read', () => {
    expect(bsPersianSlug('  كتاب‌هاي سال ۱۴۰۵: Angular & «ایران»! ')).toBe(
      'کتاب-های-سال-1405-angular-ایران',
    );
    expect(bsPersianSlug('!؟')).toBe('');
  });

  it('knows what was meant on the other keyboard', () => {
    expect(bsFixKeyboardLayout('sghl', 'fa')).toBe('سلام');
    expect(bsFixKeyboardLayout('اثممخ', 'en')).toBe('hello');
    expect(bsFixKeyboardLayout(';jhf', 'fa')).toBe('کتاب');
    expect(bsFixKeyboardLayout('HC 12?', 'fa')).toBe('آژ ۱۲؟');
    expect(bsFixKeyboardLayout('شدلعمشق ۲۲', 'en')).toBe('angular 22');
    // On the old keyboard of Windows, ئ is where m is, and پ where the backslash is.
    expect(bsFixKeyboardLayout('ئشهم', 'en')).toBe('mail');
    expect(bsFixKeyboardLayout('پشهم', 'en')).toBe('mail');
    expect(bsFixKeyboardLayout('\\nv', 'fa')).toBe('پدر');
    expect(bsFixKeyboardLayout('mnv', 'fa')).toBe('پدر');
    const letters = 'ضصثقفغعهخحجچشسیبلاتنمکگظطزرذدپو';
    expect(bsFixKeyboardLayout(bsFixKeyboardLayout(letters, 'en'), 'fa')).toBe(letters);
  });

  it('keeps a text apart from the direction around it', () => {
    expect(bsBidiIsolate('IR 12')).toBe('\u2068IR 12\u2069');
    expect(bsBidiIsolate('')).toBe('');
  });
});

describe('Numbers in Persian words', () => {
  const WORDS: [number, string][] = [
    [0, 'صفر'],
    [7, 'هفت'],
    [15, 'پانزده'],
    [21, 'بیست و یک'],
    [100, 'صد'],
    [1000, 'هزار'],
    [1001, 'هزار و یک'],
    [2305, 'دو هزار و سیصد و پنج'],
    [1_000_000, 'یک میلیون'],
    [48_250_000, 'چهل و هشت میلیون و دویست و پنجاه هزار'],
    [3_000_000_000, 'سه میلیارد'],
    [1_200_000_000_000, 'هزار و دویست میلیارد'],
    [-42, 'منفی چهل و دو'],
  ];

  it('writes them, and reads them again', () => {
    for (const [number, words] of WORDS) {
      expect(bsNumberToPersianWords(number)).toBe(words);
      expect(bsPersianWordsToNumber(words)).toBe(number);
    }
    for (let n = 1; n < 2 ** 53 - 1; n = n * 3 + 17)
      expect(bsPersianWordsToNumber(bsNumberToPersianWords(n))).toBe(n);
  });

  it('counts', () => {
    const ordinal = (n: number) => bsNumberToPersianWords(n, { ordinal: true });
    expect([1, 2, 3, 10, 21, 23, 30, 33, 100, 1000].map(ordinal)).toEqual([
      'اول',
      'دوم',
      'سوم',
      'دهم',
      'بیست و یکم',
      'بیست و سوم',
      'سی‌ام',
      'سی و سوم',
      'صدم',
      'هزارم',
    ]);
  });

  it('has no words for what is no whole number', () => {
    for (const n of [1.5, NaN, Infinity, 2 ** 53, null, undefined])
      expect(bsNumberToPersianWords(n)).toBe('');
  });

  it('reads what people write', () => {
    expect(bsPersianWordsToNumber('يكصد و بيست')).toBe(120);
    expect(bsPersianWordsToNumber('یک هزار')).toBe(1000);
    expect(bsPersianWordsToNumber('۲۵ هزار')).toBe(25_000);
    expect(bsPersianWordsToNumber('5 میلیون و 200 هزار')).toBe(5_200_000);
    for (const text of ['', 'و', 'سلام', 'دو سه', 'بیست صد', 'هزار میلیون هزار میلیون'])
      expect(bsPersianWordsToNumber(text), text).toBeNull();
  });
});

describe('Numbers of people, companies and banks in Iran', () => {
  const RULES: [name: string, rule: (text: string) => boolean, good: string[], bad: string[]][] = [
    ['national ID', bsIsNationalId, ['0499370899'], ['1234567890', '1111111111', '499370899']],
    ['legal ID', bsIsLegalId, ['10380284790'], ['10380285692', '11111111111', '1038028479']],
    ['card', bsIsBankCard, ['6037701689095443'], ['6037701689095444', '0000000000000000']],
    [
      'Sheba',
      bsIsSheba,
      ['IR820540102680020817909002', 'ir820540102680020817909002'],
      ['IR820540102680020817909003', '820540102680020817909002', 'DE89370400440532013000'],
    ],
    [
      'mobile',
      bsIsIranMobile,
      [
        '09121234567',
        '9121234567',
        '+989121234567',
        '00989121234567',
        '989121234567',
        '+98 (0) 9121234567',
      ],
      ['0912123456', '02112345678', '+449121234567'],
    ],
    ['landline', bsIsIranLandline, ['02122334455', '+982122334455'], ['09121234567', '22334455']],
    ['postal code', bsIsIranPostalCode, ['1234567890'], ['123456789', '12345abcde']],
  ];

  for (const [name, rule, good, bad] of RULES)
    it(`tells a ${name} from a wrong one`, () => {
      for (const text of good) {
        expect(rule(text), text).toBe(true);
        expect(rule(inPersian(text)), 'in Persian digits').toBe(true);
        expect(rule(` ${text.slice(0, 4)} ${text.slice(4, 8)}-${text.slice(8)} `)).toBe(true);
      }
      for (const text of [...bad, '', 'سلام']) expect(rule(text), text).toBe(false);
    });

  it('writes a mobile number in one way', () => {
    expect(bsToIranMobile('۰۹۱۲ ۱۲۳ ۴۵۶۷')).toBe('09121234567');
    expect(bsToIranMobile('+98 912 123 4567')).toBe('09121234567');
    expect(bsToIranMobile('09121234567', 'e164')).toBe('+989121234567');
    expect(bsToIranMobile('0912')).toBeNull();
  });

  it('writes a card and a Sheba in groups of four', () => {
    expect(bsFormatBankNumber('۶۰۳۷۷۰۱۶۸۹۰۹۵۴۴۳')).toBe('6037 7016 8909 5443');
    expect(bsFormatBankNumber('ir820540102680020817909002')).toBe(
      'IR82 0540 1026 8002 0817 9090 02',
    );
    // As they are typed, too.
    expect(bsFormatBankNumber('60377')).toBe('6037 7');
  });

  it('makes up valid ones for tests, always the same', () => {
    const seen = new Set<string>();
    for (const seed of [0, 111_111_111, ...Array.from({ length: 198 }, (_, i) => i + 1)]) {
      expect(bsIsNationalId(bsFakeNationalId(seed)), `${seed}`).toBe(true);
      expect(bsIsBankCard(bsFakeBankCard(seed)), `${seed}`).toBe(true);
      expect(bsIsSheba(bsFakeSheba(seed)), `${seed}`).toBe(true);
      seen.add(bsFakeNationalId(seed)).add(bsFakeBankCard(seed)).add(bsFakeSheba(seed));
    }
    expect(seen.size).toBe(600);
    expect(bsFakeNationalId(7)).toBe(bsFakeNationalId(7));
  });

  it('checks fields, and leaves empty ones to `required`', () => {
    const errors = (text: string | null) => BsPersianValidators.nationalId(new FormControl(text));
    expect(errors('0499370899')).toBeNull();
    expect(errors('')).toBeNull();
    expect(errors(null)).toBeNull();
    expect(errors('1')).toEqual({ bsNationalId: true });
    expect(BsPersianValidators.sheba(new FormControl('1'))).toEqual({ bsSheba: true });
  });
});
