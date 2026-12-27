/** The text of a field, and what is selected in it. */
export interface TextState {
  text: string;
  start: number;
  end: number;
}

export interface FormatOptions {
  /** Of a heading. 0 makes it a paragraph. */
  level?: number;
  rows?: number;
  columns?: number;
}

/** The sign before and after a text, and how many of it. */
const SIGNS = {
  bold: ['*', 2],
  italic: ['*', 1],
  strike: ['~', 2],
  code: ['`', 1],
} as const;

/** Before the text of a line: spaces and quotes, then the sign of a list. */
const LINE = /^((?:[ \t]|>)*)((?:[-*+]|(\d{1,9})([.)]))[ \t]+(\[[ xX]\][ \t]+)?|#{1,6}[ \t]+)?/;
const LETTER = /[\p{L}\p{M}\p{N}_\u200c\u200d]/u;

export type Format =
  | keyof typeof SIGNS
  | 'heading'
  | 'bulletList'
  | 'orderedList'
  | 'taskList'
  | 'quote'
  | 'codeBlock'
  | 'link'
  | 'image'
  | 'table'
  | 'rule';

interface Change {
  from: number;
  to: number;
  text: string;
  /** A caret that stands at `from` is behind the text afterwards. */
  isBefore?: boolean;
}

/** Makes changes, given in their order, and moves the selection with them. */
export function change({ text, start, end }: TextState, changes: Change[]): TextState {
  const move = (position: number) => {
    let moved = position;
    for (const { from, to, text: added, isBefore } of changes) {
      if (from > position || (from === position && !isBefore)) break;
      moved += added.length - (Math.min(to, position) - from);
    }
    return moved;
  };
  let result = '';
  let last = 0;
  for (const { from, to, text: added } of changes) {
    result += text.slice(last, from) + added;
    last = to;
  }
  return { text: result + text.slice(last), start: move(start), end: move(end) };
}

/** What a button does. A second time, it takes that away again. */
export function format(state: TextState, tool: Format, options: FormatOptions = {}): TextState {
  switch (tool) {
    case 'bold':
    case 'italic':
    case 'strike':
    case 'code':
      return wrap(state, SIGNS[tool][0], SIGNS[tool][1]);
    case 'heading':
      return prefix(state, () => (options.level ? `${'#'.repeat(options.level)} ` : ''));
    case 'bulletList':
      return prefix(state, () => '- ');
    case 'orderedList':
      return prefix(state, (index) => `${index + 1}. `);
    case 'taskList':
      return prefix(state, () => '- [ ] ');
    case 'quote':
      return quote(state);
    case 'codeBlock':
      return codeBlock(state);
    case 'link':
      return link(state, '');
    case 'image':
      return link(state, '!');
    case 'table':
      return table(state, options.rows ?? 2, options.columns ?? 2);
    case 'rule':
      return block(state, state.end, state.end, '---', 3, true);
  }
}

/** Where the lines begin and end that the selection touches. */
function linesOf({ text, start, end }: TextState): { from: number; to: number }[] {
  const lines = [];
  let from = text.lastIndexOf('\n', start - 1) + 1;
  for (;;) {
    const next = text.indexOf('\n', from);
    const to = next < 0 ? text.length : next;
    lines.push({ from, to });
    if (next < 0 || next >= end) return lines;
    from = next + 1;
  }
}

/** How often the sign stands before `start`, and after `end`. */
function signsAround(text: string, start: number, end: number, sign: string): number {
  let count = 0;
  while (start - count > 0 && text[start - count - 1] === sign && text[end + count] === sign)
    count++;
  return count;
}

