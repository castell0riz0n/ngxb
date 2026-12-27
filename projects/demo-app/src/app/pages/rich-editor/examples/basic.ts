import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsRichEditor, BsRichEditorMode } from '@whiteink/ngxb/rich-editor';

@Component({
  selector: 'app-rich-editor-basic-example',
  imports: [BsRichEditor, ReactiveFormsModule],
  template: `
    <label class="form-label" for="article">Article</label>
    <bs-rich-editor
      inputId="article"
      toolbar="full"
      dirBadges
      maxHeight="28rem"
      [maxLength]="2000"
      [formControl]="article"
      [(mode)]="mode"
    />
    <details class="mt-3">
      <summary>The value of the form</summary>
      <pre class="mt-2 mb-0" dir="ltr"><code>{{ article.value }}</code></pre>
    </details>
  `,
  styles: `
    pre {
      white-space: pre-wrap;
    }
  `,
})
export class BasicExample {
  protected readonly mode = signal<BsRichEditorMode>('wysiwyg');
  protected readonly article = new FormControl(
    `<h2 dir="auto">نان خانگی · Home-made bread</h2>
<p dir="auto">آرد را با آب ولرم مخلوط کنید. کد سفارش آرد <span dir="ltr">SKU-12 (A+)</span> است و
<strong>یک شب</strong> استراحت لازم دارد.</p>
<p dir="auto">The oven must be hot: <mark>250 °C</mark> or more. In Persian, bread is <bdi>نان</bdi>.</p>
<ul dir="rtl"><li>آرد</li><li>آب<ol dir="rtl"><li>ولرم</li><li>تمیز</li></ol></li></ul>
<ul dir="ltr" class="ngxb-tasks"><li class="ngxb-done">Flour</li><li>Salt</li></ul>
<div class="table-responsive"><table dir="rtl" class="table"><tbody>
<tr><th dir="auto">ماده</th><th dir="auto">Ingredient</th><th dir="auto">مقدار</th></tr>
<tr><td dir="auto">آرد</td><td dir="auto">Flour</td><td dir="ltr" class="text-end">500 g</td></tr>
<tr><td dir="auto">آب</td><td dir="auto">Water</td><td dir="ltr" class="text-end">375 ml</td></tr></tbody></table></div>
<blockquote dir="rtl"><p>نان را به نرخ روز می‌خورند.</p></blockquote>
<pre dir="ltr"><code class="language-ts">const water = flour * 0.75;</code></pre>`,
    { nonNullable: true },
  );
}
