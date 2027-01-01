import assert from 'node:assert/strict';
import { test } from 'node:test';
import { subpaths } from './faults.mjs';
import { parseSource } from './geometry.mjs';

const STROKE = 'fill: none; stroke: #000; stroke-width: 4px;';
const parse = (d, style = '') => parseSource(`<svg viewBox="0 0 72 72"><path d="${d}" style="${STROKE}${style}"/></svg>`, 'test')[0];

test('a shape with only sharp corners gets a round join and keeps its path', () => {
	const node = parse('M18,18l36,9-36,9');
	assert.equal(node.join, 'round');
	assert.equal(node.geometry.d, 'M18,18l36,9-36,9');
});

test('a shape that also has wider corners keeps its miter join and turns only the sharp one', () => {
	const node = parse('M18,18h36l-36,18Z');
	assert.equal(node.join, undefined);
	const [{ segments, closed }] = subpaths(node.geometry.d);
	assert.equal(closed, true);
	assert.equal(segments.filter((segment) => segment.length === 4).length, 1, 'only the sharp corner became a curve');
	assert.ok(segments.some((segment) => segment[0][0] === 18 && segment[0][1] === 18), 'the right angle is still a corner');
});

test('keeps a sharp notch into a closed shape, whichever way it is drawn', () => {
	for (const d of ['M9,9h54v54l-27-45-27,45Z', 'M9,9v54l27-45,27,45V9Z']) {
		const node = parse(d);
		assert.equal(node.join, undefined);
		const [{ segments }] = subpaths(node.geometry.d);
		assert.ok(segments.some((segment) => segment.at(-1)[0] === 36 && segment.at(-1)[1] === 18), `the notch of ${d} is still a corner`);
		assert.ok(!segments.some((segment) => segment.length === 3 && segment[1][0] === 36), 'no curve at the notch');
	}
});

test('turns a polygon with mixed corners into a path', () => {
	const [node] = parseSource(`<svg viewBox="0 0 72 72"><polygon points="18 18 54 18 18 36" style="${STROKE}"/></svg>`, 'test');
	assert.equal(node.tag, 'path');
	assert.deepEqual(Object.keys(node.geometry), ['d']);
});

test('keeps a dot that shares a path with a corner it turns', () => {
	const node = parse('M18,18h36l-36,18ZM45,45h0', 'stroke-linecap: round;');
	assert.deepEqual(subpaths(node.geometry.d).at(-1), { segments: [], closed: false, dot: [45, 45] });
});

test('leaves other corners, fills and shapes that ask for their points alone', () => {
	assert.equal(parse('M18,18h36v36h-36Z').join, undefined);
	assert.equal(parse('M18,18l36,9-36,9', 'stroke-linejoin: miter;').join, undefined);
	assert.equal(parse('M18,18l36,9-36,9', 'stroke-linejoin: bevel;').join, 'bevel');
	const [fill] = parseSource('<svg viewBox="0 0 72 72"><path d="M18,18l36,9-36,9Z" style="fill: #000;"/></svg>', 'test');
	assert.equal(fill.geometry.d, 'M18,18l36,9-36,9Z');
});
