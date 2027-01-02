// Checks the built packages the way an app uses them. Run a build first.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
	assert.equal(ICON_NAMES.length, 1168);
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

const { readRules, readMovements, suggestMotion } = await import('./motion.mjs');
const { MOTIONS, motionCss } = await import('open-icon/motion');
const records = await loadRecords();
const movements = readMovements(await readFile(new URL('../../packages/open-icon-motion/src/motion.css', import.meta.url), 'utf8'));
const iconCss = await readFile(new URL('../../packages/open-icon/dist/v2/motion.css', import.meta.url), 'utf8');
const withParts = records.filter(({ nodes }) => nodes.some(({ part }) => part));

test('every icon carries the movement for own, unless a part moves or it is the default', async () => {
	const rules = await readRules();
	assert.deepEqual([...movements.keys()].sort(), MOTIONS.filter((name) => name !== 'draw').sort());
	assert.equal(rules.default, 'pulse');
	const built = await import('open-icon/icons/all');
	for (const record of records) {
		const motion = suggestMotion(record, rules, movements);
		const icon = built[exportName(record.name)];
		assert.equal(icon.own, motion === null || motion === 'pulse' ? undefined : motion, record.name);
		const moving = motion === null ? 'own' : motion;
		assert.ok(toSvg(icon, { motion: 'own' }).includes(`data-motion="${moving}"`), record.name);
	}
	const suggested = (name) => suggestMotion(records.find((record) => record.name === name), rules, movements);
	assert.deepEqual(['arrow-right', 'arrow-up-left', 'gear', 'heart', 'warning', 'rotate-counterclockwise', 'wardrobe', 'circle'].map(suggested),
		['nudge-right', 'nudge-up-left', 'spin', 'beat', 'shake', 'spin-back', 'pulse', 'pop']);
	assert.equal(suggested('bell'), null);
	assert.doesNotMatch(iconCss, /data-icon/);
});

test('an icon without parts of its own falls back to a general movement', () => {
	const bell = records.find(({ name }) => name === 'bell');
	const stripped = { name: 'bell-add', nodes: bell.nodes.map(({ part, ...node }) => node) };
	assert.match(toSvg(stripped, { motion: 'own' }), /data-motion="pulse"/);
	assert.match(toSvg({ ...stripped, own: 'swing' }, { motion: 'own' }), /data-motion="swing"/);
});

test('a record or rule cannot name a movement that does not exist', () => {
	const icon = { name: 'x', family: 'x', category: 'actions', direction: 'none', animations: ['hop'], nodes: [] };
	assert.throws(() => suggestMotion(icon, { rules: [], default: 'pulse' }, movements), /there is no movement "hop"/);
	assert.throws(() => suggestMotion({ ...icon, nodes: [{ part: 'lid' }] }, { rules: [], default: 'pulse' }, movements), /has moving parts/);
	assert.throws(() => suggestMotion({ ...icon, animations: [] }, { rules: [{ colour: 'red', motion: 'spin' }], default: 'pulse' }, movements), /unknown condition "colour"/);
});

