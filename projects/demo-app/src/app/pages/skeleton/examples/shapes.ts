import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsSkeleton, BsSkeletonAnimation } from '@whiteink/ngxb/skeleton';

@Component({
  selector: 'app-skeleton-shapes-example',
  imports: [BsSkeleton, FormsModule],
  template: `
    <div class="mb-4">
      <label class="form-label" for="skeleton-animation">Animation</label>
      <select class="form-control w-auto" id="skeleton-animation" [(ngModel)]="animation">
        @for (animation of animations; track animation) {
          <option [value]="animation">{{ animation }}</option>
        }
      </select>
    </div>
    <div class="d-flex flex-wrap align-items-start gap-5" aria-busy="true">
      <bs-skeleton lines="3" width="12rem" [animation]="animation()" />
      <bs-skeleton shape="circle" width="5rem" [animation]="animation()" />
      <bs-skeleton shape="rect" width="10rem" height="5rem" [animation]="animation()" />
      <bs-skeleton shape="card" width="14rem" [animation]="animation()" />
    </div>
  `,
})
export class ShapesExample {
  protected readonly animations: BsSkeletonAnimation[] = ['glow', 'wave', 'none'];
  protected readonly animation = signal<BsSkeletonAnimation>('wave');
}
