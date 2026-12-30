import { Component, inject } from '@angular/core';
import { BsNetworkService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-network-example',
  template: `
    @if (network.isOnline()) {
      <span class="badge theme-success">Online</span>
    } @else {
      <span class="badge badge-subtle fg-body theme-danger">Offline</span>
    }
    <p class="mt-3 mb-0">
      @if (network.effectiveType(); as type) {
        As fast as {{ type }}, {{ network.downlink() }} Mbit/s, and answers take
        {{ network.rtt() }} ms.
      } @else {
        This browser does not say how fast it is.
      }
    </p>
  `,
})
export class NetworkExample {
  protected readonly network = inject(BsNetworkService);
}
