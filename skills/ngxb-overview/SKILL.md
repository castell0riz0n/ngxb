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
- `grid`, `table`, `listbox`, `menubar`, `toolbar` and `tree` also need `@angular/aria` and `@angular/cdk`. `markdown` needs `marked`, and `rich-editor` needs ProseMirror.

## Set it up

`ng add @whiteink/ngxb` does all of this. It asks nothing when its options are given: `--direction rtl --calendar jalali --locale fa --theme signal --aria --defaults`. `--aria` also installs what the grids, listbox, menubar, toolbar and tree need, `--markdown` what `markdown` needs, and `--rich-editor` what `rich-editor` needs. `ng generate @whiteink/ngxb:form booking` makes a form to start from. By hand:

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

`mobileSheet` opens menus, selects and datepickers as a sheet at the bottom of a small window. `provideBsScopedConfig` in the `providers` of a component changes the settings for that part of the app. Texts for screen readers are under `labels` of each section and are English until you set them. For an app in Persian, `providePersian()` of `@whiteink/ngxb/persian` sets all of them.

## Bootstrap 6 is not Bootstrap 5

| Not | But |
| --- | --- |
| `btn btn-primary` | `btn-solid theme-primary` |
| `btn btn-outline-secondary` | `btn-outline theme-secondary` |
| `btn btn-link` | `btn-text theme-primary` |
| `form-check-input` | `check` on a check box |
| `modal`, `offcanvas`, `dropdown` | `dialog`, `drawer`, `menu` |
| `badge bg-success` | `badge theme-success` |

## Change how something looks

Take the first that is enough:

1. CSS variables, on the component or on any element around it. Bootstrap's begin with `--bs-`, those of the library with `--ngxb-`. `get_component_api` lists those of a component. Names that begin with `--_ngxb-` are internal.
2. Classes for the parts: `panelClass` for what opens, `itemClass` for each thing in it, and names such as `headerClass`, `dialogClass` or `toastClass`. They are inputs, or options of a service. They also stand in the section of the settings. What opens is outside your component, so its classes must come from Bootstrap or a global stylesheet.
3. A template, such as `ng-template[bsOption]` or `ng-template[bsCountdownContent]`.
4. `appearance` on `[bsAlert]`, `<bs-countdown>`, `[bsFab]` and `<bs-fab-menu>`: `elevated`, `minimal`, or `unstyled`, which keeps only what makes it work.

Two themes and one other look for the focus are CSS files of the package, to load after Bootstrap's: `themes/theme-signal.css` with `data-ngxb-theme="signal"` on `<html>`, `themes/theme-slate-indigo.css` with `slate-indigo`, and `themes/focus-fill.css` with `data-ngxb-focus="fill"`. When someone wants no outline on focus, use the last one. Never write `outline: none` by itself: people who use the keyboard must see where they are.

An input, a template or an option wins over the nearest `provideBsScopedConfig`, that one over `provideBsConfig`, and all of them over CSS.

```ts
import { provideBsConfig } from '@whiteink/ngxb';
import '@whiteink/ngxb/combobox';
import '@whiteink/ngxb/countdown';

export const looks = provideBsConfig({
  appearance: 'minimal',
  countdown: { layout: 'cards', appearance: 'elevated' },
  combobox: { panelClass: 'shadow-lg', itemClass: 'py-2' },
});
```

For components of your own, `bsSlot="appPanel.header"` takes the classes of `headerClass` in the section `appPanel`, and `injectBsAppearance` and `BS_APPEARANCE` give them an `appearance`.

## Right to left

- A component follows the nearest `dir`, on the page or on any element around it. `direction: 'rtl'` writes it to `<html>`; `BsDirectionality` changes it later.
- Arrows, slides, swipes and arrow keys turn around by themselves. Do not mirror anything yourself.
- Places have the names `start` and `end`, never `left` and `right`. In your own CSS use logical properties, such as `margin-inline-start`.
- The language of numbers and dates is a separate choice: the input or setting `locale`.

## Things that lie over the page

Dialogs, drawers and sheets are in the template or come from a service: `BsDialogService`, `BsDrawerService`, `BsBottomSheetService`. Toasts come from `BsToastService`. They need no container element.

The one main action of a page can float over it: `button[bsFab]` by itself, or in `<bs-fab-menu>` with several `button[bsFabAction]`, each with a `label`. The button needs an `aria-label`. On a phone with many actions, use `sheetOnMobile`.

```ts
import { inject } from '@angular/core';
import { BsToastService } from '@whiteink/ngxb/toast';

const toast = inject(BsToastService);
toast.show('Saved', { variant: 'success' });
```
