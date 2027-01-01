import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import '@angular/compiler';
import {
	provideServerRendering,
	renderApplication,
} from '@angular/platform-server';
import { bootstrapApplication } from '@angular/platform-browser';
import {
	Component,
	provideZonelessChangeDetection,
} from '@angular/core';

import {
	Icons,
	IconComponent,
	getAngularOpenIconLabel,
	loadAngularOpenIconMarkup,
	resolveAngularOpenIconName,
} from '../dist/index.js';
import {
	StaticIconComponent,
	getStaticAngularOpenIconMarkup,
} from '../dist/static.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const renderAngularApplication = (rootComponent, selector) =>
	renderApplication(
		(context) =>
			bootstrapApplication(
				rootComponent,
				{
					providers: [
						provideServerRendering(),
						provideZonelessChangeDetection(),
					],
				},
				context
			),
		{
			document: `<${selector}></${selector}>`,
		}
	);

test('resolveAngularOpenIconName resolves root icon keys and names', () => {
	assert.equal(resolveAngularOpenIconName('UI_SEARCH_M'), 'ui/search-m');
	assert.equal(resolveAngularOpenIconName(Icons.UI_SEARCH_M), 'ui/search-m');
});

test('loadAngularOpenIconMarkup returns inline svg strings', async () => {
	const svg = await loadAngularOpenIconMarkup(Icons.UI_SEARCH_M);

	assert.match(svg, /^<svg\b/i);
});

test('getAngularOpenIconLabel prefers title over aria label', () => {
	assert.equal(getAngularOpenIconLabel('Check in', 'Ignored'), 'Check in');
	assert.equal(getAngularOpenIconLabel('', 'Search'), 'Search');
});

test('root export exposes the Angular component class', () => {
	assert.equal(typeof IconComponent, 'function');
});

test('static entry exposes synchronous Angular icon markup', () => {
	const svg = getStaticAngularOpenIconMarkup(Icons.UI_SEARCH_M);

	assert.match(svg, /^<svg\b/i);
	assert.equal(typeof StaticIconComponent, 'function');
});

test('IconComponent renders its SSR shell and accessibility attributes', async () => {
	class TestAppComponent {
		constructor() {
			this.Icons = Icons;
		}
	}
	Component({
		selector: 'test-app',
		standalone: true,
		imports: [IconComponent],
		template: `<open-icon [name]="Icons.UI_SEARCH_M" title="Search"></open-icon>`,
	})(TestAppComponent);

	const html = await renderAngularApplication(TestAppComponent, 'test-app');

	assert.match(html, /<open-icon\b/i);
	assert.match(html, /role="img"/);
	assert.match(html, /aria-label="Search"/);
});

test('StaticIconComponent renders inside a real Angular SSR app', async () => {
	class TestStaticAppComponent {
		constructor() {
			this.Icons = Icons;
		}
	}
	Component({
		selector: 'test-static-app',
		standalone: true,
		imports: [StaticIconComponent],
		template: `<open-icon-static [name]="Icons.UI_SEARCH_M" title="Search"></open-icon-static>`,
	})(TestStaticAppComponent);

	const html = await renderAngularApplication(TestStaticAppComponent, 'test-static-app');

	assert.match(html, /<svg\b/i);
	assert.match(html, /aria-label="Search"/);
});

test('built entrypoints keep runtime and static icon loading separate', async () => {
	const runtimeSource = await readFile(path.join(__dirname, '../dist/index.js'), 'utf8');
	const staticSource = await readFile(path.join(__dirname, '../dist/static.js'), 'utf8');

	assert.match(runtimeSource, /open-icon\/runtime/);
	assert.doesNotMatch(runtimeSource, /open-icon\/static/);
	assert.match(staticSource, /open-icon\/static/);
});

test('the 2.0 component renders icon data inside a real Angular SSR app', async () => {
	const { OpenIcon } = await import('../dist/v2/open-icon.component.js');
	const { IconBell } = await import('open-icon/icons/bell');
	class TestIconAppComponent {
		constructor() {
			this.bell = IconBell;
		}
	}
	Component({
		selector: 'test-icon-app',
		standalone: true,
		imports: [OpenIcon],
		template: `<open-icon [icon]="bell" [size]="24" [width]="6" label="Notifications" />`,
	})(TestIconAppComponent);

	const html = await renderAngularApplication(TestIconAppComponent, 'test-icon-app');

	assert.match(html, /<svg [^>]*width="24"[^>]*aria-label="Notifications"[^>]*--icon-stroke-width:\s*6/);
	assert.match(html, /<path d="M36,13.5/);
});

test('the 2.0 component renders the right icon of a pair on the server', async () => {
	const { OpenIcon } = await import('../dist/v2/open-icon.component.js');
	const { IconPlayPause } = await import('open-icon/pairs');
	class TestPairAppComponent {
		constructor() {
			this.pair = IconPlayPause;
		}
	}
	Component({
		selector: 'test-pair-app',
		standalone: true,
		imports: [OpenIcon],
		template: `<open-icon [icon]="pair" [on]="true" />`,
	})(TestPairAppComponent);

	const html = await renderAngularApplication(TestPairAppComponent, 'test-pair-app');

	assert.match(html, /data-on="true"/);
	assert.equal(html.match(/data-hidden/g).length, IconPlayPause.nodes.filter(({ state }) => state === 'off').length);
});