/** Around the text in each line, since these signs do not reach over a paragraph. */
function wrap(state: TextState, sign: string, size: number): TextState {
  const { text, start, end } = state;
  const ranges = [];
  for (const { from, to } of linesOf(state)) {
    const content = from + LINE.exec(text.slice(from, to))![0].length;
    let [first, last] = [Math.max(start, content), Math.min(end, to)];
    if (start === end) {
      if (start < content) [first, last] = [start, start];
      while (LETTER.test(text[first - 1] ?? '')) first--;
      while (LETTER.test(text[last] ?? '')) last++;
    } else {
      // With a space inside of them, they would be only signs.
      while (first < last && /\s/.test(text[first])) first++;
      while (last > first && /\s/.test(text[last - 1])) last--;
      // Signs that are selected, too, stand around the text.
      while (first < last - 1 && text[first] === sign) first++;
      while (last > first + 1 && text[last - 1] === sign) last--;
      if (first >= last) continue;
    }
    ranges.push({ first, last });
  }
  const has = ({ first, last }: { first: number; last: number }) => {
    const count = signsAround(text, first, last, sign);
    // `**` is bold, `*` is italic, and `***` is both.
    return sign === '*' ? (size === 2 ? count >= 2 : count % 2 === 1) : count >= size;
  };
  const isOn = ranges.length > 0 && ranges.every(has);
  const changes = ranges
    .filter((range) => isOn || !has(range))
    .flatMap(({ first, last }): Change[] => {
      const count = isOn ? signsAround(text, first, last, sign) : 0;
      const length = sign === '`' ? count : size;
      if (isOn) {
        return [
          { from: first - length, to: first, text: '' },
          { from: last, to: last + length, text: '' },
        ];
      }
      const inside = text.slice(first, last).match(/`+/g) ?? [];
      const signs = sign.repeat(
        sign === '`' ? Math.max(0, ...inside.map((run) => run.length)) + 1 : size,
      );
      return [
        { from: first, to: first, text: signs, isBefore: true },
        { from: last, to: last, text: signs },
      ];
    });
  if (start === end || !ranges.length) return change(state, changes);
  // Only the text is selected, so that a second press finds the signs around it.
  return change({ text, start: ranges[0].first, end: ranges.at(-1)!.last }, changes);
}

/** Gives lines the sign of a list or a heading in place of the one that they have. */
function prefix(state: TextState, signOf: (index: number) => string): TextState {
  const lines = linesOf(state).map(({ from, to }) => {
    const [all, indent, sign = '', number, , task] = LINE.exec(state.text.slice(from, to))!;
    const kind = number ? '1' : task ? '[' : sign.trim();
    return { at: from + indent.length, sign, kind, isEmpty: from + all.length === to && !sign };
  });
  const isSingle = lines.length === 1;
  const marked = lines.filter(({ isEmpty }) => isSingle || !isEmpty);
  const wanted = signOf(0).trim();
  const kind = /^\d/.test(wanted) ? '1' : wanted.includes('[') ? '[' : wanted;
  const isOn = marked.every((line) => line.kind === kind);
  return change(
    state,
    marked.map(({ at, sign }, index) => ({
      from: at,
      to: at + sign.length,
      text: isOn ? '' : signOf(index),
      isBefore: isSingle && state.start === state.end,
    })),
  );
}

function quote(state: TextState): TextState {
  const lines = linesOf(state);
  const { text } = state;
  const isOn = lines.every(({ from }) => text[from] === '>');
  return change(
    state,
    lines.map(({ from, to }) => {
      if (isOn) return { from, to: from + (text[from + 1] === ' ' ? 2 : 1), text: '' };
      const isSingle = lines.length === 1 && state.start === state.end;
      return { from, to: from, text: from === to && !isSingle ? '>' : '> ', isBefore: isSingle };
    }),
  );
}

/** Puts a block in place of a part of the text, with an empty line before and after it. */
function block(
  { text }: TextState,
  from: number,
  to: number,
  content: string,
  caret: number,
  isAfter = false,
  length = 0,
): TextState {
  const before = text.slice(0, from);
  const after = text.slice(to).replace(/^\n+/, '');
  const head = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const tail = after || isAfter ? '\n\n' : '\n';
  const start = before.length + head.length + (isAfter ? content.length + tail.length : caret);
  return { text: before + head + content + tail + after, start, end: start + length };
}

