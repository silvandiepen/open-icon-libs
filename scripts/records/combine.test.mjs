// Checks combined icons in the built packages. Run a build first.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { combineIcons, IconExclamation, IconOff, SIGN_NAMES } = await import('open-icon/combine');
const { nodeStyle, toSvg } = await import('open-icon/render');
const all = await import('open-icon/icons/all');
const { IconAdd, IconBell, IconCalendar, IconCamera, IconFile, IconFolder, IconMail } = all;

const signs = SIGN_NAMES.map((name) =>
	({ off: IconOff, exclamation: IconExclamation })[name] ??
	all[`Icon${name.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join('')}`]
);

/** The corners of a cut for one line width, as numbers. */
const corners = (cut, width) =>
	cut.replaceAll('var(--icon-stroke-width, 5)', 'W').replace(/^polygon\(/, '').replace(/\) view-box$/, '').split(', ').map((point) =>
		point.match(/calc\([^()]*\)|-?[\d.]+px/g).map((value) => {
			const [, fixed, sign, factor] = value.match(/^calc\((-?[\d.]+)px ([+-]) W \* ([\d.]+)px\)$/) ?? [null, value.slice(0, -2), '+', '0'];
			return Number(fixed) + (sign === '-' ? -1 : 1) * Number(factor) * width;
		})
	);

test('every sign makes an icon on every base', () => {
	for (const base of Object.values(all)) {
		for (const sign of signs) {
			for (const at of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
				const icon = combineIcons(base, sign, { at });
				assert.equal(icon.name, `${base.name}-${sign.name}`);
				assert.doesNotMatch(toSvg(icon), /NaN|Infinity|undefined| id=/);
			}
		}
	}
});

test('the base is cut and the sign is not, and the icons given stay as they were', () => {
	const before = JSON.stringify([IconBell, IconAdd]);
	const icon = combineIcons(IconBell, IconAdd);
	assert.equal(icon.nodes.length, IconBell.nodes.length + IconAdd.nodes.length);
	assert.ok(icon.nodes.slice(0, IconBell.nodes.length).every(({ cut, part }) => cut && !part));
	assert.ok(icon.nodes.slice(IconBell.nodes.length).every(({ cut }) => !cut));
	assert.equal(JSON.stringify([IconBell, IconAdd]), before);
});

