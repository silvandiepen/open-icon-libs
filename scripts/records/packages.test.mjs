// Checks the built packages the way an app uses them. Run a build first.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { exportName, loadRecords } from './generate.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const names = (await loadRecords()).map(({ name }) => name);

const bundle = async (contents, external) => {
	const { outputFiles } = await build({
		stdin: { contents, resolveDir: root },
		bundle: true, write: false, minify: true, format: 'esm', external, logLevel: 'silent',
	});
	return outputFiles[0].text;
};
const iconsIn = (code) => names.filter((name) => new RegExp(`name:"${name}"`).test(code));

for (const [framework, external] of [['vue', ['vue']], ['react', ['react']]]) {
	test(`${framework}: an app contains only the icons it imports`, async () => {
		const sizes = {};
		for (const count of [1, 10, 50]) {
			const used = names.slice(0, count);
			const list = used.map(exportName).join(', ');
			const code = await bundle(`import { ${list} } from '${framework}-open-icon/icons'; console.log(${list});`, external);
			assert.deepEqual(iconsIn(code), used);
			assert.doesNotMatch(code, /"aliases"|aliases:|description:/);
			sizes[count] = code.length;
		}
		console.log(`${framework} bytes for 1, 10 and 50 icons: ${Object.values(sizes).join(', ')}`);
		const single = await bundle(`export { IconBell } from '${framework}-open-icon/icons/bell';`, external);
		assert.deepEqual(iconsIn(single), ['bell']);
		assert.ok(single.length < 3500, `one icon is ${single.length} bytes`);
	});
}

const { IconBell: VueBell } = await import('vue-open-icon/icons/bell');
const { IconBell: ReactBell } = await import('react-open-icon/icons/bell');
const { nodeStyle, toSvg } = await import('open-icon/render');
const { IconBell, IconClock } = await import('open-icon/icons/all');

test('plain SVG: labels are escaped and unlabelled icons are hidden', () => {
	assert.match(toSvg(IconBell), /^<svg [^>]*aria-hidden="true"/);
	const svg = toSvg(IconBell, { size: 24, width: 6, label: '"><script>' });
	assert.match(svg, /width="24" height="24" role="img" aria-label="&quot;&gt;&lt;script&gt;" style="--icon-stroke-width:6"/);
	assert.match(toSvg(IconClock), /data-part="minute"/);
});

test('a dashed line keeps its own cap and is not drawn in, which would lose the dashes', () => {
	const line = { tag: 'line', geometry: {}, stroke: 'line', dash: '0 5.92', cap: 'round' };
	assert.equal(nodeStyle(line).strokeDasharray, '0 5.92');
	assert.equal(nodeStyle(line).strokeLinecap, 'round');
	const svg = toSvg({ name: 'dashed', nodes: [line] }, { motion: 'draw' });
	assert.match(svg, /stroke-dasharray:0 5\.92/);
	assert.doesNotMatch(svg, /pathLength/);
});

test('cap and join settings reach every line except dots', () => {
	const line = { tag: 'line', geometry: {}, stroke: 'line' };
	assert.equal(nodeStyle(line).strokeLinecap, 'var(--icon-stroke-linecap, butt)');
	assert.equal(nodeStyle(line).strokeLinejoin, 'var(--icon-stroke-linejoin, miter)');
	assert.equal(nodeStyle({ ...line, cap: 'round' }).strokeLinecap, 'var(--icon-stroke-linecap, round)');
	assert.equal(nodeStyle({ ...line, cap: 'round', dot: true }).strokeLinecap, 'round');
});

test('a width limit works in plain CSS, next to the other settings', () => {
	const line = { tag: 'line', geometry: {}, stroke: 'line' };
	assert.equal(nodeStyle({ ...line, max: 4, width: 1.6 }).strokeWidth, 'calc(min(var(--icon-stroke-width, 5), 4) * 1.6px)');
	assert.equal(nodeStyle(line).opacity, undefined);
	assert.match(nodeStyle({ ...line, from: 7 }).opacity, /^clamp\(0, .*, 1\)$/);
	assert.match(nodeStyle({ tag: 'path', geometry: {}, fill: 'area', until: 7 }).opacity, /--icon-fill-opacity.*clamp/);
});

