import { Component, effect, inject, signal } from '@angular/core';
import { BsCan, BsPermissionService } from '@whiteink/ngxb/permissions';

@Component({
  selector: 'app-basic-example',
  imports: [BsCan],
  // Only for this example. An app has one for all of it.
  providers: [BsPermissionService],
  template: `
    <fieldset class="mb-3">
      <legend class="form-label">Look at the page as</legend>
      @for (one of roles; track one.name) {
        <label class="d-inline-flex gap-2 me-3">
          <input
            type="radio"
            class="radio"
            name="role"
            [checked]="role() === one"
            (change)="role.set(one)"
          />
          {{ one.name }}
        </label>
      }
    </fieldset>
    <div class="d-flex flex-wrap gap-2 align-items-center">
      <button type="button" class="btn-outline theme-secondary">Print</button>
      <button *bsCan="'orders.edit'" type="button" class="btn-outline theme-secondary">Edit</button>
      <button
        *bsCan="['orders.edit', 'orders.delete']; all: true; else locked"
        type="button"
        class="btn-outline theme-danger"
      >
        Delete
      </button>
      <ng-template #locked
        ><span class="fg-2">Only a manager can delete an order.</span></ng-template
      >
    </div>
  `,
})
export class BasicExample {
  protected readonly roles = [
    { name: 'Guest', permissions: [] },
    { name: 'Clerk', permissions: ['orders.edit'] },
    { name: 'Manager', permissions: ['orders.edit', 'orders.delete'] },
  ];
  protected readonly role = signal(this.roles[1]);

  constructor() {
    const service = inject(BsPermissionService);
    // In an app, this is what the server says after the login.
    effect(() => service.set(this.role().permissions));
  }
}