test('every moving part has a movement, and can move without shifting at rest', () => {
	const parts = new Set(withParts.flatMap(({ nodes }) => nodes.map(({ part }) => part).filter(Boolean)));
	// Only a selector that names a movement, or keyframes for one, counts.
	const selectors = [...iconCss.matchAll(/\[data-part([\^$]?)='([a-z0-9-]+)'\]/g)].map(([, kind, value]) => (part) =>
		kind === '^' ? part.startsWith(value) : kind === '$' ? part.endsWith(value) : part === value);
	for (const part of parts) assert.ok(selectors.some((matches) => matches(part)), `no movement for ${part}`);
	selectors.forEach((matches, index) => assert.ok([...parts].some(matches), `selector ${index} matches no part`));
	// A transform origin would move a shape that has a transform of its own.
	for (const { name, nodes } of withParts) assert.deepEqual(nodes.filter((node) => node.part && node.geometry.transform), [], name);
	// A heavy or hidden shape is shown by its opacity, which a movement would override.
	for (const [, frames] of iconCss.matchAll(/@keyframes p-[\w-]+ \{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) assert.doesNotMatch(frames, /(?<![\w-])opacity:/);
});

test('own draws only the lines that trace, and adds nothing to a still icon', async () => {
	const { IconArrowRight, IconChartLine } = await import('open-icon/icons/all');
	assert.doesNotMatch(toSvg(IconArrowRight), /data-motion|nudge/);
	const chart = toSvg(IconChartLine, { motion: 'own' });
	assert.equal(chart.match(/pathLength="1"/g).length, 1);
	assert.match(chart, /pathLength="1"[^>]*data-part="trace"|data-part="trace"[^>]*pathLength="1"/);
	assert.ok(motionCss.length < 14_000, `the icon stylesheet is ${motionCss.length} characters`);
});

test('an app gets no stylesheet until it asks for one', async () => {
	const code = await bundle(`export { IconArrowRight } from 'open-icon/icons/arrow-right'; export { playMotion } from 'open-icon/motion';`);
	assert.doesNotMatch(code, /@keyframes/);
});

// The angle a hand is turned by, with the custom properties a page would set.
const turned = (transform, set = {}) => {
	const inside = transform.replace(/var\((--[\w-]+), ([\d.]+)\)/g, (_, name, fallback) => set[name] ?? fallback).match(/^rotate\(calc\((.*)\)\)$/)[1];
	return Function(`return ${inside.replaceAll('deg', '')}`)();
};

test('the lamps of the traffic light take their own colours, and the accent colour without them', async () => {
	const { IconTrafficLight } = await import('open-icon/icons/all');
	const accent = 'var(--icon-stroke-color-secondary, var(--icon-stroke-color, currentColor))';
	const lamps = IconTrafficLight.nodes.filter(({ light }) => light);
	assert.deepEqual(lamps.map(({ light, part }) => `${light} ${part}`), ['stop lamp-1', 'wait lamp-2', 'go lamp-3']);
	for (const motion of [undefined, 'own']) {
		const svg = toSvg(IconTrafficLight, { motion });
		for (const light of ['stop', 'wait', 'go']) assert.ok(svg.includes(`stroke:var(--icon-light-${light}, ${accent})`), `${light} with motion ${motion}`);
		assert.equal(svg.match(/--icon-light-/g).length, 3);
	}
});

test('the clock shows the time set with custom properties, and its drawing without them', async () => {
	const { IconClock, IconVinylRecord } = await import('open-icon/icons/all');
	const hand = (part) => IconClock.nodes.find((node) => node.part === part);
	const [hour, minute] = [hand('hour'), hand('minute')];
	// Degrees clockwise from twelve: where the line is drawn plus how far it is turned.
	const points = ({ geometry: { x1, y1, x2, y2 }, hand: transform }, set) => {
		const drawn = (Math.atan2(x2 - x1, y1 - y2) * 180) / Math.PI;
		return (((drawn + turned(transform, set)) % 360) + 360) % 360;
	};
	const close = (actual, expected) => assert.ok(Math.abs(((actual - expected + 540) % 360) - 180) < 0.01, `${actual} is not ${expected}`);
	close(turned(hour.hand), 0);
	close(turned(minute.hand), 0);
	for (const [set, hours, minutes] of [
		[{ '--icon-hour': 10, '--icon-minute': 10 }, 305, 60],
		[{ '--icon-hour': 3 }, 90, 0],
		[{ '--icon-hour': 15, '--icon-minute': 45 }, 112.5, 270],
		[{ '--icon-minute': 30 }, 116.565 + 15, 180],
	]) {
		close(points(hour, set), hours);
		close(points(minute, set), minutes);
	}
	const svg = toSvg(IconClock, { motion: 'own' });
	assert.equal(svg.match(/transform-origin:36px 36px;transform:rotate\(calc\(var\(--icon-/g).length, 2);
	assert.doesNotMatch(toSvg(IconVinylRecord, { motion: 'own' }), /data-part="(hour|minute)"/);
});

test('only a line can be a clock hand', async () => {
	const { parseSource } = await import('./geometry.mjs');
	const svg = (shape) => `<svg viewBox="0 0 72 72">${shape}</svg>`;
	assert.throws(() => parseSource(svg('<circle data-hand="hour" cx="36" cy="36" r="9"/>'), 'x'), /data-hand/);
	assert.throws(() => parseSource(svg('<line data-hand="hour" x1="36" y1="36" x2="36" y2="18" style="stroke: #000; stroke-width: 4px;"/>'), 'x'), /minute hand/);
});

test('a sign takes the hands it cuts out of the time, not the drawing', async () => {
	const { combineIcons } = await import('open-icon/combine');
	const { IconClock, IconAdd } = await import('open-icon/icons/all');
	for (const node of combineIcons(IconClock, IconAdd).nodes) assert.ok(!(node.cut && node.hand));
});
