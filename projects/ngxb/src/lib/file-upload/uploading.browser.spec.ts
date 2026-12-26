import { HttpErrorResponse, HttpEventType, provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { Observable, Subject } from 'rxjs';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsFileUpload,
  BsUploadContext,
  BsUploadEvent,
  BsUploadFile,
  BsUploadFn,
  BsUploadItem,
} from './public-api';

interface Stored {
  key: string;
}

/** One upload that the test answers by hand. */
class Upload {
  readonly events = new Subject<BsUploadEvent<Stored>>();
  isLeft = false;
  constructor(
    readonly file: File,
    readonly context: BsUploadContext<Stored>,
  ) {}
  readonly result = new Observable<BsUploadEvent<Stored>>((subscriber) => {
    const subscription = this.events.subscribe(subscriber);
    return () => {
      this.isLeft = true;
      subscription.unsubscribe();
    };
  });
  succeed(key = this.file.name): void {
    this.events.next({ type: 'response', body: { key } });
    this.events.complete();
  }
}

@Component({
  imports: [BsFileUpload],
  template: `
    <h1>Trip</h1>
    <bs-file-upload
      aria-label="Photos"
      [multiple]="multiple()"
      [autoUpload]="autoUpload()"
      [uploadFn]="uploadFn"
      [concurrency]="concurrency()"
      [(value)]="value"
      (uploadStart)="log('start', $event)"
      (uploadProgress)="log('progress ' + $event.progress, $event)"
      (uploadSuccess)="log('success', $event)"
      (uploadError)="log('error', $event)"
      (uploadCancel)="log('cancel', $event)"
      (fileRemoved)="log('removed', $event)"
    />
  `,
})
class Host {
  readonly multiple = signal(true);
  readonly autoUpload = signal(true);
  readonly concurrency = signal(3);
  readonly value = signal<unknown>(null);
  readonly upload = viewChild.required(BsFileUpload);
  readonly uploads: Upload[] = [];
  readonly events: string[] = [];
  readonly uploadFn: BsUploadFn<Stored> = (file, context) => {
    const upload = new Upload(file, context);
    this.uploads.push(upload);
    return upload.result;
  };
  log(what: string, { name }: BsUploadFile): void {
    this.events.push(`${what} ${name}`);
  }
  statuses(): string[] {
    return this.upload()
      .files()
      .map(({ name, status }) => `${name} ${status}`);
  }
}

const file = (name: string, size = 100) => new File(['x'.repeat(size)], name);
const choose = async (page: Page<unknown>, ...files: File[]) => {
  await userEvent.upload(el('input[type=file]'), files);
  await page.settle();
};
const rows = () => [...document.querySelectorAll<HTMLElement>('.files > li:not(.is-leaving)')];
const button = (name: string) => el<HTMLButtonElement>(`button[aria-label="${name}"]`);
const ring = (index = 0) => rows()[index].querySelector('[role=progressbar]');
const news = () => el('bs-file-upload > [role=status]').textContent;

