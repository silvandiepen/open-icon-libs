import test from 'node:test';
import assert from 'node:assert/strict';
import { combineIcons, IconOff } from 'open-icon/combine';
import { IconAdd } from 'open-icon/icons/add';
import { IconBell } from 'open-icon/icons/bell';
import { IconFolder } from 'open-icon/icons/folder';

// Just enough of a browser for the element.
const registry = new Map();
globalThis.HTMLElement = class {
	attributes = new Map();
	attachShadow() {
		this.shadowRoot = { innerHTML: '' };
		return this.shadowRoot;
	}
	getAttribute(name) {
		return this.attributes.get(name) ?? null;
	}
	setAttribute(name, value) {
		this.attributes.set(name, String(value));
	}
};
globalThis.customElements = { define: (name, element) => registry.set(name, element), get: (name) => registry.get(name) };
const { defineIconElement } = await import('../dist/v2/element.js');

const draw = async (tag, attributes) => {
	const element = new (registry.get(tag))();
	for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
	element.connectedCallback();
	await new Promise((resolve) => setTimeout(resolve, 20));
	return element.shadowRoot.innerHTML;
};

test('the 2.0 element puts a sign on a base', async (t) => {
	const errors = t.mock.method(console, 'error', () => {});
	defineIconElement({ tag: 'test-combine', icons: [IconFolder, IconBell, IconAdd, IconOff, combineIcons(IconBell, IconAdd)], combine: combineIcons });

	const added = await draw('test-combine', { name: 'folder', sign: 'add' });
	assert.match(added, /clip-path:polygon\(/);
	assert.match(added, /scale\(0\.5\)/);
	assert.notEqual(await draw('test-combine', { name: 'folder', sign: 'add', 'sign-at': 'top-left' }), added);
	assert.match(await draw('test-combine', { name: 'bell', sign: 'off' }), /x1="60" y1="12"/);
	// A combined icon given up front needs no sign.
	assert.match(await draw('test-combine', { name: 'bell-add' }), /clip-path:polygon\(/);
	assert.equal(errors.mock.callCount(), 0);

	assert.equal(await draw('test-combine', { name: 'folder', sign: 'bell' }), '');
	assert.match(String(errors.mock.calls[0].arguments[0]), /can't be used as a sign/);
});

test('a sign without combineIcons says what is missing', async (t) => {
	const errors = t.mock.method(console, 'error', () => {});
	defineIconElement({ tag: 'test-plain', icons: [IconFolder, IconAdd] });
	assert.equal(await draw('test-plain', { name: 'folder', sign: 'add' }), '');
	assert.match(String(errors.mock.calls[0].arguments[0]), /give `combineIcons`/);
});
