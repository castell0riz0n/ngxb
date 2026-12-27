// Talks to the built server as an AI client does.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const client = new Client({ name: 'test', version: '0' });
const call = async (name, args = {}) => {
  const { content, isError } = await client.callTool({ name, arguments: args });
  return { text: content[0].text, isError: !!isError };
};

before(() =>
  client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL('../dist/index.js', import.meta.url))],
      // Not from the folder of the repository: it finds its files by itself.
      cwd: fileURLToPath(new URL('.', import.meta.url)),
    }),
  ),
);
after(() => client.close());

test('offers four tools that only read', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((tool) => tool.name).sort(), [
    'get_component_api',
    'get_usage_example',
    'list_components',
    'search_docs',
  ]);
  assert.ok(tools.every((tool) => tool.description && tool.annotations.readOnlyHint));
});

test('lists the entry points', async () => {
  const { text } = await call('list_components');
  assert.match(text, /\*\*datepicker\*\* \(`@whiteink\/ngxb\/datepicker`\)/);
  assert.match(text, /`bs-data-grid`/);
  assert.match(text, /`BsToastService`/);
});

test('gives the API of a component', async () => {
  const { text } = await call('get_component_api', { component: 'pagination' });
  assert.match(text, /import { BsPagination } from '@whiteink\/ngxb\/pagination';/);
  assert.match(text, /- `total: number` \(required\)/);
  assert.match(text, /- `page: number` = `1` \(also `\[\( \)\]`\)/);
  assert.match(text, /provideBsConfig\({ pagination: … }\)/);
  const { text: datepicker } = await call('get_component_api', { component: 'datepicker' });
  assert.match(datepicker, /--bs-datepicker-bg/);
  assert.match(datepicker, /`minDate: /, 'an inherited input');
  const { text: select } = await call('get_component_api', { component: 'select' });
  assert.match(select, /- `clearable: boolean`.*: ./, 'a meaning that only the demo tells');
  assert.ok(select.indexOf('## BsSelect') < select.indexOf('(interface)'), 'the component first');
  const { text: table } = await call('get_component_api', { component: 'table' });
  assert.match(table, /Context of the template: `BsCellContext<T>`/);
  assert.match(table, /- `toCsv: /);
  assert.doesNotMatch(table, /- `insets/, 'nothing internal');
});

test('knows a component by its class, its selector and its import', async () => {
  for (const component of ['BsDataGrid', 'bs-data-grid', 'data grid', '@whiteink/ngxb/table']) {
    const { text } = await call('get_component_api', { component });
    assert.match(text, /^# @whiteink\/ngxb\/table\n/, component);
  }
  for (const component of ['datepicker', 'grid', 'toast', 'multiselect', 'money-input']) {
    const { text } = await call('get_component_api', { component });
    assert.ok(text.startsWith(`# @whiteink/ngxb/${component}\n`), component);
  }
  const { text } = await call('get_component_api', { component: 'grid' });
  assert.match(text, /could also mean: table/);
});

test('says what there is when a name is wrong', async () => {
  for (const component of ['toaster', '-']) {
    const { text, isError } = await call('get_component_api', { component });
    assert.ok(isError);
    assert.match(text, /datepicker/);
  }
});

test('gives examples to paste', async () => {
  const basic = await call('get_usage_example', { component: 'datepicker' });
  assert.match(basic.text, /@Component\({/);
  assert.doesNotMatch(basic.text, /DemoSettings/);
  assert.match(basic.text, /Other variants: .*reactive-form/);
  for (const [component, variant, expected] of [
    ['datepicker', 'rtl', /`dir="rtl"` on any element around it[^]*@Component/],
    ['multiselect', 'RTL', /'rtl'/],
    ['datepicker', 'jalali', /BsCalendarJalali/],
    ['datepicker', 'reactive', /ReactiveFormsModule/],
    ['table', 'server', /mode="server"/],
    // The keyboard grid has none, but the name can also mean the data grid.
    ['grid', 'server', /mode="server"/],
  ]) {
    const { text } = await call('get_usage_example', { component, variant });
    assert.match(text, expected, variant);
  }
});

test('looks for whole words', async () => {
  // `partly` and `IntersectionObserver` are neither.
  for (const variant of ['artly', 'erver'])
    assert.match(
      (await call('get_usage_example', { component: 'table', variant })).text,
      /has no example for/,
    );
});

test('names the variants when there is none like it', async () => {
  const { text, isError } = await call('get_usage_example', {
    component: 'toast',
    variant: 'jalali',
  });
  assert.ok(!isError);
  assert.match(text, /toast has no example for "jalali"/);
  assert.match(text, /Its variants: /);
  assert.match(text, /Others that have one: .*datepicker/);
});

test('searches the API and the skills', async () => {
  const { text } = await call('search_docs', { query: 'swipe toast' });
  assert.match(text.split('\n')[0], /toast/);
  const { text: skills } = await call('search_docs', { query: 'store Date midnight adapter' });
  assert.match(skills, /skill ngxb-datepicker/);
  const { text: one } = await call('search_docs', { query: 'toast', limit: 1 });
  assert.equal(one.match(/^\*\*/gm).length, 1);
  const { text: none } = await call('search_docs', { query: 'zzzz' });
  assert.match(none, /Nothing about "zzzz"/);
});
