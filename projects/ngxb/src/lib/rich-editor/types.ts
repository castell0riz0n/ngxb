/** `'auto'` goes by the first letter of the text. */
export type BsRichEditorDir = 'ltr' | 'rtl' | 'auto';

/** `'source'` is the HTML, to be changed by hand. */
export type BsRichEditorMode = 'wysiwyg' | 'preview' | 'source';

/**
 * A button of the editor. `dirLtr`, `dirRtl` and `dirAuto` are for whole paragraphs, lists and
 * quotes; `inlineLtr`, `inlineRtl` and `bdi` for a few words in a line. `mode` is a choice.
 */
export type BsRichEditorTool =
  | 'undo'
  | 'redo'
  | 'heading'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'sub'
  | 'sup'
  | 'code'
  | 'color'
  | 'highlight'
  | 'clear'
  | 'alignStart'
  | 'alignCenter'
  | 'alignEnd'
  | 'alignJustify'
  | 'bulletList'
  | 'orderedList'
  | 'taskList'
  | 'indent'
  | 'outdent'
  | 'quote'
  | 'codeBlock'
  | 'rule'
  | 'link'
  | 'image'
  | 'attachment'
  | 'table'
  | 'dirLtr'
  | 'dirRtl'
  | 'dirAuto'
  | 'inlineLtr'
  | 'inlineRtl'
  | 'bdi'
  | 'insertMark'
  | 'mode'
  | 'fullscreen';

/** What can be done with the table at the caret. `ltr` and `rtl` say on which side it begins. */
export type BsRichEditorTableAction =
  | 'rowBefore'
  | 'rowAfter'
  | 'columnBefore'
  | 'columnAfter'
  | 'merge'
  | 'split'
  | 'headerRow'
  | 'headerColumn'
  | 'ltr'
  | 'rtl'
  | 'lineBefore'
  | 'lineAfter'
  | 'deleteRow'
  | 'deleteColumn'
  | 'deleteTable';

export type BsRichEditorPreset = 'minimal' | 'standard' | 'full';

/** Groups of buttons, or one of three lists of them. */
export type BsRichEditorToolbar = BsRichEditorPreset | readonly (readonly BsRichEditorTool[])[];

/** A colour of a text, or one behind it. It is a class, so that it fits every theme. */
export interface BsRichEditorColor {
  label: string;
  /** Such as `fg-emphasis-danger`, or `bg-subtle-info`. */
  class: string;
}

/** For the `class` of code, such as `language-ts`. */
export interface BsRichEditorLanguage {
  label: string;
  value: string;
}

/** Something that the app has already, such as in a library of media. */
export interface BsRichEditorAsset {
  url: string;
  /** A file becomes a link with its name. */
  kind?: 'image' | 'file';
  name?: string;
  /** For those who cannot see the picture. */
  alt?: string;
  width?: number;
  height?: number;
}

/** The text as data: a node of a tree. */
export interface BsRichEditorNode {
  type: string;
  attrs?: Record<string, unknown>;
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: BsRichEditorNode[];
}

export interface BsRichEditorLabels {
  toolbar: string;
  /** Of the small menu over selected words. */
  selection: string;
  tools: Record<BsRichEditorTool, string>;
  /** 0 is a paragraph. */
  heading: (level: number) => string;
  modes: Record<BsRichEditorMode, string>;
  dirs: Record<BsRichEditorDir, string>;
  /** Short, for `dirBadges`. */
  dirBadges: Record<BsRichEditorDir, string>;
  /** Shows the preview as wide as a phone. */
  phone: string;
  /** Code without a language. */
  plainCode: string;
  noColor: string;
  plainHighlight: string;
  /** Signs that cannot be seen: the half-space of Persian, and two that set a direction. */
  marks: Record<'zwnj' | 'lrm' | 'rlm', string>;
  /** What can be done with a table. */
  table: Record<BsRichEditorTableAction, string>;
  rows: string;
  columns: string;
  insert: string;
  /** For screen readers, after a change of a table. */
  tableSize: (rows: string, columns: string) => string;
  address: string;
  newTab: string;
  apply: string;
  remove: string;
  /** Not every address may be a link. */
  wrongAddress: string;
  chooseFile: string;
  /** What is in a picture, for those who cannot see it. */
  alt: string;
  caption: string;
  pictureLink: string;
  width: string;
  removePicture: string;
  wrongPicture: string;
  /** Numbers are written out, in the language of the app. */
  words: (count: string) => string;
  characters: (count: string, max: string | null) => string;
  /** The keys of the text, for screen readers. */
  keys: string;
}

export interface BsRichEditorConfig {
  toolbar?: BsRichEditorToolbar;
  defaultDir?: BsRichEditorDir;
  colors?: readonly BsRichEditorColor[];
  highlights?: readonly BsRichEditorColor[];
  /** Of code. */
  languages?: readonly BsRichEditorLanguage[];
  labels?: Partial<BsRichEditorLabels>;
  /** Classes of an icon font, such as `'bi bi-type-bold'`. */
  icons?: Partial<Record<BsRichEditorTool, string>>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    richEditor?: BsRichEditorConfig;
  }
}
