---
name: ngxb-overview
description: The rules of @whiteink/ngxb, Angular components for Bootstrap 6 without Bootstrap's JavaScript. Read it first when an app uses @whiteink/ngxb, or when you set it up, theme it, or make it work from right to left.
---

# @whiteink/ngxb

Native Angular components for Bootstrap 6. They use Bootstrap's CSS and none of its JavaScript.

## Rules

- Never add Bootstrap's JavaScript, `ng-bootstrap`, jQuery, Popper or Floating UI, and no `data-bs-toggle` or other attribute that only Bootstrap's JavaScript reads. `data-bs-theme` is CSS and stays.
- Everything is standalone. Import each class from its own entry point, such as `@whiteink/ngxb/toast`, and put it into `imports`. There is no module and no entry point with everything.
- Inputs, outputs and two-way values are signals. Apps work without Zone.js.
- Look a name up before you use it: the skill `ngxb-components` has every selector and input. If the MCP server `ngxb` is there, `get_component_api` has the types and `get_usage_example` a tested component.
- It needs Angular 22.3 or later in the 22 line, and exactly `bootstrap@6.0.0-alpha.2`.
- `grid`, `table`, `listbox`, `menubar`, `toolbar` and `tree` also need `@angular/aria` and `@angular/cdk`.

## Set it up

Put `node_modules/bootstrap/dist/css/bootstrap.min.css` into the `styles` of `angular.json`. Settings are optional:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideBsConfig } from '@whiteink/ngxb';
// Each entry point adds the type of its own section.
import '@whiteink/ngxb/toast';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBsConfig({
      direction: 'rtl',
      mobileSheet: { enabled: true },
      toast: { placement: 'top-end' },
    }),
  ],
};
```

`mobileSheet` opens menus, selects and datepickers as a sheet at the bottom of a small window. `provideBsScopedConfig` in the `providers` of a component changes the settings for that part of the app. Texts for screen readers are under `labels` of each section and are English until you set them.

## Bootstrap 6 is not Bootstrap 5

| Not | But |
| --- | --- |
| `btn btn-primary` | `btn-solid theme-primary` |
| `btn btn-outline-secondary` | `btn-outline theme-secondary` |
| `btn btn-link` | `btn-text theme-primary` |
| `form-check-input` | `check` on a check box |
| `modal`, `offcanvas`, `dropdown` | `dialog`, `drawer`, `menu` |
| `badge bg-success` | `badge theme-success` |

Change how something looks with Bootstrap's CSS variables, such as `--bs-datepicker-bg`. `get_component_api` lists those of a component.

## Right to left

- A component follows the nearest `dir`, on the page or on any element around it. `direction: 'rtl'` writes it to `<html>`; `BsDirectionality` changes it later.
- Arrows, slides, swipes and arrow keys turn around by themselves. Do not mirror anything yourself.
- Places have the names `start` and `end`, never `left` and `right`. In your own CSS use logical properties, such as `margin-inline-start`.
- The language of numbers and dates is a separate choice: the input or setting `locale`.

## Things that lie over the page

Dialogs, drawers and sheets are in the template or come from a service: `BsDialogService`, `BsDrawerService`, `BsBottomSheetService`. Toasts come from `BsToastService`. They need no container element.

```ts
import { inject } from '@angular/core';
import { BsToastService } from '@whiteink/ngxb/toast';

const toast = inject(BsToastService);
toast.show('Saved', { variant: 'success' });
```
