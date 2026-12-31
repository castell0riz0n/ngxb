import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'BS_IRAN_PROVINCES',
    text: 'All 31, as of August 2026. The codes are those of ISO 3166-2:IR since November 2020, and the area codes those of the numbering plan that Iran gave to the ITU.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['code', 'string', 'Such as IR-23. Older lists have other numbers.'],
      ['name, nameFa', 'string', 'In English and in Persian.'],
      ['areaCode', 'string', 'Of its landlines, such as 021.'],
    ],
  },
  {
    title: 'Holidays',
    text: 'As of the calendar for 1405. The state can add days, so an app for wages or law needs a source of its own.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'BS_IRAN_SOLAR_HOLIDAYS',
        '{ month, day, name }[]',
        'Those with the same day in every Jalali year. The last one, 30 Esfand, is only there in leap years.',
      ],
      [
        'bsIranSolarHolidayDates(jalaliYear)',
        'string[]',
        'Their Gregorian dates in that year, in the same order. There is one more in a leap year.',
      ],
    ],
  },
];
