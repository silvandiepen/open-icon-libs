import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addHeavy, exportName, loadRecords, renderPackages } from './generate.mjs';
import { closeOutline, parseSource } from './geometry.mjs';

const svg = (content, viewBox = '0 0 72 72') => `<svg viewBox="${viewBox}">${content}</svg>`;
const line = 'x1="9" y1="9" x2="18" y2="9"';

test('equivalent sources give the same nodes', () => {
	const inline = parseSource(svg(`<line ${line} style="fill: none; stroke: #010101; stroke-width: 4px;"/>`), 'a');
	const grouped = parseSource(svg(`<g style='stroke:black;stroke-width:4'><line ${line.replaceAll('"', "'")}/></g>`), 'a');
	assert.deepEqual(inline, grouped);
	assert.deepEqual(inline, [{ tag: 'line', geometry: { x1: '9', y1: '9', x2: '18', y2: '9' }, stroke: 'line' }]);
});

test('colours become roles, widths become factors', () => {
	const nodes = parseSource(
		svg(`<path d="M9,9h9" style="fill:#ed2024;opacity:.5"/><path d="M9,9h9" style="fill:none;stroke:#ed2024;stroke-width:6px;stroke-linecap:round"/>`),
		'a'
	);
	assert.deepEqual(nodes.map(({ tag, geometry, ...roles }) => roles), [{ fill: 'area' }, { stroke: 'accent', width: 1.5, cap: 'round' }]);
});

test('parts are kept and inherited from a group', () => {
	const nodes = parseSource(svg(`<g data-part="hand"><line ${line} style="stroke:black;stroke-width:4"/></g>`), 'a');
	assert.equal(nodes[0].part, 'hand');
});

test('an outline that ends a hair from its start is closed exactly', () => {
	assert.equal(closeOutline('M10,10h20v20l-19.98-20.02Z'), 'M10,10h20v20l-20-20Z');
	assert.equal(closeOutline('M10 10L30 10L30 30L10.02.5L10.03 10Z'), 'M10 10L30 10L30 30L10.02.5L10 10Z');
	assert.equal(closeOutline('M10,10h20v20h-20v-19.98Zm5,5h2v2l-2-2z'), 'M10,10h20v20h-20v-20Zm5,5h2v2l-2-2z');
	assert.equal(closeOutline('M10,10h20v20h-19.98V10Z'), 'M10,10h20v20h-19.98L10 10Z');
	assert.equal(closeOutline('M10,10v20h20v-19.98h-20Z'), 'M10,10v20h20v-19.98l-20 -0.02Z');
	// Arc flags without separators, and a gap that is part of the drawing.
	assert.equal(closeOutline('M10 10a5 5 0 0110 0a5 5 0 01-10 .01z'), 'M10 10a5 5 0 0110 0a5 5 0 01-10 0z');
	for (const same of ['M0 0L9 0L9 9L1 1Z', 'M10 10L20 20L10.02 10', 'M1,1h5v5h-5z']) assert.equal(closeOutline(same), same);
});

test('width limits are read, inherited from a group and checked', () => {
	const shape = `<line ${line} style="stroke:black;stroke-width:4"/>`;
	const [limited, plain] = parseSource(svg(`<g data-until="7"><line data-max="4.5" ${line} style="stroke:black;stroke-width:4"/></g>${shape}`), 'a');
	assert.deepEqual([limited.max, limited.until, limited.from], [4.5, 7, undefined]);
	assert.ok(!('max' in plain || 'until' in plain || 'from' in plain));
	for (const [limit, reason] of [
		['data-max="thin"', /data-max="thin" must be a line width/],
		['data-from="0"', /data-from="0" must be/],
		['data-from="7" data-until="7"', /must be lower than data-until/],
	]) assert.throws(() => parseSource(svg(`<g ${limit}>${shape}</g>`), 'bad'), reason);
});

test('anything outside the drawing rules is refused with a reason', () => {
	const shape = `<line ${line} style="stroke:black;stroke-width:4"/>`;
	for (const [content, reason] of [
		['<script>alert(1)</script>', /<script> is not supported/],
		[`<line ${line} onload="x()" style="stroke:black;stroke-width:4"/>`, /attribute onload/],
		[`<line ${line} style="stroke:url(#a);stroke-width:4"/>`, /has no role/],
		[`<line ${line} style="stroke:#6abd45;stroke-width:4"/>`, /has no role/],
		[`<line ${line} style="stroke:black;stroke-width:7"/>`, /stroke width 7/],
		['<path d="M0 0&quot;/>" style="fill:black"/>', /is not valid/],
		['<line x1="9" y1="9" x2="9" y2="9" style="stroke:black;stroke-width:4"/>', /invisible/],
		['<image href="x"/>', /<image> is not supported/],
		['', /draws nothing/],
	]) assert.throws(() => parseSource(svg(content), 'bad'), reason);
	assert.throws(() => parseSource(svg(shape, '0 0 24 24'), 'bad'), /viewBox/);
	assert.throws(() => parseSource(`<svg viewBox="0 0 72 72">${shape}`, 'bad'), /bad: /);
});

test('a dashed line keeps its pattern, and a dotted one must stay dotted at every width', () => {
	const dashed = (pattern, extra = '', limit = '') =>
		parseSource(svg(`<line ${limit} ${line} style="stroke:black;stroke-width:4;stroke-dasharray:${pattern};${extra}"/>`), 'bad')[0];
	assert.equal(dashed('3.92, 3.92').dash, '3.92 3.92');
	assert.equal(dashed('0 5.92', 'stroke-linecap:round', 'data-max="4"').dash, '0 5.92');
	for (const [args, reason] of [
		[['3'], /pairs of a dash and a gap/],
		[['3 x'], /pairs of a dash and a gap/],
		[['3 0'], /empty gap/],
		[['0 5'], /invisible/],
		[['0 5.92', 'stroke-linecap:round'], /closes up/],
		[['0 4', 'stroke-linecap:round', 'data-max="4"'], /closes up/],
	]) assert.throws(() => dashed(...args), reason);
});

test('every record parses, and generation is repeatable', async () => {
	const records = await loadRecords();
	assert.equal(records.length, 1069);
	assert.equal(new Set(records.map(({ name }) => exportName(name))).size, 1069);
	const files = renderPackages(records);
	assert.equal(Object.keys(files).length, 1069 * 3 + 4);
	assert.deepEqual(files, renderPackages(await loadRecords()));
});

test('a heavy drawing takes over at width 7 and shares what stays the same', () => {
	const [outline, detail, simple] = ['a', 'b', 'c'].map((d) => ({ tag: 'path', geometry: { d }, stroke: 'line' }));
	assert.deepEqual(addHeavy([outline, detail], [outline, simple], 'a'), [outline, { ...detail, until: 7 }, { ...simple, from: 7 }]);
	// What the heavy drawing puts under a shared shape stays under it.
	assert.deepEqual(addHeavy([detail, outline], [simple, outline], 'a'), [{ ...detail, until: 7 }, { ...simple, from: 7 }, outline]);
	assert.deepEqual(addHeavy([detail], [{ ...simple, from: 6 }], 'a'), [{ ...detail, until: 6 }, { ...simple, from: 6 }]);
	assert.throws(() => addHeavy([{ ...outline, from: 3 }], [simple], 'bad'), /bad: with a heavy drawing/);
	assert.throws(() => addHeavy([outline], [{ ...simple, from: 6 }, detail], 'bad'), /bad: with a heavy drawing/);
});