function codeBlock(state: TextState): TextState {
  const lines = linesOf(state);
  const [from, to] = [lines[0].from, lines.at(-1)!.to];
  const code = state.text.slice(from, to);
  const longest = Math.max(2, ...(code.match(/^`{3,}/gm) ?? []).map((run) => run.length));
  const fence = '`'.repeat(longest + 1);
  const caret = fence.length + 1 + state.start - from;
  return block(
    state,
    from,
    to,
    `${fence}\n${code}\n${fence}`,
    caret,
    false,
    state.end - state.start,
  );
}

function link({ text, start, end }: TextState, before: '' | '!'): TextState {
  const selected = text.slice(start, end);
  const isAddress = /^https?:\/\/\S+$/.test(selected);
  const [label, href] = isAddress ? ['', selected] : [selected, 'url'];
  const added = `${before}[${label}](${href})`;
  // What is still missing: the text, or else the address.
  const at = start + before.length + 1 + (label ? label.length + 2 : 0);
  return {
    text: text.slice(0, start) + added + text.slice(end),
    start: at,
    end: label ? at + href.length : at,
  };
}

function table(state: TextState, rows: number, columns: number): TextState {
  const row = (cell: string) => `|${` ${cell} |`.repeat(columns)}`;
  const content = [row(' '), row('---'), ...Array.from({ length: rows }, () => row(' '))].join(
    '\n',
  );
  const { to } = linesOf(state).at(-1)!;
  return block(state, to, to, content, 2);
}

/** What Enter does in a list or a quote. `null` leaves it to the browser. */
export function continueList(state: TextState): TextState | null {
  const { text, start, end } = state;
  const from = text.lastIndexOf('\n', start - 1) + 1;
  const next = text.indexOf('\n', start);
  const line = text.slice(from, next < 0 ? text.length : next);
  const [all, indent, sign = '', number, dot, task] = LINE.exec(line)!;
  if (sign.startsWith('#') || !(sign || indent.includes('>')) || start - from < all.length)
    return null;
  // Enter in an empty item ends the list.
  if (all.length === line.length && start === end)
    return { text: text.slice(0, from) + text.slice(from + all.length), start: from, end: from };
  const following = number
    ? `${Number(number) + 1}${dot} `
    : task
      ? sign.replace(/\[[xX]\]/, '[ ]')
      : sign;
  const added = `\n${indent}${following}`;
  const at = start + added.length;
  return { text: text.slice(0, start) + added + text.slice(end), start: at, end: at };
}

/** What Tab does in a list: four spaces nest an item under every kind of sign. */
export function indent(state: TextState, isOut: boolean): TextState | null {
  const lines = linesOf(state);
  const isList = lines.every(({ from, to }) => {
    const sign = LINE.exec(state.text.slice(from, to))![2];
    return from === to || (sign && !sign.startsWith('#'));
  });
  if (!isList || lines.every(({ from, to }) => from === to)) return null;
  return change(
    state,
    lines
      .filter(({ from, to }) => to > from)
      .map(({ from }) => ({
        from,
        to: from + (isOut ? /^(?:\t| {0,4})/.exec(state.text.slice(from))![0].length : 0),
        text: isOut ? '' : '    ',
        isBefore: lines.length === 1 && state.start === state.end,
      })),
  );
}

/** An address that is pasted over a selection becomes its link. */
export function linkTo({ text, start, end }: TextState, address: string): TextState | null {
  const selected = text.slice(start, end);
  if (!selected.trim() || selected.includes('\n') || !/^https?:\/\/[^\s()]+$/.test(address.trim()))
    return null;
  const added = `[${selected}](${address.trim()})`;
  return {
    text: text.slice(0, start) + added + text.slice(end),
    start: start + added.length,
    end: start + added.length,
  };
}
