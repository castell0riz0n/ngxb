import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'An editor for texts in which Persian, Arabic or Hebrew and English stand side by side. It needs ProseMirror: ng add @whiteink/ngxb --rich-editor.',
  examples: EXAMPLES,
  api: API,
  config: (locale) =>
    locale === 'fa'
      ? {
          richEditor: {
            labels: {
              toolbar: 'قالب‌بندی',
              tools: {
                undo: 'واگرد',
                redo: 'ازنو',
                heading: 'عنوان',
                bold: 'پررنگ',
                italic: 'کج',
                underline: 'زیرخط',
                strike: 'خط‌خورده',
                sub: 'زیرنویس',
                sup: 'بالانویس',
                code: 'کد',
                color: 'رنگ متن',
                highlight: 'رنگ زمینه',
                clear: 'پاک کردن قالب',
                alignStart: 'چینش از آغاز',
                alignCenter: 'وسط‌چین',
                alignEnd: 'چینش از پایان',
                alignJustify: 'تراز دو طرف',
                bulletList: 'فهرست نقطه‌ای',
                orderedList: 'فهرست شماره‌دار',
                taskList: 'فهرست کارها',
                indent: 'بردن به درون',
                outdent: 'آوردن به بیرون',
                quote: 'نقل قول',
                codeBlock: 'بلوک کد',
                rule: 'خط جداکننده',
                link: 'پیوند',
                dirLtr: 'پاراگراف چپ به راست',
                dirRtl: 'پاراگراف راست به چپ',
                dirAuto: 'پاراگراف از روی متن',
                inlineLtr: 'واژه‌های چپ به راست',
                inlineRtl: 'واژه‌های راست به چپ',
                bdi: 'واژه‌های مستقل',
                insertMark: 'نشانه‌های پنهان',
                mode: 'نما',
                fullscreen: 'تمام پنجره',
              },
              heading: (level) => (level ? `عنوان ${level.toLocaleString('fa')}` : 'پاراگراف'),
              modes: { wysiwyg: 'ویرایش', preview: 'پیش‌نمایش', source: 'HTML' },
              dirs: { auto: 'از روی متن', ltr: 'چپ به راست', rtl: 'راست به چپ' },
              phone: 'به پهنای تلفن',
              plainCode: 'متن ساده',
              noColor: 'بی‌رنگ',
              plainHighlight: 'ماژیک',
              marks: { zwnj: 'نیم‌فاصله', lrm: 'نشانه چپ به راست', rlm: 'نشانه راست به چپ' },
              address: 'نشانی',
              newTab: 'باز شدن در زبانه تازه',
              apply: 'اعمال',
              remove: 'برداشتن پیوند',
              wrongAddress: 'این نشانی نمی‌تواند پیوند باشد.',
              words: (count) => `${count} واژه`,
              characters: (count, max) => (max ? `${count} از ${max} نویسه` : `${count} نویسه`),
              keys: 'با Alt+F10 به نوار ابزار بروید. در فهرست، کلید Tab مورد را جابه‌جا می‌کند. برای خروج، Escape و سپس Tab را بزنید.',
            },
            colors: [
              { label: 'اصلی', class: 'fg-emphasis-primary' },
              { label: 'سبز', class: 'fg-emphasis-success' },
              { label: 'سرخ', class: 'fg-emphasis-danger' },
              { label: 'زرد', class: 'fg-emphasis-warning' },
            ],
          },
        }
      : {},
};
