---
name: ngxb-components
description: Every entry point of @whiteink/ngxb with its selectors, inputs, outputs and services. Use it to find which component to import, from where, and what its inputs are called, before you write a template with bs-… or [bs…].
---

<!-- Written by `npm run generate:ai-manifest`. Do not edit it by hand. -->

# The components of @whiteink/ngxb

Import each part from its own entry point: `import { BsToastService } from '@whiteink/ngxb/toast';`. There is no module.

In the tables, `*` is required and `↔` can be bound with `[( )]`. Types, default values and examples are in `ngxb-manifest.json`, which the MCP server `ngxb` reads: `get_component_api` and `get_usage_example`.

## @whiteink/ngxb/accordion

Titles that open what is below them, on `<details>`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsAccordionItem` | `details[bsAccordionItem]` | `open↔` |  |

## @whiteink/ngxb/alert

A message in the page, which may be dismissed.

Settings: `provideBsConfig({ alert: … })`, a `BsAlertConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsAlert` | `[bsAlert]` | `appearance` | `closed` |
| `BsAlertDismiss` | `[bsAlertDismiss]` |  |  |

## @whiteink/ngxb/autocomplete

`<bs-autocomplete>`: a text field that proposes texts.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsAutocomplete` | `bs-autocomplete` | `options` `optionLabel` `optionValue` `optionDisabled` `value↔` `search` `multiple` `allowCustom` `maxItems` `filter` `loading` `searchIn` `groupBy` `clearable` `selectAll` `checkboxes` `maxChips` `disabled` `showInvalid` `size` `placeholder` `placement` `panelClass` `itemClass` `sheetOnMobile` `inputId` `aria-label` `aria-labelledby` `aria-describedby` | `searchChange` |
| `BsHighlight` | `[bsHighlight]` | `bsHighlight*` `query` |  |
| `BsComboboxLoading` | `ng-template[bsComboboxLoading]` |  |  |
| `BsOption` | `ng-template[bsOption]` | `bsOption` |  |
| `BsOptionGroup` | `ng-template[bsOptionGroup]` |  |  |

## @whiteink/ngxb/avatar

`<bs-avatar>` and `<bs-avatar-group>`: a picture or the first letters of a name, with a status.

Settings: `provideBsConfig({ avatar: … })`, a `BsAvatarConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsAvatar` | `bs-avatar` | `src` `name` `size` `status` |  |
| `BsAvatarGroup` | `bs-avatar-group` | `max` `size` |  |

## @whiteink/ngxb/bottom-sheet

`<bs-bottom-sheet>`, `dialog[bsBottomSheet]` and `BsBottomSheetService`: a panel at the bottom that follows the finger.

Settings: `provideBsConfig({ bottomSheet: … })`, a `BsBottomSheetConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsBottomSheetTag` | `bs-bottom-sheet` | `open↔` `snap` `handle` `backdrop` `keyboard` `animation` `beforeDismiss` `aria-label` `aria-labelledby` `aria-describedby` | `shown` `hidden` `closed` `dismissed` |
| `BsBottomSheet` | `dialog[bsBottomSheet]` | `snap` `handle` `open↔` `backdrop` `keyboard` `animation` `beforeDismiss` | `shown` `hidden` `closed` `dismissed` |
| `BsBottomSheetClose` | `[bsBottomSheetClose]` | `bsBottomSheetClose` |  |
| `BsBottomSheetDismiss` | `[bsBottomSheetDismiss]` | `bsBottomSheetDismiss` |  |

Also: `BsBottomSheetService`, `BsActiveBottomSheet`.

## @whiteink/ngxb/button

`[bsButton]`: busy, done or failed, with an action and a reason why not; `bsButtonToggle` stays pressed.

Settings: `provideBsConfig({ button: … })`, a `BsButtonConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsButton` | `button[bsButton], a[bsButton]` | `busy` `state↔` `action` `resetAfter` `disabled` `disabledReason` `focusableWhenDisabled` `busyText` `spinner` `signTemplate` `iconPosition` `preserveSize` | `actionSuccess` `actionError` |
| `BsButtonToggle` | `button[bsButtonToggle]` | `pressed↔` |  |

## @whiteink/ngxb/carousel

Slides in a row, with buttons and autoplay.

Settings: `provideBsConfig({ carousel: … })`, a `BsCarouselConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsCarousel` | `[bsCarousel]` | `active↔` `autoplay` `interval` `ends` `keyboard` `pauseOnHover` | `slid` |
| `BsCarouselItem` | `[bsCarouselItem]` | `interval` |  |
| `BsCarouselNext` | `button[bsCarouselNext]` |  |  |
| `BsCarouselPlayPause` | `button[bsCarouselPlayPause]` |  |  |
| `BsCarouselPrev` | `button[bsCarouselPrev]` |  |  |
| `BsCarouselTo` | `button[bsCarouselTo]` | `bsCarouselTo*` |  |

## @whiteink/ngxb/collapse

