import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile, mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadManifest, readManifest, validateManifest } from './manifest.mjs';
import { createLookup, createSearchIndex, searchIcons } from './search.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const manifest = await readManifest(path.join(root, 'catalog/manifest.json'));
const combined = JSON.parse(await readFile(path.join(root, 'catalog/combined.json'), 'utf8'));
const renamed = JSON.parse(await readFile(path.join(root, 'catalog/renamed.json'), 'utf8'));
const edit = (change) => { const copy = structuredClone(manifest); change(copy); return copy; };
const errors = (change) => validateManifest(edit(change)).join('\n');

test('the whole library is real source-backed records', async () => {
	const result = await loadManifest(path.join(root, 'catalog/manifest.json'), path.join(root, 'icons-src'));
	assert.equal(result.icons.length, 1168);
	assert.deepEqual(validateManifest(result), []);
});

test('pending visual reviews explicitly block release', () => {
	assert.equal(validateManifest(manifest, { release: true }).filter((message) => message.includes('visual approval')).length, 1168);
});

test('approved metadata passes the editorial release check', () => {
	const approved = edit((m) => m.icons.forEach((icon) => { icon.quality.status = 'approved'; }));
	assert.deepEqual(validateManifest(approved, { release: true }), []);
});

for (const [name, mutate, expected] of [
	['duplicate IDs', (m) => { m.icons[1].id = m.icons[0].id; }, /duplicate id/],
	['duplicate names', (m) => { m.icons[1].name = m.icons[0].name; }, /lookup collision/],
	['alias against a later canonical name', (m) => { m.icons[0].aliases.push(m.icons[1].name); }, /lookup collision/],
	['ambiguous aliases', (m) => { m.icons[1].aliases.push(m.icons[0].aliases[0]); }, /lookup collision/],
	['duplicate source', (m) => { m.icons[1].source = m.icons[0].source; }, /duplicate source/],
	['unknown category', (m) => { m.icons[0].category = 'typo'; }, /unknown category/],
	['a numbered name', (m) => { m.icons[0].name = 'tree-2'; }, /ends in a number/],
	['a numbered alias', (m) => { m.icons[0].aliases.push('tree-2'); }, /ends in a number/],
	['a size suffix', (m) => { m.icons[0].name = 'search-m'; }, /size suffix/],
	['a weight suffix', (m) => { m.icons[0].name = 'search-fat'; }, /size suffix/],
	['an oversized category', (m) => { m.icons.forEach((icon) => { icon.category = 'actions'; }); }, /split it/],
	['empty description', (m) => { m.icons[0].description = ''; }, /description/],
	['empty tags', (m) => { m.icons[0].tags = []; }, /must not be empty/],
	['unknown metadata field', (m) => { m.icons[0].alaises = []; }, /unknown field/],
	['two movements', (m) => { m.icons[0].animations = ['bounce', 'spin']; }, /at most one movement/],
	['unknown quality', (m) => { m.icons[0].quality.status = 'maybe'; }, /unknown status/],
	['unknown direction', (m) => { m.icons[0].direction = 'sideways'; }, /unknown direction/],
	['invalid aliases', (m) => { m.icons[0].aliases = ['Search Icon']; }, /invalid value/],
]) test(`rejects ${name}`, () => assert.match(errors(mutate), expected));

for (const source of ['../secret.svg', '/absolute.svg', 'ui/../../secret.svg', 'ui\\file.svg', 'ui//file.svg', 'ui/./file.svg', 'C:/file.svg', 'ui/file.png']) {
	test(`rejects unsafe source ${source}`, () => assert.match(errors((m) => { m.icons[0].source = source; }), /relative SVG path/));
}

test('malformed records yield diagnostics instead of crashing', () => {
	for (const value of [null, [], {}, { schemaVersion: 2, categories: [null], icons: [null] }]) assert.ok(validateManifest(value).length);
});

test('missing sources and escaping symlinks fail physical validation', async (t) => {
	const directory = await mkdtemp(path.join(tmpdir(), 'open-icon-manifest-'));
	t.after(() => rm(directory, { recursive: true, force: true }));
	const sourceRoot = path.join(directory, 'icons-src');
	await mkdir(sourceRoot);
	const single = edit((m) => { m.icons = [m.icons[0]]; m.icons[0].source = 'test.svg'; });
	const file = path.join(directory, 'manifest.json');
	await writeFile(file, JSON.stringify(single));
	await assert.rejects(loadManifest(file, sourceRoot), /source not found/);
	const outside = path.join(directory, 'outside.svg');
	await writeFile(outside, '<svg/>');
	await symlink(outside, path.join(sourceRoot, 'test.svg'));
	await assert.rejects(loadManifest(file, sourceRoot), /escapes icons-src/);
});