test('the line of a sign weighs the same as the line of the base', () => {
	for (const sign of signs.filter((sign) => sign !== IconOff)) {
		for (const node of combineIcons(IconFolder, sign).nodes.filter((node) => !node.cut && node.stroke)) {
			const scale = Number(node.geometry.transform.match(/scale\(([\d.]+)\)/)[1]);
			const source = sign.nodes.find(({ tag, stroke }) => tag === node.tag && stroke === node.stroke);
			assert.ok(Math.abs(node.width * scale - (source.width ?? 1)) < 0.001, `${sign.name}: ${node.width} at ${scale}`);
			assert.match(nodeStyle(node).strokeWidth, /^calc\(var\(--icon-stroke-width.*px\)$/);
		}
	}
});

test('the cut grows with the chosen width', () => {
	const { cut } = combineIcons(IconFolder, IconAdd).nodes[0];
	// The fourth corner is the inner one. It moves away from the sign as the line gets heavier.
	const [thin, heavy] = [3, 7].map((width) => corners(cut, width)[3]);
	assert.ok(heavy[0] < thin[0] && heavy[1] < thin[1]);
	// At the heaviest reviewed width nothing of the sign's box comes within the clear space.
	assert.ok(corners(cut, 6)[3][0] <= 57 - 9 - 4.4);
});

test('a shape with a transform is cut in the same place as the others', () => {
	const icon = combineIcons(IconMail, IconAdd);
	const rotated = icon.nodes.find(({ geometry, cut }) => cut && geometry.transform);
	const plain = icon.nodes.find(({ geometry, cut }) => cut && !geometry.transform);
	// translate(0 72) rotate(-90) puts a local point (x, y) at (y, 72 - x).
	assert.deepEqual(corners(rotated.cut, 5).map(([x, y]) => [y, 72 - x].map(Math.round)), corners(plain.cut, 5).map((point) => point.map(Math.round)));
});

test('dots that would be cut in half go', () => {
	// The normal drawing; the heavy one has dots of its own.
	const normal = (icon) => icon.nodes.filter(({ dot, from }) => dot && from === undefined);
	const dots = (icon) => normal(icon).filter(({ cut }) => cut).length;
	assert.equal(normal(IconCalendar).length, 15);
	// The two by two block in the bottom right corner makes way for the plus.
	assert.equal(dots(combineIcons(IconCalendar, IconAdd)), 11);
});

test('the sign can go to any corner, and some bases have their own', () => {
	const centre = (icon) => icon.nodes.at(-1).geometry.transform;
	assert.notEqual(centre(combineIcons(IconFolder, IconAdd, { at: 'top-left' })), centre(combineIcons(IconFolder, IconAdd)));
	assert.equal(centre(combineIcons(IconBell, IconAdd)), centre(combineIcons(IconBell, IconAdd, { at: 'top-right' })));
	assert.notEqual(centre(combineIcons(IconCamera, IconAdd)), centre(combineIcons(IconFolder, IconAdd)));
});

test('off draws one slash over the icon', () => {
	const icon = combineIcons(IconBell, IconOff);
	assert.equal(icon.name, 'bell-off');
	assert.deepEqual(icon.nodes.at(-1), IconOff.nodes[0]);
	// The folded corner of a file is at the top right, so its slash runs the other way.
	assert.deepEqual(combineIcons(IconFile, IconOff).nodes.at(-1).geometry, { x1: '12', y1: '12', x2: '60', y2: '60' });
});

test('an icon that is no good as a sign says which ones are', () => {
	assert.throws(() => combineIcons(IconFolder, IconBell), /"bell" can't be used as a sign.*add, minus, close.*off\.$/s);
	assert.throws(() => combineIcons(IconFolder, { name: 'constructor', nodes: [] }), /can't be used/);
});

test('Vue, React and plain SVG draw the same cut on the server, without ids', async () => {
	const vueRequire = createRequire(new URL('../../packages/vue-open-icon/package.json', import.meta.url));
	const reactRequire = createRequire(new URL('../../packages/react-open-icon/package.json', import.meta.url));
	const { createIcon: vueIcon } = await import('vue-open-icon/create');
	const { createIcon: reactIcon } = await import('react-open-icon/create');
	const icon = combineIcons(IconFolder, IconAdd);
	const settings = { size: 24, width: 6 };
	const { createSSRApp, h } = vueRequire('vue');
	const renderVue = () => vueRequire('@vue/server-renderer').renderToString(createSSRApp({ render: () => h(vueIcon(icon), settings) }));
	const fromReact = reactRequire('react-dom/server').renderToStaticMarkup(reactRequire('react').createElement(reactIcon(icon), settings));
	const facts = (html) => ({
		tags: html.match(/<[a-z]+/g),
		cuts: html.match(/polygon\([^"]*view-box/g),
		widths: html.match(/stroke-width:[^;"]*/g),
		transforms: html.match(/ transform="[^"]*"/g),
	});
	const fromVue = await renderVue();
	const plain = toSvg(icon, settings);
	assert.equal(facts(plain).cuts.length, IconFolder.nodes.length);
	assert.deepEqual(facts(fromVue), facts(plain));
	assert.deepEqual(facts(fromReact), facts(plain));
	assert.doesNotMatch(fromVue + fromReact + plain, / id=|url\(/);
	assert.equal(await renderVue(), fromVue);
});

const bundle = async (contents, external = []) => {
	const { outputFiles } = await build({
		stdin: { contents, resolveDir: root },
		bundle: true, write: false, minify: true, format: 'esm', external, logLevel: 'silent',
	});
	return outputFiles[0].text;
};

test('combining adds the two icons and a small function, and nothing for other icons', async () => {
	const parts = "import { IconFolder } from 'open-icon/icons/folder'; import { IconAdd } from 'open-icon/icons/add';";
	const without = await bundle(`${parts} console.log(IconFolder, IconAdd);`);
	const code = await bundle(`${parts} import { combineIcons } from 'open-icon/combine'; console.log(combineIcons(IconFolder, IconAdd));`);
	assert.deepEqual([...code.matchAll(/name:"([a-z-]+)",nodes/g)].map(([, name]) => name).sort(), ['add', 'folder', 'off']);
	console.log(`combine bytes: ${code.length - without.length}`);
	assert.ok(code.length - without.length < 3500, `combine adds ${code.length - without.length} bytes`);
	const single = await bundle("export { IconBell } from 'vue-open-icon/icons/bell';", ['vue']);
	assert.doesNotMatch(single, /polygon|view-box/);
});