A part of the page that slides open and closed.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsCollapse` | `[bsCollapse]` | `open↔` `horizontal` `hash` `id` | `shown` `hidden` |
| `BsCollapseToggle` | `[bsCollapseToggle]` | `bsCollapseToggle*` |  |

## @whiteink/ngxb/combobox

A choice from a list, with search, chips and values of your own.

Settings: `provideBsConfig({ combobox: … })`, a `BsComboboxConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsCombobox` | `bs-combobox` | `options` `optionLabel` `optionValue` `optionDisabled` `value↔` `search` `multiple` `allowCustom` `maxItems` `filter` `loading` `searchIn` `groupBy` `clearable` `selectAll` `checkboxes` `maxChips` `disabled` `showInvalid` `size` `placeholder` `placement` `panelClass` `itemClass` `sheetOnMobile` `inputId` `aria-label` `aria-labelledby` `aria-describedby` | `searchChange` |
| `BsHighlight` | `[bsHighlight]` | `bsHighlight*` `query` |  |
| `BsComboboxEmpty` | `ng-template[bsComboboxEmpty]` |  |  |
| `BsComboboxLoading` | `ng-template[bsComboboxLoading]` |  |  |
| `BsComboboxTrigger` | `ng-template[bsComboboxTrigger]` | `bsComboboxTrigger` |  |
| `BsOption` | `ng-template[bsOption]` | `bsOption` |  |
| `BsOptionGroup` | `ng-template[bsOptionGroup]` |  |  |

## @whiteink/ngxb/command

`<bs-command>`: a palette of all that an app can do, opened with a shortcut and searched by typing.

Settings: `provideBsConfig({ command: … })`, a `BsCommandConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsCommandPalette` | `bs-command` | `commands*` `open↔` `query↔` `shortcut` `placeholder` `loading` `filtered` | `run` |
| `BsCommandItem` | `ng-template[bsCommandItem]` |  |  |

## @whiteink/ngxb/context-menu

`[bsContextMenu]` and `BsContextMenuService`: a menu at the mouse after a right click, or after a long press of a finger.

Settings: `provideBsConfig({ contextMenu: … })`, a `BsContextMenuConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsContextMenu` | `[bsContextMenu]` | `bsContextMenu*` `bsContextMenuData` `bsContextMenuDataAt` `bsContextMenuLabel` `panelClass` `itemClass` `sheetOnMobile` | `contextMenuOpen` |

Also: `BsContextMenuService`.

## @whiteink/ngxb/copy-button

`[bsCopy]` and `bs-copy-button`: copy a text to the clipboard, and say that it is copied.

Settings: `provideBsConfig({ copyButton: … })`, a `BsCopyButtonConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsCopyButton` | `bs-copy-button` | `text*` `size` `aria-label` | `copySuccess` `copyError` |
| `BsCopy` | `[bsCopy]` | `bsCopy*` `copiedDuration` | `copySuccess` `copyError` |

## @whiteink/ngxb/countdown

`<bs-countdown>` and `BsCountdownService`: time that runs out, in any time zone, also after the page is loaded again.

Settings: `provideBsConfig({ countdown: … })`, a `BsCountdownConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsCountdown` | `bs-countdown` | `duration` `until` `timezone` `parse` `timer` `autoStart` `interval` `thresholds` `persistKey` `storage` `clearOnFinish` `serverTimeOffsetMs` `layout` `format` `locale` `numerals` `ringSize` `itemClass` `labelClass` `appearance` `announce` | `started` `paused` `resumed` `resetDone` `stopped` `tick` `thresholdReached` `finished` |
| `BsCountdownContent` | `ng-template[bsCountdownContent]` |  |  |

Also: `BsCountdownService`, `BsCountdownTimer`, `timerDefaults`.

## @whiteink/ngxb/dashboard

`<bs-dashboard>`: widgets that people move, resize, add and set up, in a layout that is kept in the browser or on a server.

Settings: `provideBsConfig({ dashboard: … })`, a `BsDashboardConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsDashboard` | `bs-dashboard` | `layout↔` `editable↔` `defaultLayout*` `dashboardId` `adapter` `columns` `rowHeight` `gap` `compact` `collision` `autoSave` `autoSaveDebounceMs` `rollbackOnError` `showToolbar` | `widgetResize` `layoutSaveRequested` `saveError` |
| `BsDashboardWidget` | `bs-dashboard-widget` | `widgetId*` `title` `icon` `maximizable` |  |
| `BsDashboardWidgetHeader` | `bs-dashboard-widget-header` |  |  |
| `BsDashboardDragHandle` | `button[bsDashboardDragHandle]` |  |  |
| `BsDashboardWidgetSettings` | `ng-template[bsDashboardWidgetSettings]` |  |  |

Also: `BsDashboardService`, `BsLocalStorageDashboardAdapter`, `BsHttpDashboardAdapter`, `injectWidgets`, `provideBsDashboardWidgets`.

## @whiteink/ngxb/datepicker

A datepicker for the Gregorian, Jalali, Hijri and Hebrew calendars, inline or on an input, for one date, a range or several, and ranges with one click.

Settings: `provideBsConfig({ datepicker: … })`, a `BsDatepickerConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsDatepicker` | `bs-datepicker` | `mode` `calendar` `locale` `minDate` `maxDate` `markDisabled` `dayNote` `firstDayOfWeek` `displayMonths` `outsideDays` `secondaryCalendar` `secondaryLocale` `dayTemplate` `footerTemplate` `presets` `disabled` `value↔` |  |
| `BsCalendarFooter` | `ng-template[bsCalendarFooter]` |  |  |
| `BsDayTemplate` | `ng-template[bsDay]` |  |  |
| `BsInputDatepicker` | `input[bsDatepicker]` | `toggleElement` `placement` `panelClass` `sheetOnMobile` `showOnFocus` `format` `readonly` `mode` `calendar` `locale` `minDate` `maxDate` `markDisabled` `dayNote` `firstDayOfWeek` `displayMonths` `outsideDays` `secondaryCalendar` `secondaryLocale` `dayTemplate` `footerTemplate` `presets` `disabled` `value↔` |  |

Also: `BsDatepickerBase`, `BsDateAdapter`, `BsDateIsoAdapter`, `BsDateNativeAdapter`, `BsDateParserFormatter`, `BsDatePatternParserFormatter`, `BsDateTimestampAdapter`, `BsDatepickerI18n`, `BsDatepickerI18nIntl`, `BsCalendar`, `BsCalendarGregorian`, `BsCalendarHebrew`, `BsCalendarHijri`, `BsCalendarJalali`, `BsDateCalendarStringAdapter`, `BsDateStructAdapter`.

## @whiteink/ngxb/datetime

`BsDateTimeService`: dates and times between time zones and calendars, written, added to and compared, with weeks, weekdays, quarters and leap years, with nothing but `Intl`.

Settings: `provideBsConfig({ datetime: … })`, a `BsDateTimeConfig`.

Also: `BsDateTimeService`.

## @whiteink/ngxb/dialog

Dialogs in a template, or opened from code with a typed result.

Settings: `provideBsConfig({ dialog: … })`, a `BsDialogConfig & BsConfirmClasses & {
      labels?: Partial<BsDialogLabels>;
    }`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsDialog` | `dialog[bsDialog]` | `size` `fullscreen` `scrollable` `sheetOnMobile` `modal` `open↔` `backdrop` `keyboard` `animation` `beforeDismiss` | `shown` `hidden` `closed` `dismissed` |
