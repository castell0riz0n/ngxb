import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  BsFab,
  BsFabAction,
  BsFabDirection,
  BsFabMenu,
  BsFabPosition,
  BsFabScope,
  BsFabTrigger,
} from '@whiteink/ngxb/fab';

@Component({
  selector: 'app-playground-example',
  imports: [BsFab, BsFabAction, BsFabMenu, FormsModule],
  template: `
    <div class="d-flex flex-wrap gap-3 mb-3">
      <label>
        Position
        <select name="position" class="form-control" [(ngModel)]="position">
          @for (value of positions; track value) {
            <option>{{ value }}</option>
          }
        </select>
      </label>
      <label>
        Direction
        <select name="direction" class="form-control" [(ngModel)]="direction">
          @for (value of directions; track value) {
            <option>{{ value }}</option>
          }
        </select>
      </label>
      <label>
        Trigger
        <select name="trigger" class="form-control" [(ngModel)]="trigger">
          @for (value of triggers; track value) {
            <option>{{ value }}</option>
          }
        </select>
      </label>
      <label>
        Scope
        <select name="scope" class="form-control" [(ngModel)]="scope">
          <option>container</option>
          <option>viewport</option>
        </select>
      </label>
      <label>
        Text
        <select name="dir" class="form-control" [(ngModel)]="dir">
          <option>ltr</option>
          <option>rtl</option>
        </select>
      </label>
    </div>
    <label class="d-flex gap-2 mb-3">
      <input name="backdrop" type="checkbox" class="check" [(ngModel)]="backdrop" />
      Darken the page
    </label>
    <div class="box position-relative border rounded-3" [dir]="dir()">
      <bs-fab-menu
        [position]="position()"
        [direction]="direction()"
        [trigger]="trigger()"
        [scope]="scope()"
        [backdrop]="backdrop()"
      >
        <button class="btn-solid theme-primary" aria-label="Share" bsFab>
          <i class="bi bi-plus-lg" aria-hidden="true"></i>
        </button>
        @for (action of actions; track action.label) {
          <button class="btn-solid theme-secondary" bsFabAction [label]="action.label">
            <i [class]="action.icon" aria-hidden="true"></i>
          </button>
        }
      </bs-fab-menu>
    </div>
  `,
  styles: `
    .box {
      block-size: 20rem;
    }
  `,
})
export class PlaygroundExample {
  protected readonly positions: BsFabPosition[] = [
    'bottom-end',
    'bottom-center',
    'bottom-start',
    'top-end',
    'top-center',
    'top-start',
  ];
  protected readonly directions: BsFabDirection[] = ['auto', 'up', 'down', 'start', 'end'];
  protected readonly triggers: BsFabTrigger[] = ['click', 'hover', 'focus', 'both'];
  protected readonly actions = [
    { label: 'Mail', icon: 'bi bi-envelope' },
    { label: 'Copy', icon: 'bi bi-copy' },
    { label: 'Print', icon: 'bi bi-printer' },
  ];

  protected readonly position = signal<BsFabPosition>('bottom-end');
  protected readonly direction = signal<BsFabDirection>('auto');
  protected readonly trigger = signal<BsFabTrigger>('click');
  protected readonly scope = signal<BsFabScope>('container');
  protected readonly dir = signal<'ltr' | 'rtl'>('ltr');
  protected readonly backdrop = signal(false);
}
