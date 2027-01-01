import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { IconBell } from 'open-icon/icons/bell';
import { loadIcon } from 'open-icon/lookup';
import { playMotion } from 'open-icon/motion';
import { IconPlayPause } from 'open-icon/pairs';

const { window } = new JSDOM('<!doctype html><body></body>');
globalThis.HTMLElement = window.HTMLElement;
globalThis.customElements = window.customElements;
const { defineIconElement } = await import('../dist/v2/element.js');

test('the 2.0 element draws given icons, loads others and reports unknown names', async (t) => {
	const errors = t.mock.method(console, 'error', () => {});
	const asked = [];
	defineIconElement({ tag: 'test-icon', icons: [IconBell], load: (name) => { asked.push(name); return loadIcon(name); } });
	const Element = globalThis.customElements.get('test-icon');
	const draw = async (attributes) => {
		const element = new Element();
		for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
		element.connectedCallback();
		await new Promise((resolve) => setTimeout(resolve, 50));
		return element.shadowRoot.innerHTML;
	};

	assert.match(await draw({ name: 'bell', size: '24', width: '6', label: 'News' }), /width="24" height="24" role="img" aria-label="News" style="--icon-stroke-width:6"/);
	assert.deepEqual(asked, []);
	assert.match(await draw({ name: 'clock' }), /data-part="minute"/);
	assert.deepEqual(asked, ['clock']);
	assert.equal(await draw({ name: 'clok' }), '');
	assert.match(String(errors.mock.calls[0].arguments[0]), /Did you mean "clock"/);
});

test('the 2.0 element switches a pair without drawing it again', () => {
	defineIconElement({ tag: 'test-pair', icons: [IconPlayPause] });
	const element = window.document.createElement('test-pair');
	element.setAttribute('name', 'play-pause');
	window.document.body.append(element);
	const svg = element.shadowRoot.querySelector('svg');
	const shown = () => IconPlayPause.nodes.filter((_, index) => !svg.children[index].hasAttribute('data-hidden')).map(({ state }) => state);
	assert.deepEqual(new Set(shown()), new Set(['off']));
	element.toggleAttribute('on');
	assert.deepEqual(new Set(shown()), new Set(['on']));
	assert.equal(element.shadowRoot.querySelector('svg'), svg);
	element.toggleAttribute('on');
	assert.deepEqual(new Set(shown()), new Set(['off']));
	// Any other setting does draw again, and keeps the state.
	element.toggleAttribute('on');
	element.setAttribute('size', '32');
	assert.match(element.shadowRoot.innerHTML, /width="32".*data-on="true"/);
});

test('a click on the button around the 2.0 element plays its movement', async () => {
	defineIconElement({ tag: 'test-motion', icons: [IconBell] });
	const button = window.document.createElement('button');
	button.innerHTML = '<span><test-motion name="bell" motion="own" motion-on="click"></test-motion></span>';
	window.document.body.append(button);
	const svg = button.querySelector('test-motion').shadowRoot.querySelector('svg');
	// jsdom has no animations, so this one stands in for the browser's.
	let finish;
	svg.getAnimations = () => [{ finished: new Promise((resolve) => { finish = resolve; }) }];
	const played = playMotion(button);
	assert.equal(svg.hasAttribute('data-motion-playing'), true);
	finish();
	await played;
	assert.equal(svg.hasAttribute('data-motion-playing'), false);
});
