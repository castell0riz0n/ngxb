import { Component, signal } from '@angular/core';
import { BsMarkdown, BsMarkdownDir } from '@whiteink/ngxb/markdown';

@Component({
  selector: 'app-markdown-directions-example',
  imports: [BsMarkdown],
  template: `
    <div class="btn-group mb-4" role="group" aria-label="Direction">
      @for (choice of choices; track choice) {
        <button
          type="button"
          class="btn-outline theme-secondary"
          [class.active]="dir() === choice"
          [attr.aria-pressed]="dir() === choice"
          (click)="dir.set(choice)"
        >
          {{ choice }}
        </button>
      }
    </div>
    <bs-markdown [value]="text" [dir]="dir()" [anchors]="false" />
  `,
})
export class DirectionsExample {
  protected readonly choices: BsMarkdownDir[] = ['auto', 'ltr', 'rtl'];
  protected readonly dir = signal<BsMarkdownDir>('auto');
  protected readonly text = `### نصب کتابخانه

برای شروع، \`npm install\` را در پوشه‌ی پروژه اجرا کنید.

The same in English: run \`npm install\` in the folder of your project.

1. فایل \`angular.json\` را باز کنید.
2. نشانی CSS را به \`styles\` اضافه کنید.

> [!NOTE]
> کد همیشه از چپ به راست نوشته می‌شود.

\`\`\`bash
npm install @whiteink/ngxb
\`\`\`

| نام | قیمت |
| --- | ---: |
| کتاب | ۱۲۰٬۰۰۰ |
| Pen | ۱۵٬۰۰۰ |`;
}
