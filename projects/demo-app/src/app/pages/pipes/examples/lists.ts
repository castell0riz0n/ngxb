import { Component, signal } from '@angular/core';
import { BsJoinPipe, BsPluralPipe } from '@whiteink/ngxb/pipes';

@Component({
  selector: 'app-lists-example',
  imports: [BsJoinPipe, BsPluralPipe],
  template: `
    <div class="d-flex flex-wrap gap-3">
      <button type="button" class="btn-solid theme-primary" (click)="add()">Add a guest</button>
      <button type="button" class="btn-outline theme-secondary" (click)="guests.set([])">
        Remove all
      </button>
    </div>
    <p class="mt-3" role="status">
      {{
        guests().length | bsPlural: { '=0': 'Nobody comes', one: '# guest:', other: '# guests:' }
      }}
      {{ guests() | bsJoin: 'and' : 'name' }}
    </p>
    <p class="mb-0">
      You would be the
      {{
        guests().length + 1
          | bsPlural: { one: '#st', two: '#nd', few: '#rd', other: '#th' } : { type: 'ordinal' }
      }}
    </p>
  `,
})
export class ListsExample {
  private readonly names = ['Sara', 'Tom', 'Noor', 'Ada', 'Jonas'];
  protected readonly guests = signal([{ name: 'Sara' }, { name: 'Tom' }]);

  protected add(): void {
    this.guests.update((all) => [...all, { name: this.names[all.length % this.names.length] }]);
  }
}
