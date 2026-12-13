import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const registry = JSON.parse(readFileSync(new URL('./apps.json', import.meta.url), 'utf8'));
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.equal(registry.schemaVersion, 1);
assert.ok(Array.isArray(registry.applications) && registry.applications.length);
const ids = new Set(), urls = new Set();
function validateUrl(value) {
  const url = new URL(value);
  assert.equal(url.protocol, 'https:');
  assert.ok(!url.username && !url.password);
}
validateUrl(registry.headquarters);
for (const app of registry.applications) {
  assert.match(app.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(!ids.has(app.id), 'Duplicate ID: ' + app.id);
  assert.ok(!urls.has(app.url), 'Duplicate URL: ' + app.url);
  assert.ok(typeof app.name === 'string' && app.name.trim());
  assert.ok(typeof app.category === 'string' && app.category.trim());
  validateUrl(app.url);
  ids.add(app.id); urls.add(app.url);
}
for (const pattern of [/<a class="portal" href="([^"]+)"><h2>([^<]+)<\/h2>/g, /<a class="orb"[^>]*href="([^"]+)" aria-label="([^"]+)"/g]) {
  const links = [...html.matchAll(pattern)];
  assert.equal(links.length, registry.applications.length);
  for (const app of registry.applications) assert.equal(links.filter(m => m[1] === app.url && m[2] === app.name).length, 1, 'Missing or duplicate portal: ' + app.id);
}
console.log('Registry and both portal sets validated: ' + ids.size + ' applications');