describe('bs-file-upload that sends', () => {
  it('sends a file at once, and shows how far it is', async () => {
    const page = await Page.open(Host);
    await choose(page, file('a.txt'));
    const [upload] = page.host.uploads;
    expect(upload.file.name).toBe('a.txt');
    expect(upload.context.item.name).toBe('a.txt');
    expect(page.host.statuses()).toEqual(['a.txt uploading']);
    expect(ring()!.ariaLabel).toBe('a.txt');
    expect(ring()!.ariaValueNow, 'nothing is known yet').toBeNull();
    expect(page.host.value(), 'not before it is there').toBeNull();

    upload.events.next({ type: 'progress', loaded: 40, total: 100 });
    await page.settle();
    expect(ring()!.ariaValueNow).toBe('40');
    // Without a total, the size of the file is meant. Some servers count more than that.
    upload.events.next({ type: 'progress', loaded: 130 });
    await page.settle();
    expect(ring()!.ariaValueNow).toBe('100');

    upload.succeed();
    await page.settle();
    expect(page.host.value()).toMatchObject([{ name: 'a.txt', response: { key: 'a.txt' } }]);
    expect(page.host.upload().files()[0]).toMatchObject({ status: 'success', progress: 100 });
    expect(news()).toBe('a.txt is uploaded.');
    expect(page.host.events).toEqual([
      'start a.txt',
      'progress 40 a.txt',
      'progress 100 a.txt',
      'success a.txt',
    ]);
  });

  it('never tells the form of progress', async () => {
    @Component({
      imports: [BsFileUpload, ReactiveFormsModule],
      template: `<bs-file-upload multiple [formControl]="control" [uploadFn]="uploadFn" />`,
    })
    class Reactive extends Host {
      readonly control = new FormControl<unknown>(null, Validators.required);
    }
    const page = await Page.open(Reactive);
    const { control, uploads } = page.host;
    const values = vi.fn();
    control.valueChanges.subscribe(values);
    await choose(page, file('a.txt'), file('b.txt'));
    expect(control.errors).toEqual({ required: true, bsUploading: true });
    values.mockClear();
    uploads[0].events.next({ type: 'progress', loaded: 1 });
    await page.settle();
    expect(values).not.toHaveBeenCalled();

    uploads[0].succeed();
    expect(values).toHaveBeenCalledOnce();
    expect(control.value).toHaveLength(1);
    expect(control.errors).toEqual({ bsUploading: true });
    uploads[1].events.next({ type: 'progress', loaded: 1 });
    expect(values).toHaveBeenCalledOnce();
    uploads[1].events.error(new Error('No'));
    await page.settle();
    expect(control.errors).toEqual({ bsUploadFailed: { count: 1 } });
    await page.click(button('Remove b.txt'));
    expect(control.valid).toBe(true);

    await choose(page, file('c.txt'));
    control.reset();
    await page.settle();
    expect(uploads[2].context.signal.aborted, 'also when only the list knew of it').toBe(true);
    expect(rows()).toEqual([]);
  });

  it('tells a signal form, too', async () => {
    @Component({
      imports: [BsFileUpload, FormField],
      template: `<bs-file-upload [formField]="fields.pass" [uploadFn]="uploadFn" />`,
    })
    class Signals extends Host {
      readonly model = signal<{ pass: BsUploadFile<Stored> | null }>({ pass: null });
      readonly fields = form(this.model);
    }
    const page = await Page.open(Signals);
    const pass = () => page.host.fields.pass();
    expect(pass().valid()).toBe(true);
    await choose(page, file('a.txt'));
    expect(pass().valid()).toBe(false);
    page.host.uploads[0].succeed();
    await page.settle();
    expect(pass().valid()).toBe(true);
    expect(page.host.model().pass).toMatchObject({ name: 'a.txt' });
  });

  it('sends some at once, and the others in order', async () => {
    const page = await Page.open(Host, (host) => host.concurrency.set(2));
    const sent = () => page.host.uploads.map((upload) => upload.file.name);
    await choose(page, file('a'), file('b'), file('c'), file('d'));
    expect(sent()).toEqual(['a', 'b']);
    expect(page.host.statuses()).toEqual(['a uploading', 'b uploading', 'c queued', 'd queued']);
    page.host.uploads[1].succeed();
    expect(sent()).toEqual(['a', 'b', 'c']);
    page.host.uploads[0].events.error('No');
    expect(sent()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('cancels one that is sent, and one that waits', async () => {
    const page = await Page.open(Host, (host) => host.concurrency.set(1));
    await choose(page, file('a'), file('b'), file('c'));
    const [first] = page.host.uploads;
    await page.click(button('Cancel b'));
    await page.click(button('Cancel a'));
    expect([first.isLeft, first.context.signal.aborted]).toEqual([true, true]);
    expect(page.host.statuses()).toEqual(['a canceled', 'b canceled', 'c uploading']);
    expect(news()).toBe('a is canceled.');
    expect(document.activeElement, 'the same button').toBe(button('Remove a'));
    // It comes too late.
    first.context.progress(50);
    first.succeed();
    expect(page.host.statuses()[0]).toBe('a canceled');
    expect(page.host.events).toEqual(['start a', 'cancel b', 'cancel a', 'start c']);
  });

  it('tries again, from the start', async () => {
    const page = await Page.open(Host);
    await choose(page, file('a'));
    page.host.uploads[0].events.next({ type: 'progress', loaded: 50 });
    page.host.uploads[0].events.error(new Error('No'));
    await page.settle();
    expect(page.host.upload().files()[0].error).toEqual(new Error('No'));
    expect(news()).toBe('a could not be uploaded.');
    expect(rows()[0].textContent).toContain('a could not be uploaded.');
    button('Try a again').focus();
    await page.press('{Enter}');
    expect(page.host.uploads).toHaveLength(2);
    expect(page.host.upload().files()[0]).toMatchObject({ status: 'uploading', progress: 0 });
    expect(page.host.upload().files()[0].error).toBeUndefined();
    expect(document.activeElement).toBe(button('Cancel a'));
    page.host.uploads[1].succeed();
    page.host.upload().retry(page.host.upload().files()[0].id);
    expect(page.host.uploads, 'not one that is there').toHaveLength(2);
  });

  it('waits for you without autoUpload', async () => {
    const page = await Page.open(Host, (host) => {
      host.autoUpload.set(false);
      host.concurrency.set(1);
    });
    await choose(page, file('a'), file('b'), file('c'));
    expect(page.host.uploads).toEqual([]);
    expect(ring()).toBeNull();
    button('Upload b').focus();
    await page.press('{Enter}');
    expect(page.host.statuses()).toEqual(['a queued', 'b uploading', 'c queued']);
    expect(document.activeElement).toBe(button('Cancel b'));
    page.host.upload().uploadAll();
    page.host.uploads[0].succeed();
    page.host.uploads[1].succeed();
    page.host.uploads[2].succeed();
    expect(page.host.uploads.map((upload) => upload.file.name)).toEqual(['b', 'a', 'c']);
    expect((page.host.value() as BsUploadFile[]).map(({ name }) => name)).toEqual(['a', 'b', 'c']);
  });

  it('cancels all, and starts none of them meanwhile', async () => {
    const page = await Page.open(Host, (host) => host.concurrency.set(1));
    await choose(page, file('a'), file('b'));
    page.host.upload().cancelAll();
    expect(page.host.uploads).toHaveLength(1);
    expect(page.host.statuses()).toEqual(['a canceled', 'b canceled']);
  });

  it('stops what is no longer wanted', async () => {
    const page = await Page.open(Host, (host) => host.multiple.set(false));
    const aborted = () => page.host.uploads.map(({ context }) => context.signal.aborted);
    await choose(page, file('a'));
    await choose(page, file('b'));
    expect(aborted(), 'a new one took its place').toEqual([true, false]);
    page.host.upload().remove(page.host.upload().files()[0].id);
    await choose(page, file('c'));
    page.host.upload().clear();
    await choose(page, file('d'));
    expect(aborted()).toEqual([true, true, true, false]);
    page.fixture.destroy();
    expect(aborted()).toEqual([true, true, true, true]);
  });

  it('starts the next one when one that is sent is removed', async () => {
    const page = await Page.open(Host, (host) => host.concurrency.set(1));
    await choose(page, file('a'), file('b'));
    await page.click(button('Cancel a'));
    expect(page.host.statuses()).toEqual(['a canceled', 'b uploading']);
    await choose(page, file('c'));
    page.host.upload().remove(page.host.upload().files()[1].id);
    expect(page.host.statuses()).toEqual(['a canceled', 'c uploading']);
  });

  it('lets the app change the list whenever it hears of something', async () => {
    const page = await Page.open(Host, (host) => host.concurrency.set(2));
    const { host } = page;
    const upload = host.upload();
    const subscriptions = [
      upload.fileAdded.subscribe(({ id, name }) => name === 'unwanted' && upload.remove(id)),
      upload.uploadStart.subscribe(({ id, name }) => name === 'early' && upload.cancel(id)),
      upload.uploadCancel.subscribe(({ name }) => name === 'a' && upload.clear()),
    ];
    onTestFinished(() => subscriptions.forEach((one) => one.unsubscribe()));
    await choose(page, file('unwanted'), file('early'), file('a'), file('b'));
    expect(host.uploads.map((one) => one.file.name)).toEqual(['a', 'b']);
    expect(host.statuses()).toEqual(['early canceled', 'a uploading', 'b uploading']);
    upload.cancelAll();
    expect(upload.files()).toEqual([]);
    expect(host.uploads.map(({ context }) => context.signal.aborted)).toEqual([true, true]);
  });

  it('takes a Promise, and what a function throws', async () => {
    let answer!: (stored: Stored) => void;
    let context!: BsUploadContext<Stored>;
    @Component({
      imports: [BsFileUpload],
      template: `<bs-file-upload multiple [uploadFn]="uploadFn" />`,
    })
    class Promises {
      readonly upload = viewChild.required(BsFileUpload);
      readonly uploadFn: BsUploadFn<Stored> = (file, given) => {
        if (file.name === 'bad') throw new Error('Bad');
        context = given;
        return new Promise((resolve) => (answer = resolve));
      };
    }
    const page = await Page.open(Promises);
    await choose(page, file('bad'), file('good', 200));
    context.progress(50);
    const [bad, good] = page.host.upload().files();
    expect([bad.status, bad.error]).toEqual(['error', new Error('Bad')]);
    expect([good.status, good.progress]).toEqual(['uploading', 25]);
    answer({ key: '7' });
    await vi.waitFor(() =>
      expect(page.host.upload().files()[1]).toMatchObject({
        status: 'success',
        response: { key: '7' },
      }),
    );
  });

  it('gives a row of your own what it needs', async () => {
    @Component({
      imports: [BsFileUpload, BsUploadItem],
      template: `
        <bs-file-upload multiple [uploadFn]="uploadFn">
          <ng-template bsUploadItem let-item let-cancel="cancel" let-retry="retry">
            <button class="cancel" (click)="cancel()">{{ item.status }}</button>
            <button class="retry" (click)="retry()">Again</button>
          </ng-template>
        </bs-file-upload>
      `,
    })
    class Own extends Host {}
    const page = await Page.open(Own);
    await choose(page, file('a'));
    await page.click('.cancel');
    expect(el('.cancel').textContent).toBe('canceled');
    await page.click('.retry');
    expect(el('.cancel').textContent).toBe('uploading');
  });

  it.each([
    ['light', 'ltr'],
    ['dark', 'rtl'],
  ])('is accessible in %s, %s', async (theme, dir) => {
    const { documentElement: html } = document;
    html.setAttribute('data-bs-theme', theme);
    html.dir = dir;
    onTestFinished(() => {
      html.removeAttribute('data-bs-theme');
      html.dir = '';
    });
    const page = await Page.open(Host);
    await choose(page, file('a'), file('b'), file('c'), file('d'));
    page.host.uploads[0].events.next({ type: 'progress', loaded: 50 });
    page.host.uploads[1].events.error('No');
    page.host.uploads[2].succeed();
    page.host.upload().cancel(page.host.upload().files()[3].id);
    await page.settle();
    await expectAccessible();
  });
});

describe('bs-file-upload with a url', () => {
  @Component({
    imports: [BsFileUpload],
    template: `
      <bs-file-upload
        multiple
        url="/photos"
        method="PUT"
        fieldName="photo"
        withCredentials
        [headers]="{ 'X-Trip': '7' }"
      />
    `,
  })
  class Url {
    readonly upload = viewChild.required(BsFileUpload);
  }

  it('sends a form with HttpClient', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const page = await Page.open(Url);
    const http = TestBed.inject(HttpTestingController);
    await choose(page, file('a.txt'), file('b.txt'));
    const [first, second] = http.match('/photos');
    expect(first.request.method).toBe('PUT');
    expect(first.request.withCredentials).toBe(true);
    expect(first.request.headers.get('X-Trip')).toBe('7');
    expect(((first.request.body as FormData).get('photo') as File).name).toBe('a.txt');
    const files = () => page.host.upload().files();
    const shown = () => document.querySelector('[role=progressbar]')!.getAttribute('aria-valuenow');
    expect(shown(), 'it only turns until it hears how far it is').toBeNull();
    first.event({ type: HttpEventType.UploadProgress, loaded: 60, total: 120 });
    await page.settle();
    expect(shown()).toBe('50');
    expect(files()[0].progress).toBe(50);
    first.event({ type: HttpEventType.DownloadProgress, loaded: 1, total: 120 });
    expect(files()[0].progress, 'the answer is not the file').toBe(50);
    first.flush({ key: '7' });
    second.flush('Too large', { status: 413, statusText: 'Content Too Large' });
    expect(files()[0]).toMatchObject({ status: 'success', response: { key: '7' } });
    expect(files()[1].status).toBe('error');
    expect((files()[1].error as HttpErrorResponse).status).toBe(413);
    await choose(page, file('c.txt'));
    const third = http.expectOne('/photos');
    page.host.upload().cancelAll();
    expect(third.cancelled).toBe(true);
  });

  it.each([
    ['nothing', []],
    ['provideHttpClient()', [provideHttpClient()]],
    ['provideHttpClient(withXhr())', [provideHttpClient(withXhr())]],
  ])('really sends with %s', async (name, providers) => {
    TestBed.configureTestingModule({ providers });
    const page = await Page.open(Url);
    const progress: number[] = [];
    page.host.upload().uploadProgress.subscribe((item) => progress.push(item.progress));
    await choose(page, file('a.txt', 3_000_000));
    // The server of the tests has no such page, and says so.
    const sent = () => page.host.upload().files()[0];
    await vi.waitFor(() => expect(sent().status).not.toBe('uploading'), 5000);
    const answer = sent().error as HttpErrorResponse | undefined;
    if (answer) expect(answer).toBeInstanceOf(HttpErrorResponse);
    if (name.includes('Xhr')) expect(progress.at(-1)).toBeGreaterThan(0);
    else expect(progress).toEqual([]);
  });
});
