import { Component, signal } from '@angular/core';
import { BsDrawer, BsDrawerDismiss } from '@whiteink/ngxb/drawer';

@Component({
  selector: 'app-navbar-example',
  imports: [BsDrawer, BsDrawerDismiss],
  template: `
    <nav class="navbar sm:navbar-expand" aria-label="Example">
      <div class="container-fluid">
        <span class="navbar-brand">Trips</span>
        <button
          type="button"
          class="btn-icon navbar-toggler"
          aria-label="Menu"
          aria-haspopup="dialog"
          (click)="open.set(true)"
        >
          <span class="navbar-toggler-icon"></span>
        </button>
        <dialog bsDrawer placement="end" aria-labelledby="navbar-title" [(open)]="open">
          <div class="drawer-header">
            <h3 class="drawer-title" id="navbar-title">Menu</h3>
            <button type="button" class="btn-close" aria-label="Close" bsDrawerDismiss></button>
          </div>
          <div class="drawer-body">
            <ul class="nav navbar-nav">
              @for (item of items; track item) {
                <li class="nav-item">
                  <button
                    type="button"
                    class="nav-link"
                    bsDrawerDismiss
                    (click)="current.set(item)"
                  >
                    {{ item }}
                  </button>
                </li>
              }
            </ul>
          </div>
        </dialog>
      </div>
    </nav>
    <p class="form-text" role="status">Chosen: {{ current() }}</p>
  `,
})
export class NavbarExample {
  protected readonly items = ['Planned', 'Past', 'Saved'];
  protected readonly current = signal('Planned');
  protected readonly open = signal(false);
}
