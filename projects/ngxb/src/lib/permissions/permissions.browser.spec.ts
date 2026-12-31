import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { Page } from '../../../testing/dom';
import { BsCan, bsCanGuard, BsPermissionService } from './public-api';

@Component({
  imports: [BsCan],
  template: `
    <i *bsCan="'read'">read</i>
    <i *bsCan="wanted()">any</i>
    <i *bsCan="wanted(); all: true; else denied">all</i>
    <ng-template #denied><i>denied</i></ng-template>
  `,
})
class Host {
  readonly wanted = signal<string | string[]>(['read', 'write']);
}

const texts = () => [...document.querySelectorAll('i')].map((one) => one.textContent);

describe('BsPermissionService', () => {
  it('knows nothing until it is told', async () => {
    const service = TestBed.inject(BsPermissionService);
    let isDone = false;
    const waiting = service.whenReady().then(() => (isDone = true));
    expect(service.ready()).toBe(false);
    expect(service.has('read')).toBe(false);
    expect(service.hasAll([])).toBe(false);
    await null;
    expect(isDone).toBe(false);
    service.set(['read']);
    await waiting;
    await service.whenReady();
    expect(service.ready()).toBe(true);
    expect(service.has('read')).toBe(true);
    expect(service.has('write')).toBe(false);
    expect(service.hasAny(['read', 'write'])).toBe(true);
    expect(service.hasAll(['read', 'write'])).toBe(false);
    service.set(null);
    expect(service.ready()).toBe(false);
    expect(service.has('read')).toBe(false);
  });

  it('compares as the app wants', () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          permissions: {
            check: (granted, wanted) => granted.has(wanted) || granted.has(`${wanted[0]}*`),
          },
        }),
      ],
    });
    const service = TestBed.inject(BsPermissionService);
    service.set(['r*']);
    expect(service.hasAll(['read', 'run'])).toBe(true);
    expect(service.has('write')).toBe(false);
  });
});

describe('*bsCan', () => {
  it('draws only what is allowed', async () => {
    const page = await Page.open(Host);
    const service = TestBed.inject(BsPermissionService);
    expect(texts()).toEqual([]);
    service.set(['read']);
    await page.settle();
    expect(texts()).toEqual(['read', 'any', 'denied']);
    service.set(['read', 'write']);
    await page.settle();
    expect(texts()).toEqual(['read', 'any', 'all']);
    const [first] = document.querySelectorAll('i');
    service.set(['write', 'read', 'more']);
    await page.settle();
    expect(document.querySelector('i')).toBe(first);
    page.host.wanted.set('gone');
    await page.settle();
    expect(texts()).toEqual(['read', 'denied']);
    service.set(null);
    await page.settle();
    expect(texts()).toEqual([]);
  });
});

@Component({ template: '' })
class Target {}

describe('bsCanGuard', () => {
  it('waits, lets in and sends away', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'open', component: Target, canActivate: [bsCanGuard('read')] },
          {
            path: 'shut',
            component: Target,
            canMatch: [bsCanGuard(['read', 'write'], { all: true })],
          },
          {
            path: 'other',
            component: Target,
            canActivate: [
              bsCanGuard('write', { otherwise: () => inject(Router).parseUrl('/login') }),
            ],
          },
          { path: '**', component: Target },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    const going = harness.navigateByUrl('/open');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(router.url).toBe('/');
    TestBed.inject(BsPermissionService).set(['read']);
    await going;
    expect(router.url).toBe('/open');
    await harness.navigateByUrl('/other');
    expect(router.url).toBe('/login');
    await harness.navigateByUrl('/shut');
    // The next route that matches.
    expect(router.url).toBe('/shut');
    const matched = () => router.routerState.snapshot.root.firstChild!.routeConfig!.path;
    expect(matched()).toBe('**');
    TestBed.inject(BsPermissionService).set(['read', 'write']);
    await harness.navigateByUrl('/other');
    expect(router.url).toBe('/other');
    await harness.navigateByUrl('/shut');
    expect(matched()).toBe('shut');
  });

  it('sends nobody away who has gone somewhere else', async () => {
    const otherwise = vi.fn(() => false);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'shut', component: Target, canActivate: [bsCanGuard('write', { otherwise })] },
          { path: '**', component: Target },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    void router.navigateByUrl('/shut');
    await new Promise((resolve) => setTimeout(resolve, 20));
    await harness.navigateByUrl('/open');
    TestBed.inject(BsPermissionService).set([]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(otherwise).not.toHaveBeenCalled();
    expect(router.url).toBe('/open');
  });
});
