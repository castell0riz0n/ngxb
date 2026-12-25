import { Component } from '@angular/core';
import { BsAvatar, BsAvatarGroup } from '@whiteink/ngxb/avatar';

@Component({
  selector: 'app-group-example',
  imports: [BsAvatar, BsAvatarGroup],
  template: `
    <bs-avatar-group max="3" size="lg" style="--bs-avatar-stack-spacing: -0.15">
      @for (name of names; track name) {
        <bs-avatar [name]="name" />
      }
    </bs-avatar-group>
  `,
})
export class GroupExample {
  protected readonly names = ['Mina Karimi', 'Jonas Weber', 'Lea Brandt', 'Omid Rad', 'Eva Kern'];
}