| `BsDialogClose` | `[bsDialogClose]` | `bsDialogClose` |  |
| `BsDialogDismiss` | `[bsDialogDismiss]` | `bsDialogDismiss` |  |

Also: `BsDialogService`, `BsActiveDialog`.

## @whiteink/ngxb/directives

Click outside, autofocus, double clicks, long press, trim, digits only, in view, size, scroll shadows, lazy pictures.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsAutoFocus` | `[bsAutoFocus]` | `bsAutoFocus` `focusDelay` `focusSelect` |  |
| `BsClickOutside` | `[bsClickOutside]` | `ignoreElements` | `bsClickOutside` |
| `BsDebounceClick` | `[bsDebounceClick]` | `debounceTime` | `bsDebounceClick` |
| `BsIntersection` | `[bsIntersection]` | `root` `rootMargin` `threshold` `once` | `bsIntersection` |
| `BsLazyImg` | `img[bsLazyImg]` | `bsLazyImg*` `placeholder` `fallback` `fadeTime` |  |
| `BsLongPress` | `[bsLongPress]` | `pressTime` `moveThreshold` | `bsLongPress` |
| `BsNumericOnly` | `input[bsNumericOnly]` | `allowDecimal` `allowNegative` |  |
| `BsResizeObserver` | `[bsResizeObserver]` | `throttleTime` `debounceTime` | `bsResizeObserver` |
| `BsScrollShadow` | `[bsScrollShadow]` |  |  |
| `BsTrim` | `input[bsTrim], textarea[bsTrim]` |  |  |

## @whiteink/ngxb/drawer

Panels from a side of the window, also for a navbar that collapses.

Settings: `provideBsConfig({ drawer: … })`, a `BsDrawerConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsDrawer` | `dialog[bsDrawer]` | `placement` `responsive` `scroll` `open↔` `backdrop` `keyboard` `animation` `beforeDismiss` | `shown` `hidden` `closed` `dismissed` |
| `BsDrawerClose` | `[bsDrawerClose]` | `bsDrawerClose` |  |
| `BsDrawerDismiss` | `[bsDrawerDismiss]` | `bsDrawerDismiss` |  |

Also: `BsDrawerService`, `BsActiveDrawer`.

## @whiteink/ngxb/empty-state

`bs-empty-state`: an icon, a heading, a text and buttons, where there is nothing to show.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsEmptyState` | `bs-empty-state` | `title*` `description` `headingLevel` `compact` |  |

## @whiteink/ngxb/fab

`[bsFab]` and `bs-fab-menu`: a round button that floats over the page, by itself or with a menu of actions.

Settings: `provideBsConfig({ fab: … })`, a `BsFabConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsFabAction` | `button[bsFabAction], a[bsFabAction]` | `label` `disabled` |  |
| `BsFabMenu` | `bs-fab-menu` | `open↔` `position` `scope` `direction` `trigger` `autoClose` `backdrop` `sheetOnMobile` `backdropClass` `panelClass` `panelStyle` `itemClass` `appearance` | `shown` `hidden` |
| `BsFab` | `button[bsFab], a[bsFab]` | `position` `scope` `appearance` `extended` |  |
| `BsFabIcon` | `[bsFabIcon]` | `bsFabIcon*` |  |

## @whiteink/ngxb/file-upload

`bs-file-upload`: takes files by a drop or from the picker and sends them, with limits, progress, retry and small pictures.

Settings: `provideBsConfig({ fileUpload: … })`, a `BsFileUploadConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsFileUpload` | `bs-file-upload` | `value↔` `multiple` `accept` `maxFileSize` `maxFiles` `directory` `uploadFn` `url` `method` `headers` `withCredentials` `fieldName` `autoUpload` `concurrency` `showPreview` `previewZoom` `summary` `disabled` `valueMapper` `showInvalid` `locale` `inputId` `aria-label` `aria-labelledby` `aria-describedby` | `fileAdded` `fileRemoved` `fileRejected` `uploadStart` `uploadProgress` `uploadSuccess` `uploadError` `uploadCancel` |
| `BsUploadDropzone` | `ng-template[bsUploadDropzone]` |  |  |
| `BsUploadIcon` | `ng-template[bsUploadIcon]` | `bsUploadIcon*` |  |
| `BsUploadItem` | `ng-template[bsUploadItem]` |  |  |

## @whiteink/ngxb/filter-builder

`<bs-filter-builder>`: people put a filter together from rules and groups of rules, and `bsFilterPredicate()` applies it to rows.

Settings: `provideBsConfig({ filterBuilder: … })`, a `BsFilterBuilderConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsFilterBuilder` | `bs-filter-builder` | `fields*` `value↔` `maxDepth` `disabled` `showInvalid` |  |
| `BsFilterValue` | `ng-template[bsFilterValue]` | `bsFilterValue*` |  |

Also: `bsFilterIsComplete`, `bsFilterPredicate`.

## @whiteink/ngxb/form

`<bs-form-field>`, `form[bsForm]` and `<bs-error-summary>`: label, help and messages, and a jump to what is wrong.

