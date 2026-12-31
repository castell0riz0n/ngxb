# What to try on real devices

The automated tests run in Chromium, Firefox and WebKit on a computer. They cannot show what a real phone, real Safari or a screen reader does. Nothing on this page has been tried yet.

The first part was meant to come earlier: the sheets were to be tried on a real Android phone and an iPhone before they were merged. No phone was at hand, so they were merged without that. If you only do one part, do that one.

For each line, note the device, the browser and what happened instead.

## Before you start

Build the library, then start the demo so that other devices in your network can open it:

```bash
npm run build:lib
npm start -- demo-app --host 0.0.0.0 --port 4317
```

On the phone, open `http://<address of the computer>:4317/`. Anyone in the same network can open it too, so stop it when you are done. If the phone cannot reach it, the firewall of the computer may be asking for permission.

## 1. Sheets on an Android phone and an iPhone

Use Chrome on Android and Safari on the iPhone, held upright. In the demo, menus, lists and calendars are sheets on small windows.

### The keyboard on the screen

- [ ] **Combobox, "Search, and options that are objects".** Open it and type `sh`. The sheet stands right above the keyboard. The search field and the first results are in view.
- [ ] Close the keyboard while the sheet is open. The sheet goes down to the bottom of the screen, with no gap below it.
- [ ] Turn the phone sideways and back with the sheet open. All of it can still be reached.
- [ ] **Datepicker, "Basic input".** Touch the field. The calendar comes up and the keyboard does not.

### Going back

- [ ] **Combobox, "A choice from a list", on Android.** Open it and go Back, by button or gesture. The sheet closes and the page stays.
- [ ] Go Back once more. Now the page before opens.
- [ ] **Menu, "Submenus", on Android.** Open "File", then "Export". Go Back. Note whether that closes the submenu or the whole menu.
- [ ] **The same on the iPhone.** There is no Back button, and the swipe from the edge may leave the page. Note what it does.

### Dragging

- [ ] **Bottom sheet, "With an answer".** Pull the handle down slowly and let go near the top. The sheet springs back.
- [ ] Pull it far down, then try a short, fast swipe. Both close it.
- [ ] **Bottom sheet, "Three heights".** The handle moves it between the heights. The list inside scrolls without moving the sheet.
- [ ] Pull down on the handle while the page is scrolled to its top. The browser does not reload the page.
- [ ] Scroll with a finger beside the sheet, on the dark part. The page behind stays where it is.
- [ ] Touch the dark part. The sheet closes, and nothing behind it is pressed.
- [ ] On an iPhone without a home button, the last row and the buttons are clear of the line at the bottom.

### A finger in place of a mouse

- [ ] **Context menu, "Items".** Hold a finger on it. The menu opens, and the page neither scrolls nor selects a text.
- [ ] **Scheduler, "Everything together".** Swipe over the events: the page scrolls. Tap an event, then pull it to another hour: it moves.
- [ ] **Timeline, "Basic".** Pull a bar with a finger. The bar moves and the page does not.
- [ ] **Sortable list, "What comes first".** Pull a handle: the item moves and the page does not. Pull the rest of an item: the page scrolls.
- [ ] **Sortable list, "Between lists".** Hold a card and pull it into another column. A gap shows where it will stand, and the page scrolls only near its edges.
- [ ] **Dashboard, "Everything together: a tea shop".** Press "Customize", then pull a widget to another place and pull its corner. Undo takes both back.
- [ ] **Data grid, "Ten thousand rows without pages".** Swipe fast through ten thousand rows. No empty part stays, and the header keeps its place.
- [ ] **Tree, "As a field in a form".** It opens as a sheet. Search, choose two nodes, and close it by pulling it down.
- [ ] **Command palette, "Commands of an app".** Press the button. The keyboard comes up, and the first results are above it.
- [ ] **Floating button** on an iPhone without a home button: it is clear of the line at the bottom, also when the phone is held sideways.

### Writing in the editors

Once with a Persian or Arabic keyboard and once with an English one. Use the pages Markdown and Rich editor. A computer cannot imitate the keyboards of phones, so this is the least tested part of both editors.

