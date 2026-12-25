import { Component, signal } from '@angular/core';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';

@Component({
  selector: 'app-form-example',
  imports: [BsMenu, BsMenuToggle],
  template: `
    <button type="button" class="btn-outline theme-secondary" [bsMenuToggle]="menu">Rename</button>
    <div bsMenu [(open)]="open" #menu="bsMenu">
      <form class="d-flex flex-column gap-2 p-3" (submit)="save($event, field.value)">
        <label class="form-label mb-0" for="menu-name">Name</label>
        <input class="form-control" id="menu-name" autocomplete="off" [value]="name()" #field />
        <button type="submit" class="btn-solid theme-primary">Save</button>
      </form>
    </div>
    <p class="form-text" role="status">Name: {{ name() }}</p>
  `,
})
export class FormExample {
  protected readonly name = signal('Summer trip');
  protected readonly open = signal(false);

  protected save(event: Event, name: string): void {
    event.preventDefault();
    this.name.set(name);
    this.open.set(false);
  }
}