const index = createSearchIndex(manifest);
test('canonical name and alias searches rank their exact result first', () => {
	assert.equal(searchIcons(index, 'search')[0].name, 'search');
	assert.equal(searchIcons(index, 'cog')[0].name, 'gear');
	assert.equal(searchIcons(index, 'settings')[0].name, 'gear');
});

test('search uses descriptions and all query tokens, regardless of order', () => {
	assert.equal(searchIcons(index, 'folded corner')[0].name, 'file');
	assert.equal(searchIcons(index, 'cloud document')[0].name, 'file-cloud');
	assert.deepEqual(searchIcons(index, 'folder submarine'), []);
});

test('search normalizes punctuation, case and accents', () => {
	assert.equal(searchIcons(index, '  WI-FI ')[0].name, 'wifi');
	assert.equal(searchIcons(index, 'ÉMAIL')[0].name, 'mail');
});

test('one-character typos are supported without turning tags into aliases', () => {
	assert.equal(searchIcons(index, 'searh')[0].name, 'search');
	const lookup = createLookup(manifest);
	assert.equal(lookup.cog, 'gear');
	assert.equal(lookup.preferences, undefined);
	assert.ok(searchIcons(index, 'preferences').some((icon) => icon.name === 'sliders'));
});

test('category and limits work with deterministic empty-query results', () => {
	assert.ok(searchIcons(index, '', { category: 'security' }).every((icon) => icon.category === 'security'));
	assert.equal(searchIcons(index, '', { limit: 2 }).length, 2);
	assert.deepEqual(searchIcons(index, '', { limit: 0 }), []);
	assert.deepEqual(searchIcons(index, '', { category: 'missing' }), []);
	assert.throws(() => searchIcons(index, '', { limit: -1 }), /limit/);
	assert.throws(() => searchIcons(index, 'a'.repeat(201)), /query/);
});

test('recategorizing an icon leaves its ID, name and lookup unchanged', () => {
	const moved = edit((m) => { m.icons.find((icon) => icon.name === 'wallet').category = 'actions'; });
	assert.deepEqual(validateManifest(moved), []);
	assert.deepEqual(createLookup(moved), createLookup(manifest));
});

test('lookup generation independently refuses collisions', () => {
	assert.throws(() => createLookup(edit((m) => { m.icons[1].aliases.push('search'); })), /collision/);
});

test('every source is in the catalogue or has a reason, and every 1.x name says what became of it', async () => {
	const sources = (await readdir(path.join(root, 'icons-src'), { recursive: true }))
		.filter((file) => file.endsWith('.svg')).map((file) => file.split(path.sep).join('/'));
	const entries = Object.values(renamed);
	const bySource = new Map(manifest.icons.map((icon) => [icon.source, icon.name]));
	// The 1.x names are fixed. A drawing without one is new in 2.0, and then an icon uses it.
	assert.equal(entries.length, 1125);
	const listed = new Set(entries.map(({ source }) => source));
	assert.equal(listed.size, entries.length);
	for (const source of listed) assert.ok(sources.includes(source), source);
	for (const source of sources) assert.ok(listed.has(source) || bySource.has(source), source);
	const names = new Set(bySource.values());
	for (const { source, status, name, note } of entries) {
		assert.ok(['same', 'similar', 'combined', 'gone'].includes(status), source);
		if (status === 'gone') assert.ok(note && !name && !bySource.has(source), source);
		// No drawing of its own any more: the name is a ready-made combination.
		else if (status === 'combined') assert.ok(combined[name] && !names.has(name) && !bySource.has(source), source);
		else assert.ok(names.has(name), `${source}: no icon called ${name}`);
		if (bySource.has(source)) assert.equal(name, bySource.get(source), source);
	}
});

test('every description is a sentence of its own', () => {
	const descriptions = manifest.icons.map(({ description }) => description);
	assert.equal(new Set(descriptions).size, descriptions.length);
	for (const description of descriptions) assert.match(description, /^[A-Z].*\.$/);
});
