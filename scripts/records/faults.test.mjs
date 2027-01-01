import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkDrawings, findFaults, subpaths } from './faults.mjs';
import { parseSource } from './geometry.mjs';

const STROKE = 'fill: none; stroke: #000; stroke-width: 4px; stroke-miterlimit: 10; stroke-linejoin: miter;';
const icon = (shapes, name = 'test') => ({ name, nodes: parseSource(`<svg viewBox="0 0 72 72">${shapes}</svg>`, name) });
// The join is written out, so the corner rule leaves these shapes as they are.
const path = (d, style = '') => `<path d="${d}" style="${STROKE}${style}"/>`;
const kinds = (shapes) => findFaults(icon(shapes)).map(({ kind }) => kind);

test('reads relative commands, arcs and closing lines', () => {
	const [square] = subpaths('M9,9h18v18h-18Z');
	assert.equal(square.segments.length, 4);
	assert.equal(square.closed, true);
	const [half] = subpaths('M9,36a27,27 0 0154,0');
	assert.equal(half.segments.length, 2);
	assert.deepEqual(half.segments.at(-1).at(-1), [63, 36]);
	assert.ok(Math.abs(half.segments[0].at(-1)[1] - 9) < 0.01);
});

test('a plain drawing has no faults', () => {
	assert.deepEqual(kinds(path('M18,18h36v36h-36Z') + '<circle cx="36" cy="36" r="9" style="' + STROKE + '"/>'), []);
});

test('finds a sliver left by a path that closes next to its start', () => {
	// Too far from the start to be rounding, so closeOutline leaves the closing line in.
	const [fault] = findFaults(icon(path('M36,18l18,36h-36l17.9,-36Z')));
	assert.deepEqual(fault, { kind: 'sliver', at: [35.9, 18] });
	assert.deepEqual(kinds(path('M36,18l18,36h-36l17.9,-36Z', 'stroke-linejoin: round;')), []);
	// A rounding error never reaches the check: closeOutline joins the ends first.
	assert.deepEqual(kinds(path('M36,18l18,36h-36l17.99,-36Z')), []);
});

test('finds spikes and chopped tips, not a line that returns along itself', () => {
	assert.deepEqual(kinds(path('M18,18L54,36L18,45')), []);
	assert.deepEqual(kinds(path('M9,30L45,36L9,42')), ['fold']);
	const star = 'M54,36c-9.94,0-18-8.06-18-18,0,9.94-8.06,18-18,18';
	assert.deepEqual(kinds(path(star)), ['fold']);
	assert.deepEqual(kinds(path(star, 'stroke-linejoin: round;')), []);
	assert.deepEqual(kinds(path('M18,36h36h-18')), []);
});

test('finds two flat ends that leave a bite out of a corner', () => {
	const corner = path('M18,18h36') + path('M54,18v36');
	assert.deepEqual(kinds(corner), ['end']);
	assert.deepEqual(kinds(path('M18,18h36') + path('M54,18v36', 'stroke-linecap: round;')), []);
	assert.deepEqual(kinds(corner + path('M45,9l18,18')), [], 'a third line fills the corner');
	assert.deepEqual(kinds(path('M18,36h18') + path('M36,36h18')), [], 'ends in line with each other');
});

test('finds paint outside the canvas at width 8, miter tips and caps included', () => {
	assert.deepEqual(kinds(path('M4,18v36')), []);
	assert.deepEqual(kinds(path('M3,18v36')), ['canvas']);
	assert.deepEqual(kinds(path('M18,4.5h36')), []);
	assert.deepEqual(kinds(path('M36,3v18', 'stroke-linecap: round;')), ['canvas']);
	const tip = 'M18,27L36,5L54,27';
	assert.deepEqual(kinds(path(tip)), ['canvas']);
	assert.deepEqual(kinds(path(tip, 'stroke-linejoin: round;')), []);
});

test('finds a dot outside the canvas, as a line or inside a path', () => {
	const round = 'stroke-linecap: round;';
	const line = (x) => `<line x1="${x}" y1="36" x2="${x}" y2="36" style="${STROKE}${round}"/>`;
	assert.deepEqual(findFaults(icon(line(1))), [{ kind: 'canvas', at: [-3, 36] }]);
	assert.deepEqual(kinds(line(4)), []);
	assert.deepEqual(kinds(path('M1,36h0', round)), ['canvas']);
	assert.deepEqual(kinds(path('M36,36h9M71,36h0', 'stroke-linecap: square;')), ['canvas']);
	assert.deepEqual(kinds(path('M36,36h9M71,36h0')), [], 'a flat cap on a dot shows nothing');
});

test('names the icon and the place, allows an exception with a reason and drops a stale one', () => {
	const bad = icon(path('M3,18v36'), 'edge');
	assert.match(checkDrawings([bad])[0], /^edge: canvas at -1,(18|54): paint leaves/);
	assert.deepEqual(checkDrawings([bad], { edge: { canvas: 'on purpose' } }), []);
	assert.match(checkDrawings([icon(path('M18,18v36'), 'edge')], { edge: { canvas: 'on purpose' } })[0], /not needed any more/);
});
