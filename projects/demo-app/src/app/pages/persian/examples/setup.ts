import { Component, signal } from '@angular/core';
import { provideBsScopedConfig } from '@whiteink/ngxb';
import { BsCombobox } from '@whiteink/ngxb/combobox';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { BsFileUpload } from '@whiteink/ngxb/file-upload';
import { BsPagination } from '@whiteink/ngxb/pagination';
import { bsPersianConfig } from '@whiteink/ngxb/persian';

@Component({
  selector: 'app-setup-example',
  imports: [BsCombobox, BsFileUpload, BsInputDatepicker, BsPagination],
  // This page is in English. An app in Persian has providePersian() in its app.config.ts instead.
  providers: [provideBsScopedConfig(bsPersianConfig())],
  template: `
    <div class="d-flex flex-column gap-3" dir="rtl" lang="fa">
      <div>
        <label class="form-label" for="setup-date">تاریخ سفر</label>
        <input class="form-control" id="setup-date" bsDatepicker [(value)]="date" />
      </div>
      <div>
        <label class="form-label" for="setup-cities">شهرها</label>
        <bs-combobox
          inputId="setup-cities"
          clearable
          multiple
          selectAll
          [options]="cities"
          [(value)]="chosen"
        />
      </div>
      <bs-file-upload aria-label="مدارک" multiple [maxFiles]="3" />
      <bs-pagination summary [pageSizeOptions]="[10, 25]" [total]="248" [(page)]="page" />
    </div>
  `,
})
export class SetupExample {
  protected readonly cities = ['اصفهان', 'تبریز', 'شیراز', 'مشهد', 'یزد'];
  protected readonly chosen = signal<string[]>(['شیراز']);
  protected readonly date = signal(null);
  protected readonly page = signal(3);
}
