import { NgTemplateOutlet } from '@angular/common';
import {
  ApplicationRef,
  Binding,
  Component,
  computed,
  createComponent,
  DOCUMENT,
  EnvironmentInjector,
  inject,
  Injector,
  input,
  inputBinding,
  InputSignalWithTransform,
  reflectComponentType,
  Service,
  Signal,
  signal,
  TemplateRef,
  Type,
} from '@angular/core';
import type { BsBeforeDismiss } from '@whiteink/ngxb';
import { BsActiveDialog, BsDialog, BsDialogConfig } from './dialog';

/** Why the library dismisses a dialog. Your own reasons may be anything. */
export type BsDismissReason = 'escape' | 'backdrop';

export type BsResult<R> = { closed: true; value: R } | { closed: false; reason: unknown };

/**
 * The signal inputs of a component, by the names of its properties. `any` only matches: Angular's
 * type takes nothing else for the type that is read.
 */
export type BsInputs<C> = {
  [
    K in keyof C as C[K] extends InputSignalWithTransform<any, infer _> ? K : never
  ]?: C[K] extends InputSignalWithTransform<any, infer W> ? W : never;
};

export interface BsDialogOptions<C = unknown> extends BsDialogConfig {
  inputs?: BsInputs<C>;
  /** `false` leaves the rest of the page usable. Default true. */
  modal?: boolean;
  /** Classes to add to the `<dialog>`. */
  dialogClass?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  /** Where the contents get their services from. Default: the root of the app. */
  injector?: Injector;
  beforeDismiss?: BsBeforeDismiss;
}

/** A dialog that the service opened. */
export class BsDialogRef<C = unknown, R = unknown> extends BsActiveDialog<R> {
  constructor(
    private readonly dialog: BsDialog<R>,
    readonly element: HTMLDialogElement,
    /** Null for a template. */
    readonly componentInstance: C | null,
    /** Settles once the dialog is gone. Never fails. */
    readonly result: Promise<BsResult<R>>,
  ) {
    super();
  }

  get isOpen(): Signal<boolean> {
    return this.dialog.open;
  }

  close(value: R): void {
    this.dialog.close(value);
  }

  dismiss(reason?: unknown): void {
    this.dialog.dismiss(reason);
  }
}

type DialogTemplate<R> = TemplateRef<{ $implicit: BsActiveDialog<R> }>;

@Component({
  selector: 'ng-component',
  imports: [NgTemplateOutlet],
  template: `
    <ng-container
      [ngTemplateOutlet]="template()"
      [ngTemplateOutletContext]="context"
      [ngTemplateOutletInjector]="injector"
    />
  `,
})
class TemplateHost {
  readonly template = input.required<TemplateRef<unknown>>();
  protected readonly context = { $implicit: inject(BsActiveDialog) };
  /** Only the dialog: everything else comes from where the template was written. */
  protected readonly injector = Injector.create({
    providers: [{ provide: BsActiveDialog, useValue: this.context.$implicit }],
  });
}

/** Opens dialogs from code. */
@Service()
export class BsDialogService {
  private readonly app = inject(ApplicationRef);
  private readonly document = inject(DOCUMENT);
  private readonly refs = signal<readonly BsDialogRef[]>([]);

  /** In the order they were opened. */
  readonly openDialogs = computed(() => this.refs().filter((ref) => ref.isOpen()));

  /** Shows a component, or a template, in a new dialog. The `<dialog>` is the component's host. */
  open<C, R = unknown>(component: Type<C>, options?: BsDialogOptions<C>): BsDialogRef<C, R>;
  open<R = unknown>(template: DialogTemplate<R>, options?: BsDialogOptions): BsDialogRef<null, R>;
  open<C, R>(
    content: Type<C> | DialogTemplate<R>,
    options: BsDialogOptions<C> = {},
  ): BsDialogRef<C | null, R> {
    const isTemplate = content instanceof TemplateRef;
    const element = this.document.createElement('dialog');
    setAttributes(element, {
      'aria-label': options.ariaLabel,
      'aria-labelledby': options.ariaLabelledBy,
      'aria-describedby': options.ariaDescribedBy,
    });
    this.document.body.append(element);

    const component = createComponent<unknown>(isTemplate ? TemplateHost : content, {
      hostElement: element,
      elementInjector: options.injector,
      environmentInjector: options.injector?.get(EnvironmentInjector) ?? this.app.injector,
      bindings: isTemplate
        ? [inputBinding('template', () => content)]
        : bindInputs(content, options.inputs ?? {}),
      directives: [{ type: BsDialog, bindings: bindOptions(options) }],
    });
    // Angular replaces the classes of an element that it takes over.
    element.classList.add(...(options.dialogClass?.split(/\s+/).filter(Boolean) ?? []));
    const dialog = component.injector.get(BsDialog) as BsDialog<R>;

    let answer: BsResult<R> = { closed: false, reason: undefined };
    dialog.closed.subscribe((value) => (answer = { closed: true, value }));
    dialog.dismissed.subscribe((reason) => (answer = { closed: false, reason }));
    dialog.hidden.subscribe(() => component.destroy());
    const result = new Promise<BsResult<R>>((resolve) =>
      component.onDestroy(() => {
        element.remove();
        this.refs.update((refs) => refs.filter((other) => other !== ref));
        resolve(answer);
      }),
    );

    const instance = isTemplate ? null : (component.instance as C);
    const ref = new BsDialogRef<C | null, R>(dialog, element, instance, result);
    this.app.attachView(component.hostView);
    component.changeDetectorRef.detectChanges();
    this.refs.update((refs) => [...refs, ref as BsDialogRef]);
    return ref;
  }

  /** Dismisses all of them, the last one first. Each may refuse. */
  dismissAll(reason?: unknown): void {
    for (const ref of [...this.openDialogs()].reverse()) ref.dismiss(reason);
  }
}

function setAttributes(element: Element, values: Record<string, string | undefined>): void {
  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined) element.setAttribute(name, value);
  }
}

function bindOptions(options: Omit<BsDialogOptions, 'inputs'>): Binding[] {
  const { size, fullscreen, scrollable, backdrop, keyboard, modal, animation, beforeDismiss } =
    options;
  const inputs = {
    open: true,
    ...{ size, fullscreen, scrollable, backdrop, keyboard, modal, animation, beforeDismiss },
  };
  return Object.entries(inputs).map(([name, value]) => inputBinding(name, () => value));
}

/** An input may have another name in templates than in the class, and Angular wants the former. */
function bindInputs(component: Type<unknown>, inputs: object): Binding[] {
  const declared = reflectComponentType(component)?.inputs ?? [];
  return Object.entries(inputs).map(([name, value]) => {
    const { templateName } = declared.find(({ propName }) => propName === name) ?? {};
    return inputBinding(templateName ?? name, () => value);
  });
}
