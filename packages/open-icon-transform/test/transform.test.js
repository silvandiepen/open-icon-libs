import test from 'node:test';
import assert from 'node:assert/strict';
import {
	openIconSvgLoaderDefaults,
	transformOpenIconSvg,
} from '../dist/index.js';

test('removes xml declaration and comments', () => {
	const input = `
<?xml version="1.0"?>
<svg><!-- test-comment --><path style="fill:red;"/></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_simple.svg');

	assert.equal(output.includes('<?xml'), false);
	assert.equal(output.includes('<!-- test-comment -->'), false);
});

test('maps Layer id/data-name to componentName using replaceName + filename normalization', () => {
	const input = `<svg id="Layer_1" data-name="Layer_1"><path style="fill:red;"/></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_loader-dots 2.svg');

	assert.equal(output.includes('id="LoaderDots2"'), true);
	assert.equal(output.includes('data-name="LoaderDots2"'), true);
});

test('default replaceData maps fill and stroke variants', () => {
	const input = `<svg><path style="fill:white;stroke:black;"/><path style="fill:none;stroke:red;stroke-width:4;"/></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_combo.svg');

	assert.equal(output.includes('var(--icon-fill-secondary, white)'), true);
	assert.equal(output.includes('var(--icon-stroke-color, currentColor)'), true);
	assert.equal(output.includes('var(--icon-stroke-color-secondary'), true);
	assert.equal(
		output.includes(
			'var(--icon-stroke-width-secondary-m, var(--icon-stroke-width-m, var(--icon-stroke-width, 5)))'
		),
		true
	);
});

test('removeData supports regex and literal cleanup in same run', () => {
	const input = `<svg><path data-junk="foo123" style="fill:red;"/>junk-literal</svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_cleanup.svg', {
		removeData: ['/foo\\d+/', 'junk-literal'],
		replaceData: [],
		simplifyColors: false,
	});

	assert.equal(output.includes('foo123'), false);
	assert.equal(output.includes('junk-literal'), false);
});

test('removeTags and removeAttributes can be combined', () => {
	const input = `<svg><metadata>x</metadata><path id="node-1" data-name="n" style="fill:red;"/></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_attrs.svg', {
		removeData: [],
		replaceData: [],
		removeTags: ['metadata'],
		removeAttributes: ['id', 'data-name'],
		simplifyColors: false,
	});

	assert.equal(output.includes('<metadata>'), false);
	assert.equal(output.includes('id="node-1"'), false);
	assert.equal(output.includes('data-name="n"'), false);
});

test('simplifyColors can be disabled', () => {
	const input = `<svg><path style="fill:#ff0000;"/></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_color.svg', {
		replaceData: [],
		removeData: [],
		simplifyColors: false,
	});

	assert.equal(output.includes('#ff0000'), true);
});

test('simplifyColors enabled integrates with replaceData defaults', () => {
	const input = `<svg><path style="fill:#ff0000;"/></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_color-defaults.svg');

	assert.equal(output.includes('var(--icon-fill, rgba(0, 0, 0, 0))'), true);
});

test('fill: red with space is replaced with fill variable', () => {
	const input = `<svg><path style="fill: red;"/></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_red-space.svg', {
		removeData: [],
		simplifyColors: false,
	});

	assert.equal(output.includes('var(--icon-fill, rgba(0, 0, 0, 0))'), true);
});

test('fill: red in css style block is replaced with fill variable', () => {
	const input = `<svg><defs><style>.cls { fill: red; opacity: .5; }</style></defs><path class="cls" d="M0 0"/></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_css-class.svg', {
		removeData: [],
		simplifyColors: false,
	});

	assert.equal(output.includes('var(--icon-fill, rgba(0, 0, 0, 0))'), true);
	assert.equal(output.includes('fill: red;'), false);
});

test('ungroupElements flattens opacity from group to children', () => {
	const input = `<svg><g style="opacity: .5;"><path style="fill:red;"/></g></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_group.svg', {
		replaceData: [],
		removeData: [],
		simplifyColors: false,
	});

	assert.equal(output.includes('<g style='), false);
	assert.equal(output.includes('opacity: .5;'), true);
});

test('custom configData variables are interpolated in replaceData values', () => {
	const input = `<svg><path style="fill:red;"/></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_brand.svg', {
		replaceData: [['fill:red;', 'fill: {{brand.primary}};']],
		removeData: [],
		simplifyColors: false,
		configData: {
			brand: {
				primary: '#123456',
			},
		},
	});

	assert.equal(output.includes('fill: #123456;'), true);
});

test('stroke linecap and linejoin map to dedicated runtime variables', () => {
	const input = `<svg><path style="stroke:black;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;"/></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_line-style.svg');

	assert.equal(output.includes('stroke-linecap: var(--icon-stroke-linecap, round);'), true);
	assert.equal(output.includes('stroke-linejoin: var(--icon-stroke-linejoin, round);'), true);
});

