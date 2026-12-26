import { Component, signal } from '@angular/core';
import { BsFab } from '@whiteink/ngxb/fab';
import { BsTooltip } from '@whiteink/ngxb/tooltip';

@Component({
  selector: 'app-single-example',
  imports: [BsFab, BsTooltip],
  template: `
    <div class="box position-relative border rounded-3 p-3">
      <p class="mb-0">{{ trips() }} trips</p>
      <button
        class="btn-solid theme-secondary btn-sm"
        aria-label="Search"
        bsTooltip="Search"
        bsFab
        position="top-end"
        scope="container"
      >
        <i class="bi bi-search" aria-hidden="true"></i>
      </button>
      <button class="btn-subtle theme-success" bsFab position="bottom-start" scope="container">
        <i class="bi bi-chat-dots" aria-hidden="true"></i>
        <span class="visually-hidden">Messages, 3 new</span>
        <span class="badge theme-danger" aria-hidden="true">3</span>
      </button>
      <button
        class="btn-solid theme-primary"
        bsFab
        extended
        position="bottom-end"
        scope="container"
        (click)="trips.set(trips() + 1)"
      >
        <i class="bi bi-plus-lg" aria-hidden="true"></i>
        New trip
      </button>
    </div>
  `,
  styles: `
    .box {
      block-size: 16rem;
    }
  `,
})
export class SingleExample {
  protected readonly trips = signal(4);
}
