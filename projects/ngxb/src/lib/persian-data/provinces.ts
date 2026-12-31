export interface BsIranProvince {
  /** Of ISO 3166-2, such as `'IR-23'`, with the numbers that are in use since November 2020. */
  code: string;
  name: string;
  nameFa: string;
  /** Of its landlines, as dialled in the country, such as `'021'`. */
  areaCode: string;
}

/**
 * The 31 provinces, in the order of their codes. As of August 2026.
 *
 * Sources: ISO 3166-2:IR for the codes, and for the area codes the national numbering plan that
 * Iran gave to the ITU on 24 August 2026.
 */
export const BS_IRAN_PROVINCES: readonly BsIranProvince[] = [
  { code: 'IR-00', name: 'Markazi', nameFa: 'مرکزی', areaCode: '086' },
  { code: 'IR-01', name: 'Gilan', nameFa: 'گیلان', areaCode: '013' },
  { code: 'IR-02', name: 'Mazandaran', nameFa: 'مازندران', areaCode: '011' },
  { code: 'IR-03', name: 'East Azerbaijan', nameFa: 'آذربایجان شرقی', areaCode: '041' },
  { code: 'IR-04', name: 'West Azerbaijan', nameFa: 'آذربایجان غربی', areaCode: '044' },
  { code: 'IR-05', name: 'Kermanshah', nameFa: 'کرمانشاه', areaCode: '083' },
  { code: 'IR-06', name: 'Khuzestan', nameFa: 'خوزستان', areaCode: '061' },
  { code: 'IR-07', name: 'Fars', nameFa: 'فارس', areaCode: '071' },
  { code: 'IR-08', name: 'Kerman', nameFa: 'کرمان', areaCode: '034' },
  { code: 'IR-09', name: 'Razavi Khorasan', nameFa: 'خراسان رضوی', areaCode: '051' },
  { code: 'IR-10', name: 'Isfahan', nameFa: 'اصفهان', areaCode: '031' },
  { code: 'IR-11', name: 'Sistan and Baluchestan', nameFa: 'سیستان و بلوچستان', areaCode: '054' },
  { code: 'IR-12', name: 'Kurdistan', nameFa: 'کردستان', areaCode: '087' },
  { code: 'IR-13', name: 'Hamadan', nameFa: 'همدان', areaCode: '081' },
  {
    code: 'IR-14',
    name: 'Chaharmahal and Bakhtiari',
    nameFa: 'چهارمحال و بختیاری',
    areaCode: '038',
  },
  { code: 'IR-15', name: 'Lorestan', nameFa: 'لرستان', areaCode: '066' },
  { code: 'IR-16', name: 'Ilam', nameFa: 'ایلام', areaCode: '084' },
  {
    code: 'IR-17',
    name: 'Kohgiluyeh and Boyer-Ahmad',
    nameFa: 'کهگیلویه و بویراحمد',
    areaCode: '074',
  },
  { code: 'IR-18', name: 'Bushehr', nameFa: 'بوشهر', areaCode: '077' },
  { code: 'IR-19', name: 'Zanjan', nameFa: 'زنجان', areaCode: '024' },
  { code: 'IR-20', name: 'Semnan', nameFa: 'سمنان', areaCode: '023' },
  { code: 'IR-21', name: 'Yazd', nameFa: 'یزد', areaCode: '035' },
  { code: 'IR-22', name: 'Hormozgan', nameFa: 'هرمزگان', areaCode: '076' },
  { code: 'IR-23', name: 'Tehran', nameFa: 'تهران', areaCode: '021' },
  { code: 'IR-24', name: 'Ardabil', nameFa: 'اردبیل', areaCode: '045' },
  { code: 'IR-25', name: 'Qom', nameFa: 'قم', areaCode: '025' },
  { code: 'IR-26', name: 'Qazvin', nameFa: 'قزوین', areaCode: '028' },
  { code: 'IR-27', name: 'Golestan', nameFa: 'گلستان', areaCode: '017' },
  { code: 'IR-28', name: 'North Khorasan', nameFa: 'خراسان شمالی', areaCode: '058' },
  { code: 'IR-29', name: 'South Khorasan', nameFa: 'خراسان جنوبی', areaCode: '056' },
  { code: 'IR-30', name: 'Alborz', nameFa: 'البرز', areaCode: '026' },
];
