import { TextHistory } from './history';

const at = (text: string) => ({ text, start: text.length, end: text.length });

describe('TextHistory', () => {
  it('goes back and forward', () => {
    const history = new TextHistory(at(''));
    expect([history.canUndo(), history.canRedo()]).toEqual([false, false]);
    expect(history.undo()).toBeNull();
    history.push(at('a'));
    history.push(at('ab'));
    expect(history.undo()).toEqual(at('a'));
    expect(history.canRedo()).toBe(true);
    expect(history.redo()).toEqual(at('ab'));
    history.undo();
    history.push(at('ac'));
    expect(history.redo()).toBeNull();
    expect(history.undo()).toEqual(at('a'));
  });

  it('takes what is typed without a pause as one step', () => {
    const history = new TextHistory(at(''));
    history.push(at('a'), 1000);
    history.push(at('ab'), 1300);
    history.push(at('abc'), 1700);
    history.push(at('abc d'), 2500);
    expect(history.undo()).toEqual(at('abc'));
    expect(history.undo()).toEqual(at(''));
    // What is typed after that is a step of its own.
    history.push(at('x'), 2510);
    expect(history.undo()).toEqual(at(''));
  });

  it('remembers where the caret was before a change', () => {
    const history = new TextHistory(at('ab'));
    history.see({ text: 'ab', start: 0, end: 2 });
    history.push(at('x'));
    expect(history.undo()).toEqual({ text: 'ab', start: 0, end: 2 });
  });

  it('begins again with a text from elsewhere', () => {
    const history = new TextHistory(at('a'));
    history.push(at('ab'));
    expect(history.has('new')).toBe(false);
    history.see(at('new'));
    expect(history.canUndo()).toBe(false);
    history.push(at('new!'));
    expect(history.undo()).toEqual(at('new'));
  });

  it('forgets the oldest', () => {
    const history = new TextHistory(at('0'));
    for (let i = 1; i <= 300; i++) history.push(at(`${i}`));
    let steps = 0;
    while (history.undo()) steps++;
    expect(steps).toBe(199);
  });

  it('can change every step', () => {
    const history = new TextHistory(at('a'));
    history.push(at('a X'));
    history.push(at('a X b'));
    history.change(({ text }) => at(text.replace('X', 'Y')));
    expect(history.undo()).toEqual(at('a Y'));
    expect(history.redo()).toEqual(at('a Y b'));
  });
});