Settings: `provideBsConfig({ form: … })`, a `BsFormConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsErrorSummary` | `bs-error-summary` | `headingLevel` |  |
| `BsFormField` | `bs-form-field` | `label*` `help` `messages` `group` |  |
| `BsForm` | `form[bsForm]` | `bsForm` |  |

## @whiteink/ngxb/grid

`table[bsGrid]`, `tr[bsGridRow]`, `[bsGridCell]`, `[bsGridCellWidget]`: a table for the arrow keys.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsGrid` | `table[bsGrid]` | `enableSelection` `multi` `selectionMode` `focusMode` `rowWrap` `colWrap` `disabled` `softDisabled` |  |
| `BsGridCell` | `td[bsGridCell], th[bsGridCell]` | `id` `role` `rowSpan` `colSpan` `rowIndex` `colIndex` `disabled` `selectable` `selected` | `selectedChange` |
| `BsGridCellWidget` | `[bsGridCellWidget]` | `id` `widgetType` `disabled` `focusTarget` | `activated` `deactivated` |
| `BsGridRow` | `tr[bsGridRow]` | `rowIndex` |  |

## @whiteink/ngxb/listbox

A list in the page to choose from.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsListbox` | `[bsListbox]` | `value↔` `disabled` `id` `multi` `orientation` `wrap` `softDisabled` `readonly` `typeaheadDelay` |  |
| `BsListboxOption` | `[bsListboxOption]` | `bsListboxOption` `id` `disabled` `label` |  |

## @whiteink/ngxb/markdown

`<bs-markdown>`: draws Markdown, also that of strangers, with each paragraph in its own direction. `<bs-markdown-editor>`: a field to write it.

Settings: `provideBsConfig({ markdown: … })`, a `BsMarkdownConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsMarkdown` | `bs-markdown` | `value` `dir` `html` `sanitizer` `copyCode` `languageBadge` `anchors` `zoomImages` `breaks` `idPrefix` `linkTarget` | `tocChange` |
| `BsMarkdownEditor` | `bs-markdown-editor` | `value↔` `mode↔` `dir↔` `toolbar` `syncScroll` `autoResize` `html` `accept` `fullscreen↔` `statusBar` `spellcheck` `minHeight` `maxHeight` `maxLength` `uploadFn` `uploadUrl` `maxFileSize` `disabled` `readonly` `showInvalid` `size` `placeholder` `inputId` `aria-label` `aria-labelledby` `aria-describedby` | `uploadStart` `uploadSuccess` `uploadError` `uploadCancel` `fileRejected` |
| `BsMarkdownTools` | `ng-template[bsMarkdownTools]` |  |  |

## @whiteink/ngxb/mask

`input[bsMask]`: a text in a pattern such as `(000) 000-0000`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsMask` | `input[bsMask]` | `bsMask*` `value↔` |  |

## @whiteink/ngxb/menu

Menus and submenus beside a button.

Settings: `provideBsConfig({ menu: … })`, a `BsMenuConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsMenu` | `[bsMenu]` | `open↔` `placement` `autoClose` `anchor` `sheetOnMobile` `id` | `shown` `hidden` |
| `BsMenuCheck` | `button[bsMenuCheck]` | `bsMenuCheck↔` |  |
| `BsMenuRadio` | `button[bsMenuRadio]` | `bsMenuRadio*` |  |
| `BsMenuRadioGroup` | `[bsMenuRadioGroup]` | `bsMenuRadioGroup*↔` |  |
| `BsMenuToggle` | `[bsMenuToggle]` | `bsMenuToggle*` |  |

## @whiteink/ngxb/menubar

The menus of a program, side by side.

Settings: `provideBsConfig({ menubar: … })`, a `BsMenubarConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsMenubar` | `[bsMenubar]` | `wrap` `disabled` `typeaheadDelay` |  |
| `BsMenubarItem` | `[bsMenubarItem]` | `bsMenubarItem` `checked` `id` `disabled` `role` |  |
| `BsMenubarMenu` | `[bsMenubarMenu]` | `placement` `id` `wrap` `typeaheadDelay` `expansionDelay` |  |

## @whiteink/ngxb/money-input

`<bs-money-input>` and `input[bsMoneyInput]`: an amount in one currency or in one that people choose.

Settings: `provideBsConfig({ moneyInput: … })`, a `BsMoneyInputConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsMoneyField` | `bs-money-input` | `currency↔` `currencies` `currencyDisplay` `currencyPlacement` `fixedDecimals` `allowNegative` `value↔` `min` `max` `step` `decimals` `allowDecimal` `locale` `numerals` `showSteppers` `clearable` `disabled` `readonly` `showInvalid` `size` `placeholder` `inputId` `aria-label` `aria-labelledby` `aria-describedby` |  |
| `BsMoneyInput` | `input[bsMoneyInput]` | `currency*` `value↔` `min` `max` `step` `decimals` `fixedDecimals` `allowNegative` `locale` `numerals` `disabled` `readonly` |  |
| `BsCurrencySymbol` | `bsCurrencySymbol` |  |  |

## @whiteink/ngxb/multiselect

`<bs-multiselect>`: several values from a list with check boxes.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsHighlight` | `[bsHighlight]` | `bsHighlight*` `query` |  |
| `BsMultiselect` | `bs-multiselect` | `options` `optionLabel` `optionValue` `optionDisabled` `value↔` `search` `multiple` `allowCustom` `maxItems` `filter` `loading` `searchIn` `groupBy` `clearable` `selectAll` `checkboxes` `maxChips` `disabled` `showInvalid` `size` `placeholder` `placement` `panelClass` `itemClass` `sheetOnMobile` `inputId` `aria-label` `aria-labelledby` `aria-describedby` | `searchChange` |
| `BsComboboxEmpty` | `ng-template[bsComboboxEmpty]` |  |  |
| `BsComboboxLoading` | `ng-template[bsComboboxLoading]` |  |  |
| `BsComboboxTrigger` | `ng-template[bsComboboxTrigger]` | `bsComboboxTrigger` |  |
| `BsOption` | `ng-template[bsOption]` | `bsOption` |  |
| `BsOptionGroup` | `ng-template[bsOptionGroup]` |  |  |

