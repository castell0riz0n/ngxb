import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs',
    text: 'For [bsMenu], which also adds the class menu. A bsMenu inside another one is a submenu.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['open', 'boolean', 'false', 'Two-way. Shows and hides the menu.'],
      [
        'placement',
        'BsPlacement',
        "'bottom-start'",
        "A side: 'bottom', 'top', 'start' or 'end', alone or with -start or -end. Moves to the opposite side when there is no room. Submenus use 'end-start'.",
      ],
      [
        'autoClose',
        "boolean | 'inside' | 'outside'",
        'true',
        'Which presses close it: all, none, only inside or only outside. Escape always does. Not for submenus.',
      ],
      [
        'sheetOnMobile',
        "boolean | 'auto'",
        "'auto'",
        'Not for submenus, which take the place of their parent. Below the width of mobileSheet.breakpoint it opens as a sheet at the bottom. With auto, only if mobileSheet.enabled is set.',
      ],
      ['anchor', 'HTMLElement', 'its button', 'What the menu stands beside.'],
      ['id', 'string', 'made up', 'The buttons point at it. Give one of your own if you like.'],
    ],
  },
  {
    title: 'Outputs',
    columns: ['Name', 'When'],
    codeColumns: 1,
    rows: [
      ['shown', 'Fully visible.'],
      ['hidden', 'Fully gone.'],
    ],
  },
  {
    title: 'The button',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        '[bsMenuToggle]="menu"',
        'Opens and closes the menu with #menu="bsMenu". Sets aria-expanded and aria-controls. Put the menu right after it, so that Tab leads into it.',
      ],
    ],
  },
  {
    title: 'Items to check',
    text: 'For buttons in a menu. Put a .menu-item-check in them for the mark.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['bsMenuCheck', 'boolean', 'Whether the item is on. Use it with [( )].'],
      [
        'bsMenuRadioGroup',
        'T',
        'On an element around several items: the value of the chosen one. Use it with [( )], and give the element an aria-label.',
      ],
      ['bsMenuRadio', 'T', 'The value of an item in such a group.'],
    ],
  },
  {
    title: 'Keys',
    columns: ['Key', 'Does'],
    codeColumns: 1,
    rows: [
      ['ArrowDown, ArrowUp', 'On the button: opens the menu. Inside: next or previous item.'],
      ['Home, End', 'First and last item.'],
      ['ArrowRight, Enter', 'Opens a submenu. ArrowLeft in a right-to-left page.'],
      ['ArrowLeft', 'Leaves a submenu. ArrowRight in a right-to-left page.'],
      ['Escape', 'Closes the submenu, or the menu, and returns to its button.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ menu: { … } }).',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['placement, autoClose', 'as above', 'as above', 'As the inputs above.'],
      [
        'submenuTrigger',
        "'hover' | 'click'",
        "'hover'",
        'Whether the mouse opens submenus by moving over them. A click always works.',
      ],
      [
        'backLabel',
        'string',
        "'Back'",
        'The way back from a submenu on windows under 576px, where it takes the place of its parent.',
      ],
    ],
  },
  {
    title: 'Sheets on small windows',
    text: 'provideBsConfig({ mobileSheet: { … } }), for menus, comboboxes, selects and datepickers.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['enabled', 'boolean', 'false', 'What sheetOnMobile means where it is auto.'],
      [
        'breakpoint',
        "'sm' | 'md' | 'lg' | 'xl' | '2xl'",
        "'md'",
        'A window narrower than this is small.',
      ],
    ],
  },
  {
    title: 'CSS classes',
    text: 'From Bootstrap.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['menu-item', 'An item: a <button> or an <a>. Also with active, selected or disabled.'],
      ['menu-header, menu-text, menu-divider', 'What is not an item.'],
      ['menu-item-icon, menu-item-content, menu-item-description', 'Parts of an item.'],
      ['menu-item-check', 'A mark that only shows in an item with selected.'],
      ['submenu', 'Around a submenu and its button.'],
      ['menu-scrollable, menu-translucent', 'For the menu itself.'],
    ],
  },
  {
    title: 'CSS variables',
    text: 'From Bootstrap. Set them on the menu.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-menu-min-width, --bs-menu-max-height', 'Size.'],
      ['--bs-menu-padding-x, --bs-menu-padding-y, --bs-menu-gap', 'Space inside it.'],
      ['--bs-menu-bg, --bs-menu-color, --bs-menu-font-size', 'Background and text.'],
      ['--bs-menu-item-hover-bg, -focus-bg, -active-bg', 'Background of an item.'],
      ['--bs-menu-transition-duration', 'Opening and closing.'],
    ],
  },
];
