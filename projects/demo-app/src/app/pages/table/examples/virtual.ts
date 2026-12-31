import { Component, signal } from '@angular/core';
import { BsColumn, BsDataGrid } from '@whiteink/ngxb/table';

interface Container {
  id: string;
  ship: string;
  port: string;
  tons: number;
}

const SHIPS = ['Aurora', 'Borealis', 'Calypso', 'Dorado', 'Estrella', 'Fram', 'Galatea'];
const PORTS = ['Antwerp', 'Bandar Abbas', 'Hamburg', 'Jeddah', 'Rotterdam'];

@Component({
  selector: 'app-virtual-example',
  imports: [BsColumn, BsDataGrid],
  template: `
    <bs-data-grid
      aria-label="Containers"
      class="containers"
      virtualRows
      stickyHeader
      showSearch
      [paginate]="false"
      [data]="containers()"
      [rowId]="byId"
    >
      <ng-container bsColumn="id" header="Container" sortable width="9rem" />
      <ng-container bsColumn="ship" header="Ship" sortable filterable />
      <ng-container bsColumn="port" header="Port" sortable filterable />
      <ng-container bsColumn="tons" header="Tons" type="number" sortable aggregate="sum" />
    </bs-data-grid>
  `,
  styles: `
    .containers {
      max-block-size: 26rem;
    }
  `,
})
export class VirtualExample {
  protected readonly containers = signal<readonly Container[]>(
    Array.from({ length: 10_000 }, (_, index) => ({
      id: `NGX ${100_000 + index}`,
      ship: SHIPS[(index * 5) % 7],
      port: PORTS[(index * 3) % 5],
      tons: 4 + ((index * 13) % 27),
    })),
  );
  protected readonly byId = ({ id }: Container) => id;
}
