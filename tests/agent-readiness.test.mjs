// Checks the agent-facing files of a built site: llms.txt, Markdown copies,
// 404.md, home page metadata, JSON-LD and the trust pages.
// Run after `hugo`: node --test tests/agent-readiness.test.mjs
// SITE_DIR selects the build output (default: public).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SITE = process.env.SITE_DIR || 'public';
const read = path => readFileSync(join(SITE, path), 'utf8');

// Map a site URL (any host, so preview base URLs work too) to a built file.
const fileFor = url => {
  let path = decodeURIComponent(new URL(url, 'https://svrnm.com/').pathname);
  if (path.endsWith('/')) path += 'index.html';
  return join(SITE, path);
};
const exists = url => existsSync(fileFor(url));

const attr = (tag, name) => tag.match(new RegExp(`${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`))?.slice(1).find(v => v !== undefined);
const tags = (html, re) => [...html.matchAll(re)].map(m => m[0]);
const jsonLd = html => [...html.matchAll(/<script type="?application\/ld\+json"?>([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
// Visible text length of a page's post-content block, which holds no scripts or
// styles. Only measured, never rendered, so splitting on tags is enough.
const text = html => html.split(/<[^>]*>/).join(' ').split(/\s+/).filter(Boolean).join(' ');

const htmlFiles = (dir = SITE) => readdirSync(dir).flatMap(name => {
  const path = join(dir, name);
  if (statSync(path).isDirectory()) return htmlFiles(path);
  return name === 'index.html' ? [path] : [];
});

test('build output exists', () => {
  assert.ok(existsSync(join(SITE, 'index.html')), `no build in ${SITE}; run hugo first`);
});

test('llms.txt follows the llmstxt.org structure', () => {
  const lines = read('llms.txt').split('\n');
  const content = lines.filter(l => l.trim());
  assert.match(content[0], /^# \S/, 'first line is the H1 title');
  assert.match(content[1], /^> \S/, 'second block is the blockquote summary');
  const firstH2 = lines.findIndex(l => l.startsWith('## '));
  assert.ok(firstH2 > 0, 'has H2 sections');
  assert.ok(!lines.slice(1).some(l => l.startsWith('# ')), 'only one H1');
  assert.ok(!lines.slice(0, firstH2).some(l => /^#{3,} /.test(l)), 'no other headings before the first H2');
  // H2 sections are link lists: "- [name](url)" with an optional ": notes".
  for (const line of lines.slice(firstH2)) {
    if (!line.trim() || line.startsWith('## ')) continue;
    assert.match(line, /^- \[[^\]]+\]\([^)\s]+\)(: .+)?$/, `not a link-list item: ${line}`);
  }
});

test('llms.txt tells agents when to use the site', () => {
  const llms = read('llms.txt');
  const section = llms.split(/^## /m).find(s => s.startsWith('When to use this site'));
  assert.ok(section, 'has a "When to use this site" section');
  const items = section.split('\n').filter(l => l.startsWith('- ['));
  assert.ok(items.length >= 3, 'names at least three use cases');
  for (const item of items) assert.match(item, /\): Use (for|to|when) /, `use case without guidance: ${item}`);
});

test('every link in llms.txt to this site resolves to a built file', () => {
  const links = [...read('llms.txt').matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map(m => m[1]);
  const home = new URL(read('index.html').match(/<link rel="?canonical"? href="?([^"\s>]+)/)[1]);
  const own = links.filter(l => new URL(l).host === home.host);
  assert.ok(own.length > 10);
  for (const link of own) assert.ok(exists(link), `missing ${link}`);
});

test('pages link a Markdown copy that exists and starts with a heading', () => {
  let checked = 0;
  for (const file of htmlFiles()) {
    const html = readFileSync(file, 'utf8');
    if (/<meta http-equiv="?refresh/.test(html)) continue; // alias redirects
    const link = tags(html, /<link rel="?alternate"? type="?text\/markdown"?[^>]*>/g)[0];
    if (!link) continue;
    const md = fileFor(attr(link, 'href'));
    assert.ok(existsSync(md), `${file} links missing ${md}`);
    const body = readFileSync(md, 'utf8');
    assert.match(body, /^# \S/, `${md} starts with an H1`);
    assert.ok(body.length > 50, `${md} is not empty`);
    checked++;
  }
  assert.ok(checked > 50, `only ${checked} pages have Markdown copies`);
  for (const path of ['index.md', 'blog/index.md', 'about/index.md', 'contact/index.md', 'privacy/index.md']) {
    assert.ok(existsSync(join(SITE, path)), `missing ${path}`);
  }
});

test('home page Markdown links to llms.txt and the sections', () => {
  const md = read('index.md');
  assert.match(md, /llms\.txt/);
  assert.match(md, /\[Blog\]\([^)]*\/blog\/index\.md\)/);
});

test('404.md explains the error and links to the site index', () => {
  const md = read('404.md');
  assert.ok(md.length >= 20);
  assert.match(md, /^# 404/);
  assert.match(md, /\/llms\.txt/);
  assert.match(md, /\/sitemap\.xml/);
  assert.ok(existsSync(join(SITE, '404.html')), 'HTML 404 page still exists');
});

test('home page has canonical, lang, og:image and og:type', () => {
  const html = read('index.html');
  assert.match(html, /<html[^>]* lang="?[a-z]{2}/);
  const canonical = attr(tags(html, /<link rel="?canonical"?[^>]*>/g)[0] ?? '', 'href');
  assert.ok(canonical && new URL(canonical).pathname === '/', 'canonical points to the home page');
  const ogImage = attr(tags(html, /<meta property="?og:image"?[^>]*>/g)[0] ?? '', 'content');
  assert.ok(ogImage, 'has og:image');
  assert.ok(exists(ogImage), `og:image file missing: ${ogImage}`);
  assert.equal(attr(tags(html, /<meta property="?og:type"?[^>]*>/g)[0] ?? '', 'content'), 'website');
});

test('home page JSON-LD describes the author as a Person with contact details', () => {
  const [person] = jsonLd(read('index.html')).filter(d => d['@type'] === 'Person');
  assert.ok(person, 'has a Person');
  assert.equal(person.name, 'Severin Neumann');
  assert.ok(person.sameAs.length >= 3);
  assert.equal(person.contactPoint['@type'], 'ContactPoint');
  assert.ok(person.contactPoint.contactType);
  assert.ok(exists(person.contactPoint.url), 'contactPoint.url is a built page');
  assert.ok(exists(person.image), 'image is a built file');
});

test('JSON-LD parses on every page, and posts name the Person as publisher', () => {
  for (const file of htmlFiles()) {
    const html = readFileSync(file, 'utf8');
    let blocks;
    assert.doesNotThrow(() => { blocks = jsonLd(html); }, `invalid JSON-LD in ${file}`);
    for (const post of blocks.filter(d => d['@type'] === 'BlogPosting')) {
      assert.equal(post.publisher['@type'], 'Person', file);
      assert.equal(post.publisher.name, 'Severin Neumann', file);
    }
  }
});

for (const page of ['about', 'contact', 'privacy']) {
  test(`/${page}/ is a real page with at least 500 characters`, () => {
    const html = read(`${page}/index.html`);
    const body = html.match(/<div class="?post-content[^>]*>([\s\S]*?)<footer class="?post-footer/)?.[1] ?? '';
    assert.ok(text(body).length >= 500, `/${page}/ has ${text(body).length} characters`);
  });
}
