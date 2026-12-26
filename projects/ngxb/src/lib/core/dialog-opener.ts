import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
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
  PLATFORM_ID,
  reflectComponentType,
  runInInjectionContext,
  Signal,
  signal,
  TemplateRef,
  Type,
  untracked,
} from '@angular/core';
import { BsConfig, ɵinjectBsConfig } from '../config/config';
import type { BsBeforeDismiss, BsDialogBehavior, ɵDialogBase } from './dialog-base';

/** Why the library dismisses something. Your own reasons may be anything. */
export type BsDismissReason = 'escape' | 'backdrop' | 'swipe';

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

/** Options of both the dialog and the drawer service. */
export interface BsOpenOptions<C = unknown> extends BsDialogBehavior {
  inputs?: BsInputs<C>;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  /** Where the contents get their services from. Default: the root of the app. */
  injector?: Injector;
  beforeDismiss?: BsBeforeDismiss;
}

/** What the contents of a dialog or a drawer can do with it. */
export interface ɵActive<R> {
  close(value: R): void;
  dismiss(reason?: unknown): void;
}

export type ɵActiveTemplate<A> = TemplateRef<{ $implicit: A }>;

/** A dialog or drawer that a service opened. */
export class ɵDialogRef<C, R> implements ɵActive<R> {
  constructor(
    private readonly dialog: ɵDialogBase<R>,
    readonly element: HTMLDialogElement,
    /** Null for a template. */
    readonly componentInstance: C,
    /** Settles once it is gone. Never fails. */
    readonly result: Promise<BsResult<R>>,
  ) {}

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

@Component({
  selector: 'ng-component',
  imports: [NgTemplateOutlet],
  template: `
    <ng-container
      [ngTemplateOutlet]="template()"
      [ngTemplateOutletContext]="context()"
      [ngTemplateOutletInjector]="contents()"
    />
  `,
})
class TemplateHost {
  readonly template = input.required<TemplateRef<unknown>>();
  readonly token = input.required<ɵOpenerKind['token']>();
  private readonly injector = inject(Injector);
  protected readonly context = computed(() => ({ $implicit: this.injector.get(this.token()) }));
  /** Only the dialog: everything else comes from where the template was written. */
  protected readonly contents = computed(() =>
    Injector.create({
      providers: [{ provide: this.token(), useValue: this.context().$implicit }],
    }),
  );
}

export interface ɵOpenerKind {
  directive: Type<ɵDialogBase>;
  /** What the contents inject. */
  token: abstract new () => ɵActive<unknown>;
}

/** Opens dialogs or drawers from code: one more `<dialog>` in the body for each. */
export abstract class ɵDialogOpener {
  protected abstract readonly kind: ɵOpenerKind;
  private readonly app = inject(ApplicationRef);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly refs = signal<readonly ɵDialogRef<unknown, unknown>[]>([]);

  /** In the order they were opened. */
  protected readonly openRefs = computed(() => this.refs().filter((ref) => ref.isOpen()));

  /** Dismisses all of them, the last one first. Each may refuse. */
  dismissAll(reason?: unknown): void {
    for (const ref of [...untracked(this.openRefs)].reverse()) ref.dismiss(reason);
  }

  /** Those of the place that opens it, if it says where that is. */
  protected settings({ injector }: { injector?: Injector }): BsConfig {
    return runInInjectionContext(injector ?? this.app.injector, ɵinjectBsConfig);
  }

  protected show<C, R>(
    content: Type<C> | TemplateRef<unknown>,
    options: BsOpenOptions<C>,
    /** Inputs of the directive beyond the shared ones. */
    inputs: object,
    classes = '',
  ): ɵDialogRef<C | null, R> {
    const { directive, token } = this.kind;
    const isTemplate = content instanceof TemplateRef;
    const element = this.document.createElement('dialog');
    setAttributes(element, {
      'aria-label': options.ariaLabel,
      'aria-labelledby': options.ariaLabelledBy,
      'aria-describedby': options.ariaDescribedBy,
    });
    // What a server left there, the app in the browser would not know of.
    if (this.isBrowser) this.document.body.append(element);

    const { backdrop, keyboard, animation, beforeDismiss } = options;
    const component = createComponent<unknown>(isTemplate ? TemplateHost : content, {
      hostElement: element,
      elementInjector: options.injector,
      environmentInjector: options.injector?.get(EnvironmentInjector) ?? this.app.injector,
      bindings: isTemplate
        ? bind({ template: content, token })
        : bindInputs(content, options.inputs ?? {}),
      directives: [
        {
          type: directive,
          bindings: bind({
            ...{ open: true, backdrop, keyboard, animation, beforeDismiss },
            ...inputs,
          }),
        },
      ],
    });
    // Angular replaces the classes of an element that it takes over.
    element.classList.add(...classes.split(/\s+/).filter(Boolean));
    const dialog = component.injector.get(directive) as ɵDialogBase<R>;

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
    const ref = new ɵDialogRef<C | null, R>(dialog, element, instance, result);
    this.app.attachView(component.hostView);
    try {
      component.changeDetectorRef.detectChanges();
    } catch (error) {
      component.destroy();
      throw error;
    }
    this.refs.update((refs) => [...refs, ref as ɵDialogRef<unknown, unknown>]);
    return ref;
  }
}

function setAttributes(element: Element, values: Record<string, string | undefined>): void {
  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined) element.setAttribute(name, value);
  }
}

function bind(inputs: object): Binding[] {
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
