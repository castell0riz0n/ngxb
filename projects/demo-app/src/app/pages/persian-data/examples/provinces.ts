import { Component, computed, signal } from '@angular/core';
import { BS_IRAN_PROVINCES, BsIranProvince } from '@whiteink/ngxb/persian-data';
import { BsSelect } from '@whiteink/ngxb/select';

@Component({
  selector: 'app-provinces-example',
  imports: [BsSelect],
  template: `
    <label class="form-label" for="province">Province</label>
    <bs-select
      inputId="province"
      placeholder="Choose a province"
      [options]="provinces"
      [optionLabel]="nameOf"
      [optionValue]="codeOf"
      [(value)]="code"
    />
    @if (chosen(); as one) {
      <p class="mt-3 mb-0" dir="auto">
        <bdi lang="fa">{{ one.nameFa }}</bdi>, {{ one.code }}. Landlines begin with
        <bdi dir="ltr">{{ one.areaCode }}</bdi>.
      </p>
    }
  `,
})
export class ProvincesExample {
  protected readonly provinces = BS_IRAN_PROVINCES;
  protected readonly nameOf = ({ name }: BsIranProvince) => name;
  protected readonly codeOf = ({ code }: BsIranProvince) => code;
  protected readonly code = signal<string | null>('IR-23');
  protected readonly chosen = computed(() =>
    BS_IRAN_PROVINCES.find(({ code }) => code === this.code()),
  );
}
