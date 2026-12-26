#!/usr/bin/env node
// The only file that knows the SDK. Its successor is in other packages, @modelcontextprotocol/server and /client.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  describeApi,
  describeExample,
  find,
  listComponents,
  readManifest,
  readSkills,
  search,
} from './library.js';

const { version } = readManifest();
const server = new McpServer({ name: 'ngxb', version });
const annotations = { readOnlyHint: true, openWorldHint: false };
const answer = (text: string, isError = false) => ({
  content: [{ type: 'text' as const, text }],
  isError,
});
const component = z
  .string()
  .describe(
    'An entry point, class or selector, such as "datepicker", "BsToastService" or "bs-data-grid"',
  );

/** Tells what else the name could mean: `grid` is a table for the arrow keys, and part of `bs-data-grid`. */
function withComponent(name: string, describe: (page: ReturnType<typeof find>[number]) => string) {
  const manifest = readManifest();
  const [page, ...others] = find(manifest, name);
  if (!page) {
    const names = [...manifest.entries, ...manifest.guides].map((it) => it.name).join(', ');
    return answer(`There is no "${name}". There are: ${names}.`, true);
  }
  const also = others.length
    ? `\n\nThe name could also mean: ${others.map((it) => it.name).join(', ')}.`
    : '';
  return answer(describe(page) + also);
}

server.registerTool(
  'list_components',
  {
    title: 'List the components',
    description: 'Every entry point of @whiteink/ngxb, with its selectors and what it is for.',
    annotations,
  },
  () => answer(listComponents(readManifest())),
);

server.registerTool(
  'get_component_api',
  {
    title: 'Get the API of a component',
    description:
      'The exact inputs, outputs, models, methods, templates, settings and CSS variables of an entry point, and how to import it.',
    inputSchema: { component },
    annotations,
  },
  ({ component }) => withComponent(component, describeApi),
);

server.registerTool(
  'get_usage_example',
  {
    title: 'Get an example',
    description:
      'A complete standalone Angular component that uses an entry point, from the tested demo app. Without a variant, the simplest one and the names of the others.',
    inputSchema: {
      component,
      variant: z
        .string()
        .optional()
        .describe(
          'The name of a variant, or a word for it, such as "rtl", "jalali", "server" or "reactive"',
        ),
    },
    annotations,
  },
  ({ component, variant }) =>
    withComponent(component, () => describeExample(readManifest(), component, variant)),
);

server.registerTool(
  'search_docs',
  {
    title: 'Search the docs',
    description:
      'Finds words in the API, the CSS variables, the examples and the skills of @whiteink/ngxb.',
    inputSchema: {
      query: z.string().min(1).describe('One or more words, such as "swipe toast"'),
      limit: z.number().int().min(1).max(50).optional().describe('The most results, 10 by default'),
    },
    annotations,
  },
  ({ query, limit }) => answer(search(readManifest(), readSkills(), query, limit)),
);

await server.connect(new StdioServerTransport());
