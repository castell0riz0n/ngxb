import { Component, signal } from '@angular/core';
import { BsContextMenu, BsContextMenuItem } from '@whiteink/ngxb/context-menu';

interface File {
  name: string;
  isPinned: boolean;
  size: 'small' | 'large';
}

@Component({
  selector: 'app-basic-example',
  imports: [BsContextMenu],
  template: `
    <ul class="list-group">
      @for (file of files(); track file.name) {
        <li
          class="list-group-item"
          tabindex="0"
          [bsContextMenu]="items"
          [bsContextMenuData]="file"
          [bsContextMenuLabel]="file.name"
        >
          {{ file.name }} {{ file.isPinned ? '(pinned)' : '' }}
        </li>
      }
    </ul>
    <p class="mt-3 mb-0" role="status">{{ last() }}</p>
  `,
})
export class BasicExample {
  protected readonly last = signal('Right click a file, or focus it and press Shift+F10.');
  protected readonly files = signal<File[]>([
    { name: 'Budget.xlsx', isPinned: true, size: 'small' },
    { name: 'Guests.docx', isPinned: false, size: 'large' },
  ]);

  protected readonly items = (file: File): BsContextMenuItem<File>[] => [
    { type: 'header', label: 'File' },
    { label: 'Open', icon: 'bi bi-folder2-open', shortcut: 'Enter', action: this.say('Opened') },
    { label: 'Copy', icon: 'bi bi-copy', shortcut: 'Control+C', action: this.say('Copied') },
    { label: 'Share', icon: 'bi bi-share', disabled: true },
    {
      label: 'Move to',
      icon: 'bi bi-arrow-right-square',
      items: [
        { label: 'Archive', action: this.say('Archived') },
        {
          label: 'Projects',
          items: [
            { label: 'Wedding', action: this.say('Moved to Wedding:') },
            { label: 'House', action: this.say('Moved to House:') },
          ],
        },
      ],
    },
    { type: 'divider' },
    {
      type: 'checkbox',
      label: 'Pinned',
      checked: file.isPinned,
      action: () => this.change(file, { isPinned: !file.isPinned }),
    },
    ...(['small', 'large'] as const).map((size) => ({
      type: 'radio' as const,
      label: size === 'small' ? 'Small icon' : 'Large icon',
      checked: file.size === size,
      action: () => this.change(file, { size }),
    })),
    { type: 'divider' },
    { label: 'Delete', icon: 'bi bi-trash', danger: true, action: this.say('Deleted') },
  ];

  private say(done: string) {
    return ({ name }: File) => this.last.set(`${done} ${name}`);
  }

  private change(file: File, change: Partial<File>): void {
    this.files.update((files) =>
      files.map((other) => (other === file ? { ...file, ...change } : other)),
    );
  }
}
