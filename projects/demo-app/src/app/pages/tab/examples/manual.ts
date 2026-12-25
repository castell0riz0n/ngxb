import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BsTab, BsTabList, BsTabPanel } from '@whiteink/ngxb/tab';

@Component({
  selector: 'app-manual-example',
  imports: [BsTab, BsTabList, BsTabPanel, RouterLink],
  template: `
    <div
      class="nav nav-tabs"
      bsTabList
      #tabs="bsTabList"
      activation="manual"
      aria-label="Seat reservation"
    >
      <button class="nav-link" bsTab="seat">Seat</button>
      <button class="nav-link" bsTab="meal">Meal</button>
      <button class="nav-link" bsTab="rules">Rules</button>
    </div>
    <div class="tab-content pt-3">
      <div bsTabPanel="seat" [tabList]="tabs" tabindex="0">
        A window seat. See the
        <a routerLink="." fragment="reservation-rules">rules</a>
        first.
      </div>
      <div bsTabPanel="meal" [tabList]="tabs" tabindex="0">Soup and bread.</div>
      <div id="reservation-rules" bsTabPanel="rules" [tabList]="tabs" hash tabindex="0">
        Free to cancel until the day before.
      </div>
    </div>
  `,
})
export class ManualExample {}
