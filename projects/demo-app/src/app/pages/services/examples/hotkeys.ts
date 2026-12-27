import { Component, inject, signal } from '@angular/core';
import { BsHotkeysService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-hotkeys-example',
  template: `
    <table class="table">
      <thead>
        <tr>
          <th scope="col">Keys</th>
          <th scope="col">What they do</th>
        </tr>
      </thead>
      <tbody>
        @for (shortcut of hotkeys.shortcuts(); track shortcut) {
          <tr>
            <td>
              <kbd>{{ shortcut.label }}</kbd>
            </td>
            <td>{{ shortcut.description }}</td>
          </tr>
        }
      </tbody>
    </table>
    <p class="mb-0" role="status">{{ last() }}</p>
  `,
})
export class HotkeysExample {
  protected readonly hotkeys = inject(BsHotkeysService);
  protected readonly last = signal('Nothing yet');

  constructor() {
    const add = (keys: string, description: string) =>
      this.hotkeys.register({ keys, description, group: 'Orders' }, () =>
        this.last.set(description),
      );
    add('g o', 'Go to the orders');
    add('mod+shift+U', 'Send the order');
    add('shift+?', 'Show the shortcuts');
  }
}