- [ ] **Rich editor, "Two directions in one text".** Write a Persian sentence with half-spaces, then an English one. No letter is lost or doubled, and the caret stays where you write.
- [ ] Accept a word that the keyboard suggests, and let it correct one. The text has it once.
- [ ] Delete back over the end of a line, into a list and into a cell. Lines join, and the keyboard stays open.
- [ ] Write `- ` at the beginning of a line. It becomes a list, and in a Persian line its points are on the right.
- [ ] Hold a finger on a word. The menu of the phone and the small menu of the editor do not cover each other, and the handles can be pulled.
- [ ] Undo with the button, and on an iPhone also by shaking it. Both take back the last words.
- [ ] Copy a few lines from the Word and Google Docs apps, and paste them. Lists and bold words are still there.
- [ ] Touch a picture and pull one of its corners. It changes its size and the page does not scroll.
- [ ] On a computer with Windows and a Persian or Arabic keyboard: Control with the left or the right Shift changes the direction of the paragraph.
- [ ] In Firefox, copy a text with a picture from a page, and paste it. The tests can only imitate this there.
- [ ] **Markdown, "An editor".** The same sentences. Undo and Redo of the toolbar take back what the keyboard wrote.

## 2. Safari on a Mac

The tests use WebKit, which is Safari's engine but not Safari. Version 26 or later is needed.

- [ ] **Dialog.** Open one, go through it with Tab, close it with Escape. The focus is back on the button.
- [ ] **Menu, "Submenus".** Move the mouse slantwise from "Export" into its submenu. It stays open.
- [ ] **Range, "With two thumbs".** Both thumbs can be dragged and moved with the arrow keys.
- [ ] **Datepicker, "Basic input".** Type a date, press Tab, and see it in the calendar. Then switch the page to right to left and try the arrow keys.
- [ ] **Carousel.** Swipe with two fingers. The dots follow.
- [ ] **Rich editor.** In a table from right to left, the left arrow goes to the cell on the left.

## 3. Screen readers

Go through this once with NVDA and Firefox or Chrome on Windows, and once with VoiceOver and Safari. Use the keyboard only.

- [ ] **Combobox, "A choice from a list".** You hear the name "Room" and that it is closed. After opening it, the arrow keys read each option and which one is selected.
- [ ] **Combobox, "Search, and options that are objects".** The arrow keys read the options. Type `xyz`: you hear that there are no results.
- [ ] **Datepicker, "Inline".** The arrow keys read the whole date, not only the number. You hear which day is selected. In "Limits and disabled days" you also hear which ones cannot be chosen.
- [ ] Go to the next month. You hear its name once.
- [ ] **Menu, "Items to check".** You hear the menu open, whether each item is checked, and the change when you press Space.
- [ ] **Tree, "Basic".** You hear the level, and whether a node is open or closed. Opening one says so.
- [ ] **Tree, "Check boxes".** You hear whether a node is checked, and the change when you press Space.
- [ ] **Tree, "As a field in a form".** You hear the name of the field and what is chosen, and after opening it the node that is chosen.
- [ ] **Form, "With a summary".** Send it empty. You hear how many errors there are, and an entry of the summary leads to its field, whose error is read.
- [ ] **Filter builder.** Add a rule: you hear "Rule 1" and the field. Remove it: you hear that, and the focus stays in the builder.
- [ ] **Tour.** You hear the heading, the text and "1 of 3" in each step, and nothing of the page behind it.
- [ ] **Dashboard.** Move a widget with the arrow keys. You hear its new place.
- [ ] **Rich editor, "Two directions in one text".** You hear its name and that it takes several lines. Alt+F10 goes to the toolbar, and Escape back. In a table, a new row is said once.

## 4. Contrast themes on Windows

These were tested in Chromium with simulated colors only. In the settings of Windows, under accessibility, choose a contrast theme.

- [ ] **Listbox, Tab and Datepicker in Firefox.** What is chosen stands out, and the focus can be seen on it.
