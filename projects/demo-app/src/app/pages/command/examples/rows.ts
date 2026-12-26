import { Component, signal } from '@angular/core';
import { BsAvatar } from '@whiteink/ngxb/avatar';
import { BsHighlight } from '@whiteink/ngxb/combobox';
import { BsCommand, BsCommandItem, BsCommandPalette } from '@whiteink/ngxb/command';

@Component({
  selector: 'app-rows-example',
  imports: [BsAvatar, BsCommandItem, BsCommandPalette, BsHighlight],
  template: `
    <button type="button" class="btn-outline theme-secondary" (click)="open.set(true)">
      Call someone
    </button>
    <bs-command
      shortcut=""
      placeholder="Name or place"
      [commands]="people"
      [(open)]="open"
      (run)="called.set($event.label)"
    >
      <ng-template bsCommandItem let-person let-query="query">
        <bs-avatar size="sm" [name]="person.label" />
        <span>
          <span [bsHighlight]="person.label" [query]="query"></span>
          <small class="d-block">{{ person.hint }}</small>
        </span>
      </ng-template>
    </bs-command>
    <p class="mt-3 mb-0" role="status">
      {{ called() ? 'Calling ' + called() : 'Nobody called yet' }}
    </p>
  `,
})
export class RowsExample {
  protected readonly open = signal(false);
  protected readonly called = signal('');
  protected readonly people: BsCommand[] = [
    { id: '1', label: 'Ingrid Moe', hint: 'Bergen', keywords: ['Bergen'] },
    { id: '2', label: 'Tomas Reis', hint: 'Porto', keywords: ['Porto'] },
    { id: '3', label: 'Eleni Vasil', hint: 'Piraeus', keywords: ['Piraeus'] },
  ];
}
