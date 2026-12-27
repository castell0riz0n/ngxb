import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Draws Markdown, also that of people whom you do not know, and lets people write it. It needs the package marked: npm install marked.',
  examples: EXAMPLES,
  api: API,
  config: (locale) =>
    locale === 'fa'
      ? {
          markdown: {
            labels: {
              copyCode: 'کپی کد',
              anchor: (heading) => `پیوند به ${heading}`,
              zoom: (alt) => `نمایش بزرگ‌تر ${alt}`,
              close: 'بستن',
              task: (isDone) => (isDone ? 'انجام شده' : 'انجام نشده'),
              callouts: {
                note: 'نکته',
                tip: 'پیشنهاد',
                important: 'مهم',
                warning: 'هشدار',
                caution: 'خطر',
              },
            },
            editor: {
              labels: {
                toolbar: 'قالب‌بندی',
                tools: {
                  undo: 'واگرد',
                  redo: 'ازنو',
                  heading: 'عنوان',
                  bold: 'پررنگ',
                  italic: 'کج',
                  strike: 'خط‌خورده',
                  code: 'کد',
                  bulletList: 'فهرست نقطه‌ای',
                  orderedList: 'فهرست شماره‌دار',
                  taskList: 'فهرست کارها',
                  quote: 'نقل قول',
                  codeBlock: 'بلوک کد',
                  link: 'پیوند',
                  image: 'تصویر',
                  table: 'جدول',
                  rule: 'خط جداکننده',
                  dir: 'جهت',
                  mode: 'نما',
                  fullscreen: 'تمام پنجره',
                },
                heading: (level) => (level ? `عنوان ${level.toLocaleString('fa')}` : 'پاراگراف'),
                modes: { write: 'نوشتن', preview: 'پیش‌نمایش', split: 'کنار هم' },
                dirs: { auto: 'از روی متن', ltr: 'چپ به راست', rtl: 'راست به چپ' },
                empty: 'هنوز چیزی برای نمایش نیست.',
                rows: 'سطرها',
                columns: 'ستون‌ها',
                insert: 'درج',
                words: (count) => `${count} واژه`,
                characters: (count, max) => (max ? `${count} از ${max} نویسه` : `${count} نویسه`),
                position: (line, column) => `سطر ${line}، ستون ${column}`,
                leave:
                  'در فهرست، کلید Tab مورد را جابه‌جا می‌کند. برای خروج، Escape و سپس Tab را بزنید.',
              },
            },
          },
        }
      : {},
};