## @whiteink/ngxb/nav-overflow

A nav that moves what does not fit into a menu.

Settings: `provideBsConfig({ navOverflow: … })`, a `BsNavOverflowConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsNavOverflow` | `[bsNavOverflow]` | `moreText` `menuPlacement` `panelClass` `itemClass` |  |

## @whiteink/ngxb/number-input

`<bs-number-input>` and `input[bsNumberInput]`: a number with the groups, signs and digits of a language, and steps.

Settings: `provideBsConfig({ numberInput: … })`, a `BsNumberInputConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsNumberField` | `bs-number-input` | `fixedDecimals` `allowNegative` `value↔` `min` `max` `step` `decimals` `allowDecimal` `locale` `numerals` `showSteppers` `clearable` `disabled` `readonly` `showInvalid` `size` `placeholder` `inputId` `aria-label` `aria-labelledby` `aria-describedby` |  |
| `BsNumberInput` | `input[bsNumberInput]` | `value↔` `min` `max` `step` `decimals` `fixedDecimals` `allowNegative` `locale` `numerals` `disabled` `readonly` |  |
| `BsNumberStep` | `button[bsNumberStep]` | `bsNumberStep*` `for*` |  |

## @whiteink/ngxb/otp-input

A field for a code, with a box for each character.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsOtpInput` | `input[bsOtpInput]` | `value↔` `length` `groups` `mask` `characters` | `completed` |

## @whiteink/ngxb/pagination

`bs-pagination`: the pages of a long list, the number of items on each, and which are shown.

Settings: `provideBsConfig({ pagination: … })`, a `BsPaginationConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsPagination` | `bs-pagination` | `page↔` `total*` `pageSize↔` `pageSizeOptions` `maxPages` `goToPage` `summary` `disabled` `locale` `aria-label` |  |

## @whiteink/ngxb/password-input

`input[bsPasswordInput]`, a button to show the password, and `<bs-password-rules>`.

Settings: `provideBsConfig({ passwordInput: … })`, a `BsPasswordInputConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsPasswordRules` | `bs-password-rules` | `password*` `rules*` |  |
| `BsPasswordInput` | `input[bsPasswordInput]` | `visible↔` |  |
| `BsPasswordToggle` | `button[bsPasswordToggle]` | `bsPasswordToggle*` |  |

## @whiteink/ngxb/permissions

`*bsCan`, `bsCanGuard()` and a service: show parts and open routes only to those who may use them. The server still has to check.

Settings: `provideBsConfig({ permissions: … })`, a `BsPermissionsConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsCan` | `[bsCan]` | `bsCan*` `bsCanAll` `bsCanElse` |  |

Also: `BsPermissionService`, `bsCanGuard`.

## @whiteink/ngxb/persian-data

The provinces of Iran with their codes, and the holidays with a fixed day in the Jalali calendar.

Also: `bsIranSolarHolidayDates`, `BS_IRAN_PROVINCES`, `BS_IRAN_SOLAR_HOLIDAYS`.

## @whiteink/ngxb/persian

`providePersian()` with the texts of all components, Persian letters, digits and search, numbers in words, and checks of national IDs, bank cards, Sheba and telephone numbers of Iran.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsPersianText` | `input[bsPersianText], textarea[bsPersianText]` | `digits` |  |
| `BsBankNumberPipe` | `bsBankNumber` |  |  |
| `BsPersianWordsPipe` | `bsPersianWords` |  |  |

Also: `BsPersianValidators`, `bsFakeBankCard`, `bsFakeNationalId`, `bsFakeSheba`, `bsFixHalfSpaces`, `bsFixKeyboardLayout`, `bsIsBankCard`, `bsIsLegalId`, `bsIsNationalId`, `bsIsSheba`, `bsNormalizePersian`, `bsNumberToPersianWords`, `bsPersianConfig`, `bsPersianSearchKey`, `bsPersianSlug`, `bsPersianWordsToNumber`, `bsToIranMobile`, `bsBidiIsolate`, `bsFormatBankNumber`, `bsIsIranLandline`, `bsIsIranMobile`, `bsIsIranPostalCode`, `providePersian`.

## @whiteink/ngxb/pipes

