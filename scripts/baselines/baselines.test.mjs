import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { boundsPath, describeSource, loadReferences, renderSheet, sheetPath } from './sheet.mjs';

const manifest = await loadReferences();

test('covers about 12 icons across simple, dense and asymmetric shapes', () => {
	assert.equal(manifest.references.length, 12);
	assert.equal(new Set(manifest.references.map(({ source }) => source)).size, 12);
	assert.deepEqual([...new Set(manifest.references.map(({ shape }) => shape))].sort(), ['asymmetric', 'dense', 'simple']);
});

test('covers 16, 20 and 24 px at the default and a heavier weight', () => {
	assert.deepEqual(manifest.sizes, [16, 20, 24]);
	assert.deepEqual(manifest.weights.map(({ value }) => value), [5, 6]);
});

test('every reference uses the 72 grid and a 4px primary stroke', () => {
	for (const { source, viewBox, widths } of manifest.references) {
		assert.equal(viewBox, '0 0 72 72', source);
		assert.ok(widths.includes('4px'), source);
	}
});

test('the committed sheet still matches what v1 renders', async () => {
	assert.equal(await readFile(sheetPath, 'utf8'), renderSheet(manifest), 'Run npm run build:baselines and review the change.');
});

test('every reference has measured bounds at every weight', async () => {
	const bounds = JSON.parse(await readFile(boundsPath, 'utf8'));
	const expected = manifest.references.flatMap(({ source }) => manifest.weights.map(({ id }) => `${source}#${id}`));
	assert.deepEqual(Object.keys(bounds).sort(), expected.sort());
});

test('absent stroke properties are reported as the SVG defaults', () => {
	const described = describeSource('<svg viewBox="0 0 72 72"><path style="fill: none; stroke: #000;"/><path style="stroke: none;"/></svg>');
	assert.deepEqual(described, { viewBox: '0 0 72 72', widths: ['1'], caps: ['butt'], joins: ['miter'] });
});
