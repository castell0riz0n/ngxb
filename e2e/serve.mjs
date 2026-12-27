// Serves the built demo as GitHub Pages does: every address that is no file is the app.
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';

const OUTPUT = 'dist/demo-app/browser';
const TYPES = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
};
if (!existsSync(join(OUTPUT, 'index.html'))) throw new Error('Run npm run build:demo first.');

createServer(({ url }, response) => {
  const { pathname } = new URL(url, 'http://localhost');
  const file = join(OUTPUT, extname(pathname) ? pathname : 'index.html');
  if (!existsSync(file)) return response.writeHead(404).end();
  response.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
  response.end(readFileSync(file));
}).listen(4390, '127.0.0.1');
