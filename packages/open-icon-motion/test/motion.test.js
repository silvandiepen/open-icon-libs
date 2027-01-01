import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { MOTIONS, motionCss, playMotion } from '../dist/index.js';

const css = (await readFile(new URL('../dist/motion.css', import.meta.url), 'utf8')).replace(/\/\*[^]*?\*\//g, '');
const keyframes = new Set([...css.matchAll(/@keyframes ([\w-]+)/g)].map(([, name]) => name));

test('every movement has keyframes, and is in the rule that plays it', () => {
	for (const motion of MOTIONS.filter((name) => name !== 'draw')) {
		const [, animation] = css.match(new RegExp(`\\[data-motion='${motion}'\\] \\{ --_name: ([\\w-]+);`)) ?? [];
		assert.ok(keyframes.has(animation), `${motion} has no keyframes`);
		assert.equal(css.split(`[data-motion='${motion}']`).length, 3, `${motion} is not played`);
	}
	assert.ok(keyframes.has('motion-draw'));
});

test('nothing moves for people who ask for less motion, and other uses of data-motion are left alone', () => {
	// Only keyframes are outside the media query.
	const outside = css.slice(css.indexOf('@keyframes'));
	assert.doesNotMatch(outside, /\[data-|animation:/);
	assert.match(css.trim(), /^@media \(prefers-reduced-motion: no-preference\) \{/);
	// A rule for any [data-motion] would take over the animation of libraries that use the same attribute.
	for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
		if (/(?<![-\w])animation:/.test(body)) assert.doesNotMatch(selector, /\[data-motion\]/);
	}
});

test('movements leave the transform and the line width of an element alone', () => {
	for (const [, body] of css.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^{}]*\})+) *\}/g)) {
		for (const [, property] of body.matchAll(/([a-z-]+):/g)) {
			assert.ok(['translate', 'rotate', 'scale', 'opacity', 'stroke-dasharray', 'stroke-dashoffset'].includes(property), property);
		}
	}
	assert.equal(motionCss.includes('/*'), false);
});

const { window } = new JSDOM('<!doctype html><body></body>');
/** jsdom has no animations, so the element says which ones it has. */
const animated = (element, movements) => {
	element.getAnimations = () => movements;
	return element;
};
const movement = (endTime, finished) => ({ effect: { getComputedTiming: () => ({ endTime }) }, finished });

test('a click plays any element, or the moving one inside it, and clears itself', async () => {
	window.document.body.innerHTML = '<button id="a" data-motion="pulse" data-motion-on="click"></button><button id="b"><img data-motion="float" data-motion-on="click"></button>';
	const [own, around] = [window.document.getElementById('a'), window.document.getElementById('b')];
	const image = around.querySelector('img');
	for (const [clicked, target] of [[own, own], [around, image]]) {
		let finish;
		animated(target, [movement(900, new Promise((resolve) => { finish = resolve; }))]);
		const played = playMotion(clicked);
		assert.equal(target.hasAttribute('data-motion-playing'), true);
		finish();
		await played;
		assert.equal(target.hasAttribute('data-motion-playing'), false);
	}
});

test('a spinner that never ends does not keep the click playing, and a still element is left alone', async () => {
	window.document.body.innerHTML = '<button data-motion="pulse" data-motion-on="click"></button><p></p>';
	const button = animated(window.document.querySelector('button'), [movement(Infinity, new Promise(() => {})), movement(900, Promise.resolve())]);
	await playMotion(button);
	assert.equal(button.hasAttribute('data-motion-playing'), false);
	await playMotion(window.document.querySelector('p'));
});
