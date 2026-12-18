import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { render } from '../dist/server/entry-server.js';

const template = await readFile('dist/client/index.html', 'utf8');
assert(template.includes('<!--app-html-->'), 'Missing app placeholder');
const pages = process.argv.includes('--pages');
const site = 'https://clip-path.mvaneijgen.nl/';
const rendered = await render(pages ? '/' : '/tools/clip-path-editor/');
assert(rendered.html.includes('id="editor-title"'), 'Editor did not render');
const head = [rendered.head, pages ? `<link rel="canonical" href="${site}">` : '']
  .filter(Boolean)
  .join('\n    ');
const html = template
  .replace('<!--app-head-->', head)
  .replace('<!--app-html-->', rendered.html);
await writeFile('dist/client/index.html', html);

if (pages) {
  await Promise.all([
    writeFile('dist/client/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}sitemap.xml\n`),
    writeFile('dist/client/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site}</loc></url>\n</urlset>\n`),
  ]);
}
