import test from 'node:test';
import assert from 'node:assert/strict';

import '@angular/compiler';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { bootstrapApplication } from '@angular/platform-browser';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { combineIcons } from 'open-icon/combine';
import { IconAdd } from 'open-icon/icons/add';
import { IconFolder } from 'open-icon/icons/folder';

import { OpenIcon } from '../dist/v2/open-icon.component.js';

test('the 2.0 component renders a combined icon on the server', async () => {
	class TestCombineAppComponent {
		constructor() {
			this.icon = combineIcons(IconFolder, IconAdd);
		}
	}
	Component({
		selector: 'test-combine-app',
		standalone: true,
		imports: [OpenIcon],
		template: `<open-icon [icon]="icon" [size]="24" />`,
	})(TestCombineAppComponent);

	const html = await renderApplication(
		(context) =>
			bootstrapApplication(TestCombineAppComponent, { providers: [provideServerRendering(), provideZonelessChangeDetection()] }, context),
		{ document: '<test-combine-app></test-combine-app>' }
	);

	assert.match(html, /clip-path:\s*polygon\([^"]*view-box/);
	// The plus, drawn small in the corner.
	assert.match(html, /<line x1="57" y1="48" x2="57" y2="66"/);
	assert.doesNotMatch(html, /transform=/);
});
