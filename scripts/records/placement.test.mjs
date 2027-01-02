import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withPlacement } from './placement.mjs';

const path = (d) => ({ tag: 'path', geometry: { d }, stroke: 'line' });
const record = (nodes, sign) => ({ name: 'example', nodes, ...(sign ? { sign } : {}) });
// A frame with nothing in its top right corner.
const open = [path('M13.5,13.5H36'), path('M13.5,13.5V58.5H58.5V36')];

test('the sign goes where it hides the least, the same way every time', () => {
	const placed = withPlacement(record(open));
	assert.equal(placed.sign.at, 'top-right');
	assert.deepEqual(withPlacement(record(open)), placed);
});

test('a place set by hand wins, and an empty one keeps the standard place', () => {
	assert.equal(withPlacement(record(open, { at: 'bottom-left' })).sign.at, 'bottom-left');
	assert.equal(withPlacement(record(open, {})).sign?.at, undefined);
	// Naming only the open area or the slash leaves the corner to be worked out.
	assert.equal(withPlacement(record(open, { slash: 'down' })).sign.at, 'top-right');
	assert.deepEqual(withPlacement(record(open, { middle: [36, 36, 9] })).sign.middle, [36, 36, 9]);
});

test('the open area lies inside the lines', () => {
	const [x, y, half] = withPlacement(record([path('M13.5,13.5H58.5V58.5H13.5Z')])).sign.middle;
	assert.deepEqual([x, y, half], [36, 36, 12]);
	assert.equal(withPlacement(record([path('M13.5,36H58.5')])).sign?.middle, undefined);
});

test('a selector that matches nothing is an error', () => {
	assert.throws(() => withPlacement(record(open, { omit: [{ tag: 'rect' }] })), /nothing matches/);
});