Pipes for templates: dates, week numbers, time ago, durations, numbers, money, sizes, digits, shorter and marked texts, initials, masks, lists and plurals.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsCurrencyPipe` | `bsCurrency` |  |  |
| `BsDateTimePipe` | `bsDateTime` |  |  |
| `BsDigitsPipe` | `bsDigits` |  |  |
| `BsDurationPipe` | `bsDuration` |  |  |
| `BsFileSizePipe` | `bsFileSize` |  |  |
| `BsHighlightPipe` | `bsHighlight` |  |  |
| `BsInitialsPipe` | `bsInitials` |  |  |
| `BsJoinPipe` | `bsJoin` |  |  |
| `BsMaskPipe` | `bsMask` |  |  |
| `BsNumberFormatPipe` | `bsNumber` |  |  |
| `BsPluralPipe` | `bsPlural` |  |  |
| `BsSafeHtmlPipe` | `bsSafeHtml` |  |  |
| `BsTimeAgoPipe` | `bsTimeAgo` |  |  |
| `BsTruncatePipe` | `bsTruncate` |  |  |
| `BsWeekPipe` | `bsWeek` |  |  |

## @whiteink/ngxb/popover

More about an element, beside it, after a click.

Settings: `provideBsConfig({ popover: … })`, a `BsPopoverConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsPopover` | `[bsPopover]` | `bsPopover` `popoverTitle` `popoverClass` `headerClass` `bodyClass` `disablePopover` `autoClose` `sheetOnMobile` `placement` `triggers` `delay` `animation` | `shown` `hidden` |

## @whiteink/ngxb/progress

A bar, several in one bar, and a ring that tell how much is done.

Settings: `provideBsConfig({ progress: … })`, a `BsProgressConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsCircularProgress` | `bs-circular-progress` | `size` `strokeWidth` `status` `showValue` `value` `locale` |  |
| `BsProgress` | `bs-progress` | `max` `variant` `striped` `animated` `label` `formatter` `value` `locale` |  |
| `BsProgressStacked` | `bs-progress-stacked` |  |  |

## @whiteink/ngxb/range

Fills the track of a range, shows its value and marks, and a range with two thumbs.

Settings: `provideBsConfig({ range: … })`, a `BsRangeConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsDualRange` | `bs-dual-range` | `value↔` `min` `max` `step` `minGap` `bubble` `formatter` `list` `disabled` |  |
| `BsRange` | `input[type=range][bsRange]` | `bubble` `formatter` |  |

## @whiteink/ngxb/rating

`bs-rating`: stars, or icons of your own, to give or to show a number of points, also halves.

Settings: `provideBsConfig({ rating: … })`, a `BsRatingConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsRating` | `bs-rating` | `value↔` `max` `step` `readonly` `disabled` `clearable` `aria-label` `aria-labelledby` |  |
| `BsRatingIcon` | `ng-template[bsRatingIcon]` |  |  |

## @whiteink/ngxb/rich-editor

`<bs-rich-editor>`: an editor for HTML in which each paragraph, list and a few words can have their own direction.

Settings: `provideBsConfig({ richEditor: … })`, a `BsRichEditorConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsRichEditor` | `bs-rich-editor` | `value↔` `mode↔` `previewWidth↔` `toolbar` `defaultDir` `colors` `highlights` `bubbleMenu` `dirBadges` `accept` `fullscreen↔` `statusBar` `spellcheck` `minHeight` `maxHeight` `maxLength` `uploadFn` `uploadUrl` `maxFileSize` `disabled` `readonly` `showInvalid` `size` `placeholder` `inputId` `aria-label` `aria-labelledby` `aria-describedby` | `uploadStart` `uploadSuccess` `uploadError` `uploadCancel` `fileRejected` |
| `BsRichEditorMedia` | `ng-template[bsRichEditorMedia]` |  |  |
| `BsRichEditorTools` | `ng-template[bsRichEditorTools]` |  |  |

## @whiteink/ngxb/scheduler

`<bs-scheduler>`: events in a month, a week or a day, in the four calendars, to move, resize and drop.

Settings: `provideBsConfig({ scheduler: … })`, a `BsSchedulerConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsScheduler` | `bs-scheduler` | `events` `view↔` `date↔` `views` `resources` `calendar` `locale` `firstDayOfWeek` `secondaryCalendar` `secondaryLocale` `editable` `selectable` `slotMinutes` `snapMinutes` `startHour` `endHour` `scrollHour` `maxEvents` `fullscreen↔` `showFullscreen` `itemClass` `eventMenu` `slotMenu` | `eventClick` `eventDoubleClick` `slotClick` `slotDoubleClick` `rangeSelect` `eventDrop` `eventResize` `externalDrop` `rangeChange` |
| `BsSchedulerDayTemplate` | `ng-template[bsSchedulerDay]` |  |  |
| `BsSchedulerEventTemplate` | `ng-template[bsSchedulerEvent]` | `bsSchedulerEvent` |  |
| `BsSchedulerItem` | `[bsSchedulerItem]` | `bsSchedulerItem*` |  |
| `BsSchedulerSlotTemplate` | `ng-template[bsSchedulerSlot]` |  |  |
| `BsSchedulerToolbarTemplate` | `ng-template[bsSchedulerToolbar]` |  |  |

## @whiteink/ngxb/scrollspy

Marks the link to the section that is being read.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsScrollSpy` | `[bsScrollSpy]` | `topMargin` | `activeChange` |
| `BsScrollSpyLink` | `[bsScrollSpyLink]` | `bsScrollSpyLink*` |  |

## @whiteink/ngxb/search-input

`<bs-search-input>` and `input[bsSearchInput]`: a search that waits for a pause, with a shortcut.

Settings: `provideBsConfig({ searchInput: … })`, a `BsSearchInputConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsSearchField` | `bs-search-input` | `value↔` `debounce` `shortcut` `loading` `disabled` `readonly` `showInvalid` `size` `placeholder` `inputId` `aria-label` `aria-labelledby` `aria-describedby` | `searchChange` |
| `BsSearchInput` | `input[bsSearchInput]` | `debounce` `shortcut` | `searchChange` |

## @whiteink/ngxb/select

