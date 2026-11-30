import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { render } from '../dist/server/entry-server.js';

const template = await readFile('dist/client/index.html', 'utf8');
assert(template.includes('<!--app-html-->'), 'Missing app placeholder');
const rendered = await render('/tools/clip-path-editor/');
assert(rendered.html.includes('id="editor-title"'), 'Editor did not render');
const html = template
  .replace('<!--app-head-->', rendered.head ?? '')
  .replace('<!--app-html-->', rendered.html);
await writeFile('dist/client/index.html', html);
