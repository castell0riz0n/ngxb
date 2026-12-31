import type { Example } from '../../shared/component-page';
import { HolidaysExample } from './examples/holidays';
import { ProvincesExample } from './examples/provinces';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'provinces',
    title: 'Choose a province',
    text: 'Keep the code: names are written in more than one way. The area code is as dialled in the country.',
    component: ProvincesExample,
    source: SOURCES['provinces'],
  },
  {
    id: 'holidays',
    title: 'Holidays with a fixed day',
    text: 'bsIranSolarHolidayDates gives them as dates, for datetime.holidays in the settings. Those that follow the moon are not here: calendars disagree about them by a day, so take them from your server.',
    component: HolidaysExample,
    source: SOURCES['holidays'],
  },
];
