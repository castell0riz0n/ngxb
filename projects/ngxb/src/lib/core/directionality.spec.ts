import { TestBed } from '@angular/core/testing';
import { BsDirectionality } from './directionality';

describe('BsDirectionality', () => {
  const html = document.documentElement;
  afterEach(() => {
    html.removeAttribute('dir');
    document.body.removeAttribute('dir');
  });

  it.each([
    ['rtl', 'ltr', 'rtl'],
    [null, 'rtl', 'rtl'],
    [null, null, 'ltr'],
  ])('reads html dir, then body dir, then ltr (html %s, body %s)', (onHtml, onBody, expected) => {
    if (onHtml) html.dir = onHtml;
    if (onBody) document.body.dir = onBody;
    expect(TestBed.inject(BsDirectionality).dir()).toBe(expected);
  });

  it('updates the signal when html dir changes', async () => {
    const service = TestBed.inject(BsDirectionality);
    html.dir = 'rtl';
    await vi.waitFor(() => expect(service.dir()).toBe('rtl'));
  });

  it('setDir writes html dir and updates the signal', () => {
    const service = TestBed.inject(BsDirectionality);
    service.setDir('rtl');
    expect(html.dir).toBe('rtl');
    expect(service.dir()).toBe('rtl');
  });

  it('treats dir="auto" as ltr', () => {
    html.dir = 'auto';
    expect(TestBed.inject(BsDirectionality).dir()).toBe('ltr');
  });
});