test('full pipeline combination remains stable', () => {
	const input = `
<?xml version="1.0"?>
<svg id="Layer_1" data-name="Layer_1"><!--c-->
	<g style="opacity: .5;"><path style="fill:#ff0000;stroke:red;stroke-width:4;"/></g>
</svg>`;

	const output = transformOpenIconSvg(input, '/tmp/icon_multi-step 12.svg');

	assert.equal(output.includes('<?xml'), false);
	assert.equal(output.includes('<!--c-->'), false);
	assert.equal(output.includes('id="MultiStep12"'), true);
	assert.equal(output.includes('var(--icon-fill'), true);
	assert.equal(output.includes('var(--icon-stroke-color-secondary'), true);
	assert.equal(output.includes('icon-stroke-width-secondary-m'), true);
	assert.equal(output.includes('opacity: .5;'), true);
});

test('default settings object exposes expected query and defaults', () => {
	assert.equal(openIconSvgLoaderDefaults.query, 'open-icon');
	assert.equal(openIconSvgLoaderDefaults.default.iconStrokeWidth, '5');
	assert.equal(Array.isArray(openIconSvgLoaderDefaults.replaceData), true);
});

test('cap and join settings apply regardless of declaration spacing', () => {
	for (const space of ['', ' ']) {
		const input = `<svg><path style="stroke:${space}black; stroke-linecap:${space}square; stroke-linejoin:${space}bevel;"/><path style="stroke-linecap:${space}round;${space}stroke-linejoin:${space}round;"/></svg>`;
		const output = transformOpenIconSvg(input, '/tmp/icon_spacing.svg');

		assert.match(output, /stroke-linecap: var\(--icon-stroke-linecap, square\);/);
		assert.match(output, /stroke-linejoin: var\(--icon-stroke-linejoin, bevel\);/);
		assert.match(output, /stroke-linecap: var\(--icon-stroke-linecap, round\);/);
		assert.match(output, /stroke-linejoin: var\(--icon-stroke-linejoin, round\);/);
	}
});

test('source widths 5 and 8 follow the stroke width and keep their default size', () => {
	const input = `<svg><path style="stroke: black; stroke-width: 5px;"/><path style="stroke: black; stroke-width: 8px;"/><path style="stroke: red; stroke-width:8;"/></svg>`;
	const output = transformOpenIconSvg(input, '/tmp/icon_widths.svg');

	assert.equal(output.includes('stroke-width:var(--icon-stroke-width-m, var(--icon-stroke-width, 5));'), true);
	assert.equal(output.includes('stroke-width:var(--icon-stroke-width-fat, calc(var(--icon-stroke-width, 5) * 1.6px));'), true);
	assert.equal(
		output.includes(
			'stroke-width:var(--icon-stroke-width-secondary-fat, var(--icon-stroke-width-fat, calc(var(--icon-stroke-width, 5) * 1.6px)));'
		),
		true
	);
});

test('every catalog icon follows the cap, join and width settings', async () => {
	const { readdir, readFile } = await import('node:fs/promises');
	const sources = new URL('../../../icons-src/', import.meta.url);
	const files = (await readdir(sources, { recursive: true })).filter((file) => file.endsWith('.svg'));
	assert.ok(files.length > 1000);

	for (const file of files) {
		const source = await readFile(new URL(file.split('/').map(encodeURIComponent).join('/'), sources), 'utf8');
		const output = transformOpenIconSvg(source, file);
		const withoutDots = output.replace(/<line\b[^>]*x1="([^"]*)" y1="([^"]*)" x2="\1" y2="\2"[^>]*>/g, '');
		assert.doesNotMatch(withoutDots, /stroke-linecap:\s*(round|square)/, file);
		assert.doesNotMatch(output, /stroke-linejoin:\s*(round|bevel)/, file);
		assert.doesNotMatch(output, /stroke-width:\s*(?!0(px)?[;"])\d/, file);
	}
});

test('zero-length lines keep their own cap so dots stay dots', () => {
	const style = 'style="stroke: black; stroke-linecap: round; stroke-width: 8px;"';
	const input = `<svg><line x1="9" y1="9" x2="9" y2="9" ${style}/><line x1="9" y1="9" x2="18" y2="9" ${style}/></svg>`;
	const [, dot, line] = transformOpenIconSvg(input, '/tmp/icon_dots.svg').split('<line');

	assert.match(dot, /stroke-linecap: round;/);
	assert.match(line, /stroke-linecap: var\(--icon-stroke-linecap, round\);/);
});

test('dots are recognised with single-quoted coordinates too', () => {
	const style = 'style="stroke: black; stroke-linecap: round;"';
	const input = `<svg><line x1='9' y1='9' x2='9' y2='9' ${style}/><line x1='9' y1='9' x2='18' y2='9' ${style}/></svg>`;
	const [, dot, line] = transformOpenIconSvg(input, '/tmp/icon_quotes.svg').split('<line');

	assert.match(dot, /stroke-linecap: round;/);
	assert.match(line, /stroke-linecap: var\(--icon-stroke-linecap, round\);/);
});

test('calculated line widths have a unit, because Firefox ignores them without one', () => {
	const widths = [2, 4, 5, 6, 8, 12].map((width) => `<path d="M0 0h9" style="fill: none; stroke: #000; stroke-width: ${width}px;"/>`);
	const output = transformOpenIconSvg(`<svg viewBox="0 0 72 72">${widths.join('')}</svg>`, 'a.svg');
	const calculations = output.match(/calc\([^;]*\* [\d.]+[a-z]*\)/g);
	assert.equal(calculations.length, 4);
	for (const calculation of calculations) assert.match(calculation, /\* [\d.]+px\)$/);
});
