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
  assert.ok(app.orbital === undefined || typeof app.orbital === 'boolean', 'Invalid orbital flag: ' + app.id);
  assert.ok(app.directory === undefined || typeof app.directory === 'boolean', 'Invalid directory flag: ' + app.id);
  assert.ok(app.orbitalLabel === undefined || (typeof app.orbitalLabel === 'string' && app.orbitalLabel.trim()), 'Invalid orbital label: ' + app.id);
  validateUrl(app.url);
  ids.add(app.id); urls.add(app.url);
}
function portalLinks(source, kind) {
  return [...source.matchAll(/<a\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/a\s*>/gi)].flatMap(([, raw, body]) => {
    const attrs = new Map([...raw.matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m => [m[1].toLowerCase(), m[2] ?? m[3]]));
    if (!(attrs.get('class') || '').split(/\s+/).includes(kind)) return [];
    return [[attrs.get('href')?.replaceAll('&amp;', '&'), kind === 'orb' ? attrs.get('aria-label') : body.match(/<h2\b[^>]*>([^<]+)<\/h2\s*>/i)?.[1].trim()]];
  });
}
const directory = html.match(/<section\b[^>]*class="grid"[^>]*aria-label="Explore our projects"[^>]*>([\s\S]*?)<\/section>/i)?.[1];
assert.ok(directory, 'Missing headquarters directory');
for (const kind of ['portal', 'orb']) {
  const links = portalLinks(kind === 'portal' ? directory : html, kind);
  const expected = registry.applications.filter(app => kind === 'orb' ? app.orbital !== false : app.directory !== false);
  assert.equal(links.length, expected.length);
  for (const app of expected) {
    const label = kind === 'orb' ? app.orbitalLabel ?? app.name : app.name;
    assert.equal(links.filter(m => m[0] === app.url && m[1] === label).length, 1, 'Missing or duplicate ' + kind + ': ' + app.id);
  }
}
const fixedPoetry = registry.applications.find(app => app.id === 'cosmic-poetry-slam');
assert.equal(portalLinks(html, 'portal').filter(([url]) => url === fixedPoetry.url).length, 1, 'Poetry Slam must have one fixed portal');
const rabbit = registry.applications.find(app => app.id === 'rabbit-hole');
const rabbitSection = html.match(/<section\b[^>]*id="featured-conspiracy-theorists"[^>]*>([\s\S]*?)<\/section>/i)?.[1];
assert.ok(rabbitSection && rabbitSection.includes('href="' + rabbit.url + '"'), 'Missing Rabbit Hole membership entry');
assert.deepEqual(portalLinks("<a href='https://example.org/' aria-label='Example' class='extra orb'>X</a>", 'orb'), [['https://example.org/', 'Example']]);
assert.deepEqual(portalLinks('<a href="https://example.org/" class="portal extra"><h2 id="title"> Example </h2></a>', 'portal'), [['https://example.org/', 'Example']]);
assert.deepEqual(portalLinks('<a class="orbital" href="https://example.org/">X</a>', 'orb'), []);
console.log('Registry and both portal sets validated: ' + ids.size + ' applications');

const jukebox = readFileSync(new URL('../cosmic-jukebox/index.html', import.meta.url), 'utf8');
function hasLink(source, destinations) {
  return [...source.matchAll(/<a\b[^>]*\shref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi)].some(m => destinations.includes((m[1] ?? m[2]).replaceAll('&amp;', '&')));
}
assert.ok(hasLink(html, [registry.applications.find(app => app.id === 'cosmic-jukebox').url]), 'Missing headquarters link to jukebox');
assert.ok(hasLink(jukebox, [registry.headquarters, '../']), 'Missing jukebox return link');
assert.ok(!hasLink('<a href="./other/">Other</a>', ['./cosmic-jukebox/']));
assert.ok(hasLink("<a class='portal' href='./cosmic-jukebox/'>Music</a>", ['./cosmic-jukebox/']));
console.log('Jukebox reciprocal navigation validated');
for (const id of ["young-masters","board-is-hell","cosmic-jukebox","cosmic-poetry-slam"]) {
  const app = registry.applications.find(a => a.id === id);
  assert.equal(app.url, registry.atlas.membership + '?entry=multiverse&world=' + id + '#multiverse-launchpad');
  assert.ok(hasLink(html, [app.url]), 'Missing Sanctuary entry: ' + id);
  assert.ok(!hasLink(html, [app.atlas.destination, ...(id === 'cosmic-jukebox' ? ['./cosmic-jukebox/'] : [])]), 'Direct headquarters bypass: ' + id);
}
const cccYoutube = registry.applications.find(a => a.id === 'ccc-youtube');
assert.ok(cccYoutube && cccYoutube.atlas.access === 'public' && hasLink(html, [cccYoutube.url]));
console.log('Shared Sanctuary entry and public CCC media links validated');

// Exercise the actual headquarters matcher without a browser or network.
const matcherSource = html.match(/const matches=(.*?)\;const panel=/)?.[1];
assert.ok(matcherSource, 'Missing headquarters directory matcher');
const matches = new Function('return (' + matcherSource + ')')();
const cases = [["","",6],["","media",2],["  COSMIC jukebox ","media",1],["jukebox","gaming",0],["unfindable","",0],["","education",2]];
for (const [query, category, count] of cases) {
  assert.equal(registry.applications.filter(app => app.directory !== false && matches(app, '', query, category)).length, count, 'Directory filter: ' + query + '/' + category);
}
console.log('Directory search regression cases passed: ' + cases.length);

import { preferences, KEY } from './preferences.mjs';

function testPreferences(preferences, KEY, check) {
  const data = new Map();
  let failWrite = false, failDelete = false;
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem(key, value) { if (failWrite) throw Error('write'); data.set(key,value); },
    removeItem(key) { if (failDelete) throw Error('delete'); data.delete(key); }
  };
  const prefs = preferences(storage);
  check(prefs.snapshot().consent === false, 'default consent');
  prefs.set({motion:'reduced'});
  check(!data.has(KEY), 'no implicit persistence');
  check(prefs.optIn().consent && data.has(KEY), 'opt-in');
  check(preferences(storage).snapshot().preferences.motion === 'reduced', 'restore');
  failDelete = true;
  check(prefs.reset().storageError === 'reset-failed' && data.has(KEY), 'failed deletion reported');
  failDelete = false;
  check(prefs.reset().storageError === null && !data.has(KEY), 'deletion retry');
  failWrite = true;
  const failed = prefs.optIn();
  check(!failed.consent && failed.storageError === 'save-failed', 'failed write reported');
  failWrite = false;
  check(prefs.optIn().consent && prefs.snapshot().storageError === null, 'write retry');
  prefs.set({motion:'invalid'});
  check(prefs.snapshot().preferences.motion === 'system', 'invalid value normalized');
  data.set(KEY, '{invalid');
  check(!preferences(storage).snapshot().consent, 'corrupt data ignored');
}

testPreferences(preferences, KEY, (value, message) => assert.ok(value, message));
console.log('Local preferences regression cases passed');

import { verifyLocal as verifyMultiverseAtlas } from './multiverse.mjs';
verifyMultiverseAtlas();