`<bs-select>`: one value from a list, with groups and a search in the menu.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsHighlight` | `[bsHighlight]` | `bsHighlight*` `query` |  |
| `BsSelect` | `bs-select` | `options` `optionLabel` `optionValue` `optionDisabled` `value↔` `search` `multiple` `allowCustom` `maxItems` `filter` `loading` `searchIn` `groupBy` `clearable` `selectAll` `checkboxes` `maxChips` `disabled` `showInvalid` `size` `placeholder` `placement` `panelClass` `itemClass` `sheetOnMobile` `inputId` `aria-label` `aria-labelledby` `aria-describedby` | `searchChange` |
| `BsComboboxEmpty` | `ng-template[bsComboboxEmpty]` |  |  |
| `BsComboboxLoading` | `ng-template[bsComboboxLoading]` |  |  |
| `BsComboboxTrigger` | `ng-template[bsComboboxTrigger]` | `bsComboboxTrigger` |  |
| `BsOption` | `ng-template[bsOption]` | `bsOption` |  |
| `BsOptionGroup` | `ng-template[bsOptionGroup]` |  |  |

## @whiteink/ngxb/services

Services for the browser and the app: storage, theme, clipboard, breakpoints, network, full screen, title and meta, shortcuts, scrolling, idle, visibility, downloads, print, numbers, logs, other tabs and events.

Settings: `provideBsConfig({ services: … })`, a `BsServicesConfig`.

Also: `BsBreakpointService`, `BsBroadcastService`, `BsClipboardService`, `BsDownloadService`, `BsEventBusService`, `BsFullscreenService`, `BsHotkeysService`, `BsIdleService`, `BsLoggerService`, `BsNetworkService`, `BsNumberFormatService`, `BsPageVisibilityService`, `BsPrintService`, `BsScrollService`, `BsStorageService`, `BsThemeService`, `BsTitleMetaService`, `BsStorageArea`, `bsConsoleSink`.

## @whiteink/ngxb/skeleton

`bs-skeleton` and rows for tables: gray shapes that stand where something is still loading.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsSkeleton` | `bs-skeleton` | `shape` `lines` `width` `height` `animation` |  |
| `BsSkeletonRow` | `tr[bsSkeletonRow]` | `columns` `animation` |  |

## @whiteink/ngxb/sortable

`[bsSortable]`, `[bsSortableItem]` and `button[bsSortableHandle]`: lists that people put in order and move items between, also with the keyboard.

Settings: `provideBsConfig({ sortable: … })`, a `BsSortableConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsSortable` | `[bsSortable]` | `bsSortable*↔` `orientation` `disabled` `itemLabel` `group` `listId` `listLabel` `canReceive` | `moved` `transferred` |
| `BsSortableHandle` | `button[bsSortableHandle]` |  |  |
| `BsSortableItem` | `[bsSortableItem]` | `bsSortableItem*` |  |

## @whiteink/ngxb/sparkline

`<bs-sparkline>`: how numbers went on, as a line or as bars, in the height of a text.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsSparkline` | `bs-sparkline` | `values*` `type` `min` `max` `aria-label` |  |

## @whiteink/ngxb/spinner

A service and `[bsSpinner]`: covers the page, or a part of it, while something is going on.

Settings: `provideBsConfig({ spinner: … })`, a `BsSpinnerConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsSpinner` | `[bsSpinner]` | `bsSpinner*` `spinnerOptions` |  |

Also: `BsSpinnerService`.

## @whiteink/ngxb/splitter

`<bs-splitter>`: two parts beside or above each other, with a bar that people pull to share the room.

Settings: `provideBsConfig({ splitter: … })`, a `BsSplitterConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsSplitter` | `bs-splitter` | `orientation` `size↔` `min` `max` `step` `aria-label` |  |

## @whiteink/ngxb/stepper

`[bsStepper]`, `[bsStep]` and `button[bsStepButton]`: the steps of something longer, in order if need be.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsStep` | `[bsStep]` | `valid` `disabled` |  |
| `BsStepButton` | `button[bsStepButton]` |  |  |
| `BsStepper` | `[bsStepper]` | `active↔` `linear` |  |

## @whiteink/ngxb/strength

Shows how strong a password is.

Settings: `provideBsConfig({ strength: … })`, a `BsStrengthConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsStrength` | `[bsStrength]` | `bsStrength*` `minLength` `scorer` |  |

## @whiteink/ngxb/tab

Several contents in one place, with a tab for each.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsTab` | `[bsTab]` | `bsTab` `id` |  |
| `BsTabContent` | `ng-template[bsTabContent]` |  |  |
| `BsTabList` | `[bsTabList]` | `active↔` `activation` |  |
| `BsTabPanel` | `[bsTabPanel]` | `bsTabPanel*` `tabList*` `id` `hash` |  |

## @whiteink/ngxb/table

`bs-data-grid` with `[bsColumn]`: sorts, filters and pages many rows, or draws only those in view; choices, details, totals, groups, editing, CSV.

Settings: `provideBsConfig({ grid: … })`, a `BsGridConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsDataGrid` | `bs-data-grid` | `data*` `rowId` `mode` `total` `loading` `error` `selectable` `enableSorting` `enableHeaderFilters` `multiSort` `paginate` `pageSizeOptions` `goToPage` `showSearch` `showColumns` `showDensity` `showExport` `stickyHeader` `resizable` `reorderable` `virtualRows` `totals` `filterDebounce` `locale` `appearance` `tableClass` `headerClass` `footerClass` `toolbarClass` `rowClass` `aria-label` `aria-labelledby` `page↔` `pageSize↔` `sort↔` `filters↔` `globalSearch↔` `groupBy↔` `selection↔` `expanded↔` `density↔` `view↔` | `queryChange` `cellEdit` `retry` |
| `BsCell` | `ng-template[bsCell]` | `bsCell` |  |
| `BsColumn` | `[bsColumn]` | `bsColumn*` `header` `type` `value` `sortable` `filterable` `filterOptions` `compare` `interactive` `editable` `exportValue` `sticky` `width↔` `align` `headerClass` `cellClass` `hidden↔` `aggregate` `resizable` `minWidth` |  |
| `BsEditCell` | `ng-template[bsEditCell]` | `bsEditCell` |  |
| `BsFilterCell` | `ng-template[bsFilterCell]` |  |  |
| `BsFooterCell` | `ng-template[bsFooterCell]` |  |  |
| `BsGridEmpty` | `ng-template[bsGridEmpty]` |  |  |
| `BsGridError` | `ng-template[bsGridError]` |  |  |
| `BsGridLoading` | `ng-template[bsGridLoading]` |  |  |
| `BsGridToolbar` | `ng-template[bsGridToolbar]` |  |  |
| `BsGroupHeader` | `ng-template[bsGroupHeader]` | `bsGroupHeader` |  |
| `BsHeaderCell` | `ng-template[bsHeaderCell]` |  |  |
| `BsRowDetail` | `ng-template[bsRowDetail]` | `bsRowDetail` |  |

## @whiteink/ngxb/tags-input

`<bs-tags-input>`: several short texts as chips.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsHighlight` | `[bsHighlight]` | `bsHighlight*` `query` |  |
| `BsTagsInput` | `bs-tags-input` | `options` `optionLabel` `optionValue` `optionDisabled` `value↔` `search` `multiple` `allowCustom` `maxItems` `filter` `loading` `searchIn` `groupBy` `clearable` `selectAll` `checkboxes` `maxChips` `disabled` `showInvalid` `size` `placeholder` `placement` `panelClass` `itemClass` `sheetOnMobile` `inputId` `aria-label` `aria-labelledby` `aria-describedby` | `searchChange` |
| `BsComboboxLoading` | `ng-template[bsComboboxLoading]` |  |  |
| `BsOption` | `ng-template[bsOption]` | `bsOption` |  |
| `BsOptionGroup` | `ng-template[bsOptionGroup]` |  |  |

