import { Component, computed, signal } from '@angular/core';
import {
  BsFilterBuilder,
  BsFilterField,
  BsFilterGroup,
  bsFilterPredicate,
  BsFilterValue,
} from '@whiteink/ngxb/filter-builder';
import { BsRating } from '@whiteink/ngxb/rating';

@Component({
  selector: 'app-own-example',
  imports: [BsFilterBuilder, BsFilterValue, BsRating],
  template: `
    <bs-filter-builder
      aria-label="Filter the hotels"
      maxDepth="1"
      [fields]="fields"
      [(value)]="filter"
    >
      <ng-template bsFilterValue="stars" let-rule let-set="set" let-disabled="disabled">
        <bs-rating
          class="align-self-center"
          aria-label="Stars"
          [disabled]="disabled"
          [value]="$any(rule.value)"
          (valueChange)="set($event)"
        />
      </ng-template>
    </bs-filter-builder>
    <p class="mt-3 mb-0" role="status">{{ found() || 'No hotel' }}</p>
  `,
})
export class OwnExample {
  private readonly hotels = [
    { name: 'Harbour View', stars: 3 },
    { name: 'Old Mill', stars: 4 },
    { name: 'Grand', stars: 5 },
  ];
  protected readonly fields: BsFilterField[] = [
    { name: 'stars', label: 'Stars', type: 'number', operators: ['gte', 'lte', 'eq'] },
    { name: 'name', label: 'Name', type: 'text' },
  ];
  protected readonly filter = signal<BsFilterGroup>({
    logic: 'and',
    rules: [{ field: 'stars', op: 'gte', value: 4 }],
  });
  protected readonly found = computed(() =>
    this.hotels
      .filter(bsFilterPredicate(this.filter(), this.fields))
      .map(({ name }) => name)
      .join(', '),
  );
}