test('Vue and React render the same icon on the server', async () => {
	const vueRequire = createRequire(new URL('../../packages/vue-open-icon/package.json', import.meta.url));
	const reactRequire = createRequire(new URL('../../packages/react-open-icon/package.json', import.meta.url));
	const vue = await import('vue-open-icon/icons/bell');
	const react = await import('react-open-icon/icons/bell');
	const settings = { size: 24, width: 6, label: 'Notifications', class: 'a' };
	const { createSSRApp, h } = vueRequire('vue');
	const fromVue = await vueRequire('@vue/server-renderer').renderToString(createSSRApp({ render: () => h(vue.IconBell, settings) }));
	const { class: className, ...rest } = settings;
	const fromReact = reactRequire('react-dom/server').renderToStaticMarkup(reactRequire('react').createElement(react.IconBell, { ...rest, className }));
	const shape = (html) => ({
		tags: html.match(/<[a-z]+/g),
		label: html.match(/aria-label="[^"]*"/)?.[0],
		role: html.match(/role="[^"]*"/)?.[0],
		size: html.match(/ width="[^"]*"/)?.[0],
		classes: html.match(/class="[^"]*"/)?.[0],
		root: html.match(/--icon-stroke-width:\s*6/)?.length,
		colours: html.match(/stroke:\s*var\([^;"]*/g)?.map((value) => value.replace(/\s/g, '')),
	});
	assert.deepEqual(shape(fromVue), shape(fromReact));
	assert.deepEqual(shape(fromVue).classes, 'class="a"');
	assert.equal(shape(fromVue).root, 1);
});

const { ICON_NAMES, loadIcon, resolveIcon, suggestIcons } = await import('open-icon/lookup');

test('a name or alias finds its icon, however it is written', async () => {
	assert.equal(ICON_NAMES.length, 1069);
	for (const name of ICON_NAMES) assert.equal((await loadIcon(name)).name, name);
	for (const written of ['notification', 'Notification', ' bell ']) assert.equal(resolveIcon(written), 'bell');
	for (const written of ['EyeOff', 'eye_off', 'Eye off']) assert.equal(resolveIcon(written), 'eye-off');
	for (const written of ['', 'constructor', '__proto__']) assert.equal(resolveIcon(written), undefined);
});

test('a wrong name gets a suggestion, and nonsense gets none', async () => {
	assert.equal(suggestIcons('bel')[0], 'bell');
	assert.equal(suggestIcons('serach')[0], 'search');
	assert.ok(suggestIcons('folder-new').includes('folder'));
	assert.deepEqual(suggestIcons('qqqqqqqq'), []);
	await assert.rejects(loadIcon('calender'), /no icon called "calender"\. Did you mean "calendar", "blender"\?/);
});

test('motion is opt-in and the same in every renderer', async () => {
	const still = toSvg(IconBell);
	assert.doesNotMatch(still, /motion|pathLength/);
	const moving = toSvg(IconBell, { motion: 'draw', motionOn: 'hover' });
	assert.match(moving, /data-motion="draw" data-motion-on="hover"/);
	assert.equal(moving.match(/pathLength="1"/g).length, IconBell.nodes.filter(({ stroke }) => stroke).length);
	const vueRequire = createRequire(new URL('../../packages/vue-open-icon/package.json', import.meta.url));
	const reactRequire = createRequire(new URL('../../packages/react-open-icon/package.json', import.meta.url));
	const settings = { motion: 'draw', motionOn: 'hover' };
	const { createSSRApp, h } = vueRequire('vue');
	const fromVue = await vueRequire('@vue/server-renderer').renderToString(createSSRApp({ render: () => h(VueBell, settings) }));
	const fromReact = reactRequire('react-dom/server').renderToStaticMarkup(reactRequire('react').createElement(ReactBell, settings));
	const facts = (html) => html.match(/data-[a-z-]+="[^"]*"|pathLength="1"/g);
	assert.deepEqual(facts(fromVue), facts(moving));
	assert.deepEqual(facts(fromReact), facts(moving));
	const code = await bundle(`export { IconBell } from 'vue-open-icon/icons/bell';`, ['vue']);
	assert.doesNotMatch(code, /@keyframes/);
});

test('a pair shows one icon at a time, the same in every renderer', async () => {
	const { IconPlayPause, IconEyeEyeOff, IconMenuClose, pairIcons } = await import('open-icon/pairs');
	const { createIcon: vueIcon } = await import('vue-open-icon/create');
	const { createIcon: reactIcon } = await import('react-open-icon/create');
	const vueRequire = createRequire(new URL('../../packages/vue-open-icon/package.json', import.meta.url));
	const reactRequire = createRequire(new URL('../../packages/react-open-icon/package.json', import.meta.url));
	const { createSSRApp, h } = vueRequire('vue');
	const hidden = (html) => [...html.matchAll(/<(?:path|line|rect|circle)[^>]*>/g)].map(([shape]) => shape.includes('data-hidden'));
	for (const icon of [IconPlayPause, IconEyeEyeOff, IconMenuClose]) {
		for (const on of [false, true]) {
			const plain = toSvg(icon, { on });
			assert.deepEqual(hidden(plain), icon.nodes.map(({ state }) => state !== undefined && (state === 'on') !== on), icon.name);
			// Without the stylesheet the hidden icon is still invisible.
			assert.equal(plain.match(/data-hidden/g)?.length ?? 0, plain.match(/opacity:0(?=[;"])/g)?.length ?? 0);
			assert.deepEqual(hidden(await vueRequire('@vue/server-renderer').renderToString(createSSRApp({ render: () => h(vueIcon(icon), { on }) }))), hidden(plain));
			assert.deepEqual(hidden(reactRequire('react-dom/server').renderToStaticMarkup(reactRequire('react').createElement(reactIcon(icon), { on }))), hidden(plain));
		}
	}
	assert.equal(pairIcons(IconBell, IconBell).nodes.some(({ state }) => state), false);
	// Each icon keeps its own drawing order, also when a shared shape covers another one.
	const [circle, cover, line] = ['circle', 'rect', 'line'].map((tag) => ({ tag, geometry: {}, fill: 'line' }));
	const [off, on] = [[cover, line], [circle, cover]];
	const { nodes } = pairIcons({ name: 'a', nodes: off }, { name: 'b', nodes: on });
	const tags = (list) => list.map(({ tag }) => tag);
	assert.deepEqual(tags(nodes.filter(({ state }) => state !== 'on')), tags(off));
	assert.deepEqual(tags(nodes.filter(({ state }) => state !== 'off')), tags(on));
	assert.match(await vueRequire('@vue/server-renderer').renderToString(createSSRApp({ render: () => h(vueIcon(IconPlayPause), { on: '' }) })), /data-on="true"/);
	assert.doesNotMatch(toSvg(IconBell), /data-on|data-hidden/);
});
