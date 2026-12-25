import type { BsDatepickerLabels } from '@whiteink/ngxb/datepicker';

export type Locale = 'en' | 'fa' | 'ar' | 'he';

/** The library's own labels are English, so that entry stays empty. */
export const LABELS: Record<Locale, Partial<BsDatepickerLabels>> = {
  en: {},
  fa: {
    calendar: 'تقویم',
    previousMonth: 'ماه قبل',
    nextMonth: 'ماه بعد',
    previousYears: 'سال‌های قبل',
    nextYears: 'سال‌های بعد',
    chooseMonth: 'انتخاب ماه',
    chooseYear: 'انتخاب سال',
    chooseEndDate: 'تاریخ پایان را انتخاب کنید.',
  },
  ar: {
    calendar: 'التقويم',
    previousMonth: 'الشهر السابق',
    nextMonth: 'الشهر التالي',
    previousYears: 'السنوات السابقة',
    nextYears: 'السنوات التالية',
    chooseMonth: 'اختر الشهر',
    chooseYear: 'اختر السنة',
    chooseEndDate: 'اختر تاريخ الانتهاء.',
  },
  he: {
    calendar: 'לוח שנה',
    previousMonth: 'החודש הקודם',
    nextMonth: 'החודש הבא',
    previousYears: 'שנים קודמות',
    nextYears: 'שנים הבאות',
    chooseMonth: 'בחירת חודש',
    chooseYear: 'בחירת שנה',
    chooseEndDate: 'יש לבחור תאריך סיום.',
  },
};
