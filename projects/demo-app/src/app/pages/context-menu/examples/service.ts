import { Component, inject, signal } from '@angular/core';
import { BsContextMenuItem, BsContextMenuService } from '@whiteink/ngxb/context-menu';

@Component({
  selector: 'app-service-example',
  template: `
    <svg
      viewBox="0 0 300 100"
      role="img"
      aria-label="A field to put points on"
      (contextmenu)="open($event)"
    >
      @for (point of points(); track $index) {
        <circle r="4" [attr.cx]="point.x" [attr.cy]="point.y" />
      }
    </svg>
  `,
  styles: `
    svg {
      display: block;
      inline-size: 100%;
      max-inline-size: 30rem;
      background-color: var(--bs-bg-2);
      fill: var(--bs-primary-bg);
    }
  `,
})
export class ServiceExample {
  private readonly menu = inject(BsContextMenuService);
  protected readonly points = signal([{ x: 60, y: 40 }]);

  protected open(event: MouseEvent): void {
    event.preventDefault();
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const point = {
      x: ((event.clientX - box.left) / box.width) * 300,
      y: ((event.clientY - box.top) / box.height) * 100,
    };
    const items: BsContextMenuItem<typeof point>[] = [
      { label: 'Put a point here', action: (at) => this.points.update((all) => [...all, at]) },
      { label: 'Remove all', danger: true, action: () => this.points.set([]) },
    ];
    this.menu.open(event, items, point, { ariaLabel: 'Points' });
  }
}
