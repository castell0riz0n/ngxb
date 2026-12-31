import {
  booleanAttribute,
  computed,
  Directive,
  effect,
  inject,
  Injector,
  input,
  runInInjectionContext,
  Service,
  signal,
  TemplateRef,
  untracked,
  ViewContainerRef,
} from '@angular/core';
import { ɵinjectBsConfig } from '@whiteink/ngxb';
import { from, map, Observable } from 'rxjs';

export interface BsPermissionsConfig {
  /**
   * Whether what people have covers what is asked for. Default is the same text. With one of your
   * own, `orders.*` can stand for all that begins with `orders.`.
   */
  check?: (granted: ReadonlySet<string>, wanted: string) => boolean;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    permissions?: BsPermissionsConfig;
  }
}

/**
 * Knows what people may do, once the app has said so. It only decides what the app shows: a server
 * has to check each request by itself, since everything in a browser can be changed.
 */
@Service()
export class BsPermissionService {
  private readonly check =
    ɵinjectBsConfig().permissions?.check ?? ((granted, wanted) => granted.has(wanted));
  private readonly granted = signal<ReadonlySet<string> | null>(null);
  private waiting: (() => void)[] = [];

  /** Whether the app has said what people may do. Until then, nothing is allowed. */
  readonly ready = computed(() => this.granted() !== null);

  /**
   * Call it after a login, with an empty list after a logout, and with `null` only while it is not
   * known: guards wait for as long as that. On a server, call it there too.
   */
  set(permissions: readonly string[] | ReadonlySet<string> | null): void {
    this.granted.set(permissions && new Set(permissions));
    if (!permissions) return;
    const { waiting } = this;
    this.waiting = [];
    for (const go of waiting) go();
  }

  /** Ends when the app has said what people may do, or at once if it has. */
  whenReady(): Promise<void> {
    if (untracked(this.ready)) return Promise.resolve();
    return new Promise((resolve) => this.waiting.push(resolve));
  }

  has(permission: string): boolean {
    const granted = this.granted();
    return !!granted && this.check(granted, permission);
  }

  /** Whether people have one of them or more. Of none, nobody has one. */
  hasAny(permissions: readonly string[]): boolean {
    return permissions.some((one) => this.has(one));
  }

  hasAll(permissions: readonly string[]): boolean {
    return this.ready() && permissions.every((one) => this.has(one));
  }
}

function allows(service: BsPermissionService, wanted: string | readonly string[], all: boolean) {
  if (typeof wanted === 'string') return service.has(wanted);
  return all ? service.hasAll(wanted) : service.hasAny(wanted);
}

/**
 * Draws something only for those who have a permission, such as `*bsCan="'orders.edit'"`. Of several,
 * one is enough, unless `all: true` stands behind them. Before it is known, nothing is drawn, not
 * even what stands behind `else`.
 */
@Directive({ selector: '[bsCan]' })
export class BsCan {
  readonly bsCan = input.required<string | readonly string[]>();
  readonly bsCanAll = input(false, { transform: booleanAttribute });
  readonly bsCanElse = input<TemplateRef<unknown> | null>();

  constructor() {
    const service = inject(BsPermissionService);
    const own = inject<TemplateRef<unknown>>(TemplateRef);
    const container = inject(ViewContainerRef);
    const shown = computed(() => {
      if (!service.ready()) return null;
      return allows(service, this.bsCan(), this.bsCanAll()) ? own : this.bsCanElse();
    });
    effect(() => {
      const template = shown();
      untracked(() => {
        container.clear();
        if (template) container.createEmbeddedView(template);
      });
    });
  }
}

export interface BsCanGuardOptions<R> {
  /** Whether all of them are needed. Default is one of them. */
  all?: boolean;
  /** Where to go instead, such as `() => inject(Router).parseUrl('/login')`. Default is nowhere. */
  otherwise?: () => R;
}

/**
 * For `canActivate`, `canActivateChild` and `canMatch` of a route. It waits until it is known, and
 * does nothing any more once people have gone somewhere else.
 */
export function bsCanGuard<R = false>(
  permission: string | readonly string[],
  { all = false, otherwise }: BsCanGuardOptions<R> = {},
): () => Observable<boolean | R> {
  return () => {
    const [service, injector] = [inject(BsPermissionService), inject(Injector)];
    return from(service.whenReady()).pipe(
      map(() => {
        if (allows(service, permission, all)) return true;
        return otherwise ? runInInjectionContext(injector, otherwise) : false;
      }),
    );
  };
}