## @whiteink/ngxb/time-input

`<bs-time-input>` and `input[bsTimeInput]`: a time of the day, typed as people do or chosen from a list.

Settings: `provideBsConfig({ timeInput: … })`, a `BsTimeInputConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsTimeField` | `bs-time-input` | `value↔` `minTime` `maxTime` `step` `locale` `hourCycle` `showList` `panelClass` `itemClass` `disabled` `readonly` `showInvalid` `size` `placeholder` `inputId` `aria-label` `aria-labelledby` `aria-describedby` |  |
| `BsTimeInput` | `input[bsTimeInput]` | `value↔` `minTime` `maxTime` `step` `locale` `hourCycle` `disabled` `readonly` |  |

## @whiteink/ngxb/timeline

`bs-timeline`: items in lanes along the time, across or down, to drag and to resize, in four calendars.

Settings: `provideBsConfig({ timeline: … })`, a `BsTimelineConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsTimeline` | `bs-timeline` | `items` `lanes` `orientation` `layout` `scale` `date↔` `visibleDays` `monthRange` `showNavigation` `calendar` `locale` `numerals` `weekendDays` `editable` `itemClass` `itemMenu` `slotMenu` | `itemClick` `itemDoubleClick` `slotClick` `itemDrop` `itemResize` |
| `BsTimelineItemTemplate` | `ng-template[bsTimelineItem]` |  |  |
| `BsTimelineLaneTemplate` | `ng-template[bsTimelineLane]` |  |  |

## @whiteink/ngxb/toast

Short messages that slide into a corner of the window, also over dialogs. With kinds, actions and swipes.

Settings: `provideBsConfig({ toast: … })`, a `BsToastConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsToast` | `[bsToast]` | `open↔` `autohide` `delay` `animation` `variant` `progress` `swipe` `politeness` | `shown` `hidden` |
| `BsToastDismiss` | `[bsToastDismiss]` |  |  |

Also: `BsToastService`, `BsToastRef`.

## @whiteink/ngxb/toolbar

A row of controls that is one stop of the Tab key.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsToolbar` | `[bsToolbar]` | `orientation` `wrap` `disabled` `softDisabled` |  |
| `BsToolbarGroup` | `[bsToolbarGroup]` | `disabled` |  |
| `BsToolbarWidget` | `[bsToolbarWidget]` | `id` `disabled` |  |

## @whiteink/ngxb/tooltip

A short text beside an element while the mouse or focus is on it.

Settings: `provideBsConfig({ tooltip: … })`, a `BsTooltipConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsTooltip` | `[bsTooltip]` | `bsTooltip` `tooltipClass` `disableTooltip` `placement` `triggers` `delay` `animation` | `shown` `hidden` |

## @whiteink/ngxb/tour

A tour of the page: one part after the other is lit, with a text beside it.

Settings: `provideBsConfig({ tour: … })`, a `BsTourConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsTourAnchor` | `[bsTourAnchor]` | `bsTourAnchor*` |  |

Also: `BsTourService`, `BsTourRef`.

## @whiteink/ngxb/tree

`<bs-tree>`: nodes inside nodes, with choosing, check boxes and loading on demand; `<bs-tree-select>`: the same as a field.

Settings: `provideBsConfig({ treeSelect: … })`, a `BsTreeSelectConfig`.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsTree` | `bs-tree` | `nodes` `nodeLabel` `nodeValue` `nodeDisabled` `nodeChildren` `loadChildren` `hasChildren` `checkboxes` `value↔` `expanded↔` `id` `multiple` `disabled` `softDisabled` `wrap` `typeaheadDelay` | `loadError` |
| `BsTreeSelect` | `bs-tree-select` | `nodes` `nodeLabel` `nodeValue` `nodeDisabled` `nodeChildren` `loadChildren` `hasChildren` `expanded↔` `value↔` `valueLabel` `multiple` `search` `clearable` `maxChips` `disabled` `showInvalid` `size` `placeholder` `placement` `panelClass` `sheetOnMobile` `inputId` `aria-label` `aria-labelledby` `aria-describedby` | `loadError` |
| `BsTreeNode` | `ng-template[bsTreeNode]` | `bsTreeNode` |  |

## @whiteink/ngxb

The settings of the app and what the entry points share.

| Class | Selector | Inputs | Outputs |
| --- | --- | --- | --- |
| `BsSlot` | `[bsSlot]` | `bsSlot*` `bsSlotClass` `bsSlotStyle` |  |

Also: `BsDirectionality`, `BsOverlayStackService`, `injectBsAppearance`, `provideBsConfig`, `provideBsScopedConfig`, `BS_APPEARANCE`.
