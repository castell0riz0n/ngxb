import { DOMSerializer, Node } from 'prosemirror-model';
import type { EditorView, NodeView } from 'prosemirror-view';

const LEAST = 32;

/** A picture as in the value, with two handles while it is selected. */
export class ImageView implements NodeView {
  readonly dom: HTMLElement;
  private image!: HTMLImageElement;

  constructor(
    private node: Node,
    private readonly view: EditorView,
    private readonly getPos: () => number | undefined,
  ) {
    this.dom = view.dom.ownerDocument.createElement('figure');
    this.draw();
  }

  update(node: Node): boolean {
    if (node.type !== this.node.type) return false;
    if (node.attrs !== this.node.attrs) {
      this.node = node;
      const isSelected = !!this.dom.querySelector('.ngxb-handle');
      this.draw();
      if (isSelected) this.selectNode();
    }
    return true;
  }

  selectNode(): void {
    this.dom.classList.add('ProseMirror-selectednode');
    if (!this.view.editable || this.dom.querySelector('.ngxb-handle')) return;
    this.image.parentElement!.append(this.handle('left'), this.handle('right'));
  }

  deselectNode(): void {
    this.dom.classList.remove('ProseMirror-selectednode');
    for (const handle of this.dom.querySelectorAll('.ngxb-handle')) handle.remove();
  }

  stopEvent({ target }: Event): boolean {
    return target instanceof Element && target.matches('.ngxb-handle');
  }

  ignoreMutation(): boolean {
    return true;
  }

  private draw(): void {
    const { document } = this.dom.ownerDocument.defaultView!;
    const { dom } = DOMSerializer.renderSpec(document, this.node.type.spec.toDOM!(this.node));
    const figure = dom as HTMLElement;
    this.image = figure.querySelector('img')!;
    const frame = document.createElement('span');
    frame.className = 'ngxb-frame';
    this.image.replaceWith(frame);
    frame.append(this.image);
    const { classList } = this.dom;
    const isSelected = classList.contains('ProseMirror-selectednode');
    this.dom.className = figure.className;
    classList.toggle('ProseMirror-selectednode', isSelected);
    if (figure.dir) this.dom.dir = figure.dir;
    else this.dom.removeAttribute('dir');
    this.dom.replaceChildren(...figure.childNodes);
  }

  /** For the mouse and for fingers. For the keyboard, there is a field for the width. */
  private handle(side: 'left' | 'right'): HTMLElement {
    const handle = this.dom.ownerDocument.createElement('span');
    handle.className = `ngxb-handle is-${side}`;
    handle.setAttribute('aria-hidden', 'true');
    handle.addEventListener('pointerdown', (event) => this.resize(handle, side, event));
    return handle;
  }

  private resize(handle: HTMLElement, side: 'left' | 'right', start: PointerEvent): void {
    if (start.button) return;
    // Neither a selection nor a drag of the picture.
    start.preventDefault();
    const { image, view } = this;
    const { width, height } = image.getBoundingClientRect();
    if (!width || !height) return;
    const most = Math.max(LEAST, this.dom.parentElement!.clientWidth);
    // One in the middle grows on both sides.
    const factor = this.node.attrs['align'] === 'center' ? 2 : 1;
    let now = width;
    const listening = new AbortController();
    const listen = (type: string, run: (event: PointerEvent) => void) =>
      handle.addEventListener(type, (event) => run(event as PointerEvent), {
        signal: listening.signal,
      });
    const stop = () => {
      listening.abort();
      image.style.inlineSize = '';
    };
    try {
      handle.setPointerCapture(start.pointerId);
    } catch {
      // The pointer has gone already.
    }
    listen('pointermove', ({ clientX }) => {
      const moved = (clientX - start.clientX) * (side === 'right' ? factor : -factor);
      now = Math.round(Math.min(most, Math.max(LEAST, width + moved)));
      image.style.inlineSize = `${now}px`;
    });
    listen('pointercancel', stop);
    listen('pointerup', () => {
      stop();
      const pos = this.getPos();
      if (pos === undefined || now === width) return;
      const { tr, selection } = view.state;
      tr.setNodeAttribute(pos, 'width', now);
      tr.setNodeAttribute(pos, 'height', Math.round((now * height) / width));
      view.dispatch(tr.setSelection(selection.map(tr.doc, tr.mapping)));
    });
  }
}
