import { Component, inject } from '@angular/core';
import { BsDownloadService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-download-example',
  template: `
    <div class="d-flex flex-wrap gap-3">
      <button type="button" class="btn-solid theme-primary" (click)="saveCsv()">CSV</button>
      <button
        type="button"
        class="btn-outline theme-secondary"
        (click)="files.downloadJson(rows, 'guests.json')"
      >
        JSON
      </button>
      <button
        type="button"
        class="btn-outline theme-secondary"
        (click)="files.downloadText('Bring the keys.', 'note.txt')"
      >
        Text
      </button>
    </div>
  `,
})
export class DownloadExample {
  protected readonly files = inject(BsDownloadService);
  protected readonly rows = [
    { name: 'Sara Ahmadi', city: 'تهران', nights: 3 },
    { name: 'Jonas Weber', city: 'Kiel', nights: 1 },
  ];

  protected saveCsv(): void {
    const headers = { name: 'Name', city: 'City', nights: 'Nights' };
    this.files.downloadCsv(this.rows, 'guests.csv', { headers });
  }
}
