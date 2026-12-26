import { Component, signal } from '@angular/core';
import { BsCommand, BsCommandPalette } from '@whiteink/ngxb/command';

@Component({
  selector: 'app-basic-example',
  imports: [BsCommandPalette],
  template: `
    <button type="button" class="btn-outline theme-secondary" (click)="open.set(true)">
      What do you want to do?
      @if (palette.shortcutLabel()) {
        <kbd>{{ palette.shortcutLabel() }}</kbd>
      }
    </button>
    <bs-command
      #palette="bsCommand"
      shortcut="Control+Shift+K"
      [commands]="commands"
      [(open)]="open"
      (run)="done.set($event.label)"
    />
    <p class="mt-3 mb-0" role="status">{{ done() ? 'Done: ' + done() : 'Nothing done yet' }}</p>
  `,
})
export class BasicExample {
  protected readonly open = signal(false);
  protected readonly done = signal('');
  protected readonly commands: BsCommand[] = [
    {
      id: 'new',
      label: 'New letter',
      group: 'Letters',
      iconClass: 'bi bi-envelope',
      keywords: ['write', 'mail'],
      hint: 'N',
    },
    {
      id: 'search',
      label: 'Search the letters',
      group: 'Letters',
      iconClass: 'bi bi-search',
      hint: '/',
    },
    {
      id: 'send',
      label: 'Send again',
      group: 'Letters',
      iconClass: 'bi bi-send',
      disabled: true,
    },
    {
      id: 'dark',
      label: 'Dark colours',
      group: 'Look',
      iconClass: 'bi bi-moon',
      keywords: ['night', 'theme'],
    },
    {
      id: 'bigger',
      label: 'Bigger letters',
      group: 'Look',
      iconClass: 'bi bi-type',
      keywords: ['font', 'size', 'zoom'],
    },
  ];
}
