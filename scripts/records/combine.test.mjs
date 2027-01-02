// Checks combined icons in the built packages. Run a build first.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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

/** One `calc()`, `min()`, `max()` or pixel value of a cut as a number. */
const solve = (value, width) => {
	const limit = value.match(/^(min|max)\((.*)\)$/);
	if (limit) return Math[limit[1]](...limit[2].split(/, (?=calc|-?[\d.])/).map((part) => solve(part, width)));
	const calc = value.match(/^calc\((-?[\d.]+)px ([+-]) W \* ([\d.]+)px\)$/);
	return calc ? Number(calc[1]) + (calc[2] === '-' ? -1 : 1) * Number(calc[3]) * width : Number.parseFloat(value);
};

/** The corners of a cut for one line width, as numbers. */
const corners = (cut, width) => {
	const values = cut
		.replaceAll('var(--icon-stroke-width, 5)', 'W')
		.replace(/^polygon\(/, '')
		.replace(/\) view-box$/, '')
		.match(/(?:min|max)\(calc\([^()]*\), calc\([^()]*\)\)|calc\([^()]*\)|-?[\d.]+px/g)
		.map((value) => solve(value, width));
	return values.flatMap((value, index) => (index % 2 ? [] : [[value, values[index + 1]]]));
};

/** The corners that bound the cut: the other points are far outside the drawing. */
const inner = (cut, width) => corners(cut, width).filter(([x, y]) => x > 0 && x < 72 && y > 0 && y < 72);

test('every sign makes an icon on every base', () => {
	for (const base of Object.values(all)) {
		for (const sign of signs) {
			for (const at of ['top-left', 'top-right', 'bottom-left', 'bottom-right', ...(base.sign?.middle ? ['middle'] : [])]) {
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
			const source = sign.nodes.find(({ tag, stroke }) => tag === node.tag && stroke === node.stroke);
			assert.equal(node.width, source.width, sign.name);
		}
	}
});

test('closed and narrow signs stop growing at weight 6, so they stay open', () => {
	const strokes = (name) => combineIcons(IconFolder, signs.find((sign) => sign.name === name)).nodes.filter(({ cut, stroke, dot }) => !cut && stroke && !dot);
	for (const name of ['heart', 'star', 'lock', 'search', 'edit', 'help', 'arrow-up', 'arrow-down', 'eye', 'eye-off', 'heart-broken', 'user', 'shield']) {
		assert.ok(strokes(name).every(({ max, fill }) => max === 6 || fill === 'line'), name);
	}
	for (const name of ['add', 'minus', 'close', 'check', 'exclamation', 'info']) {
		assert.ok(strokes(name).every(({ max }) => max === undefined), name);
	}
});

test('a sign has its size in its own numbers, so no stylesheet transform can move it', () => {
	for (const sign of signs) {
		for (const node of combineIcons(IconFolder, sign).nodes.filter(({ cut }) => !cut)) {
			assert.equal(node.geometry.transform, undefined, sign.name);
		}
	}
	// The plus is half the size of the library's, in the bottom right corner.
	assert.deepEqual(combineIcons(IconFile, IconAdd).nodes.at(-1).geometry, { x1: '48', y1: '57', x2: '66', y2: '57' });
	const heart = combineIcons(IconFile, signs.find(({ name }) => name === 'heart')).nodes.at(-1).geometry.d;
	const [x, y] = heart.match(/-?[\d.]+/g).map(Number);
	assert.ok(x > 40 && x < 66 && y > 40 && y < 66, heart);
});

test('details that would be left in pieces go, in the light and the heavy drawing', () => {
	const bars = (icon) => icon.nodes.filter(({ stroke, tag, cut, from }) => cut && tag === 'line' && stroke === 'accent' && from !== undefined).length;
	assert.equal(bars(combineIcons(all.IconTrash, IconAdd)), bars(combineIcons(all.IconTrash, IconAdd, { at: 'top-left' })) - 1);
	// What the build finds to be left in pieces is marked on the icon, and goes only where the sign is in its own place.
	const dropped = all.IconCollapseTriangle.nodes.filter(({ drop }) => drop).length;
	const cut = (options) => combineIcons(all.IconCollapseTriangle, IconAdd, options).nodes.filter((node) => node.cut).length;
	assert.ok(dropped > 0);
	assert.equal(cut(), cut({ at: 'top-left' }) - dropped);
	// Beside the slash they stay: what is left of them is joined to it.
	assert.equal(bars(combineIcons(all.IconTrash, IconOff)), all.IconTrash.nodes.filter(({ tag, stroke, from }) => tag === 'line' && stroke === 'accent' && from !== undefined).length);
});

test('no sign has an arc, which the scaling of paths does not read', () => {
	for (const sign of signs) for (const { geometry } of sign.nodes) assert.doesNotMatch(geometry.d ?? '', /a/i, sign.name);
});

test('the cut grows with the chosen width and follows the outline of the sign', () => {
	const { cut } = combineIcons(IconFile, IconAdd).nodes[0];
	const [thin, heavy] = [3, 7].map((width) => inner(cut, width));
	// The plus has a box for an outline: a rounded corner, whose ends move away as the line gets heavier.
	assert.ok(heavy[0][1] < thin[0][1] && heavy.at(-1)[0] < thin.at(-1)[0]);
	// At weight 6 the clear space left of the sign's box is the rule's 4.5 units or more.
	assert.ok(Math.min(...inner(cut, 6).map(([x]) => x)) <= 48 - 4.4);
	const star = combineIcons(IconFile, signs.find(({ name }) => name === 'star')).nodes[0];
	const [left, , , , top] = inner(star.cut, 5).reverse();
	// A star is pointed at the top, so the cut slants where a box would be square.
	assert.ok(top[0] - left[0] > 10);
});

test('the cut stops short of a line no sign reaches', () => {
	const { cut } = combineIcons(IconFolder, signs.find(({ name }) => name === 'lock')).nodes[0];
	// The folder's line is at 31.5: the cut stays below it at every width.
	for (const width of [3, 5, 8]) assert.ok(Math.min(...inner(cut, width).map(([, y]) => y)) >= 31.5 + width / 2);
});

test('a shape with a transform is cut in the same place as the others', () => {
	const icon = combineIcons(IconMail, IconAdd);
	const rotated = icon.nodes.find(({ geometry, cut }) => cut && geometry.transform);
	const plain = icon.nodes.find(({ geometry, cut }) => cut && !geometry.transform);
	// translate(0 72) rotate(-90) puts a local point (x, y) at (y, 72 - x).
	assert.deepEqual(corners(rotated.cut, 5).map(([x, y]) => [y, 72 - x].map(Math.round)), corners(plain.cut, 5).map((point) => point.map(Math.round)));
});

test('dots that would be cut in half go', () => {
	// The heavy drawing has dots of its own, shown from a width up.
	const dots = (icon) => icon.nodes.filter(({ dot, cut, from }) => dot && cut && from === undefined).length;
	assert.equal(IconCalendar.nodes.filter(({ dot, from }) => dot && from === undefined).length, 15);
	// The two by two block in the bottom right corner makes way for the plus.
	assert.equal(dots(combineIcons(IconCalendar, IconAdd)), 11);
});

test('a dot is shown at the widths that leave it whole, and only then', () => {
	const dots = (icon) => icon.nodes.filter(({ dot, cut }) => dot && cut);
	// The plus never reaches a traffic light's lamps up to weight 7; the lock comes near the lower ones.
	const plus = dots(combineIcons(all.IconTrafficLight, IconAdd));
	assert.equal(plus.length, 3);
	assert.ok(plus.every(({ until }) => until === undefined || until >= 7));
	const locked = dots(combineIcons(all.IconTrafficLight, signs.find(({ name }) => name === 'lock')));
	assert.equal(locked[0].until, undefined);
	assert.ok(locked.at(-1).until > 3 && locked.at(-1).until < 7);
	assert.match(toSvg({ name: 'dot', nodes: [locked.at(-1)] }), /opacity:clamp/);
	// The slash runs over the middle lamp.
	assert.equal(dots(combineIcons(all.IconTrafficLight, IconOff)).length, 2);
});

test('the slash has its gap on one side, so a piece on the other stays joined to it', () => {
	const points = (width) => corners(combineIcons(IconBell, IconOff).nodes[0].cut, width);
	// What the cut leaves out lies between the slash, where x + y is 72, and the far side of the gap.
	for (const width of [3, 5, 8]) {
		const sums = points(width).filter(([x, y]) => Math.abs(x) <= 216 && Math.abs(y) <= 216).map(([x, y]) => Math.round((x + y) * 100) / 100);
		assert.ok(sums.includes(72));
		assert.ok(sums.every((sum) => sum >= 72 || sum < 0 || sum > 140), `${sums}`);
	}
});

test('a drawing that runs along the slash gets the other one', () => {
	const slash = (icon) => combineIcons(icon, IconOff).nodes.at(-1).geometry.x1;
	for (const icon of [IconFile, all.IconRuler, all.IconScrewdriver, all.IconStairs]) assert.equal(slash(icon), '10', icon.name);
	assert.equal(slash(IconFolder), '62');
});

test('the sign can go to any corner, and some bases have their own', () => {
	const centre = (icon) => JSON.stringify(icon.nodes.at(-1).geometry);
	assert.notEqual(centre(combineIcons(IconFolder, IconAdd, { at: 'top-left' })), centre(combineIcons(IconFolder, IconAdd)));
	assert.equal(centre(combineIcons(IconBell, IconAdd)), centre(combineIcons(IconBell, IconAdd, { at: 'top-right' })));
	assert.notEqual(centre(combineIcons(IconCamera, IconAdd)), centre(combineIcons(IconFolder, IconAdd)));
});

test('a house keeps its door and a wallet its clasp beside a sign', () => {
	for (const icon of [all.IconHome, all.IconWallet]) {
		assert.equal(combineIcons(icon, IconAdd).nodes.length, icon.nodes.length + IconAdd.nodes.length, icon.name);
	}
});

test('off draws one slash over the icon', () => {
	const icon = combineIcons(IconBell, IconOff);
	assert.equal(icon.name, 'bell-off');
	assert.deepEqual(icon.nodes.at(-1), IconOff.nodes[0]);
	// The folded corner of a file is at the top right, so its slash runs the other way.
	assert.deepEqual(combineIcons(IconFile, IconOff).nodes.at(-1).geometry, { x1: '10', y1: '10', x2: '62', y2: '62' });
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
		lines: html.match(/ (?:x1|y1|x2|y2|d|points)="[^"]*"/g),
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
	assert.deepEqual([...code.matchAll(/name:"([a-z-]+)",(?:own:"[a-z-]+",)?(?:sign:\{[^{}]*\},)?nodes/g)].map(([, name]) => name).sort(), ['add', 'folder', 'off']);
	console.log(`combine bytes: ${code.length - without.length}`);
	assert.ok(code.length - without.length < 6000, `combine adds ${code.length - without.length} bytes`);
	const single = await bundle("export { IconBell } from 'vue-open-icon/icons/bell';", ['vue']);
	assert.doesNotMatch(single, /polygon|view-box/);
});

// The places Sil accepted, each as the left and top of the plus, its width, the slash, and what is left out (-) or never cut (+).
const APPROVED = {
	'folder': '48,48 18 /',
	'file': '48,48 18 \\',
	'file-text': '48,48 18 \\',
	'bell': '48,6 18 /',
	'user': '51.8,48.8 16.2 /',
	'users': '46.8,49.8 16.2 /',
	'calendar': '48,48 18 /',
	'mail': '51.8,51.8 16.2 /',
	'shopping-cart': '51.24,4 14.76 /',
	'cloud': '48,48 18 /',
	'lock': '49.8,51.8 16.2 /',
	'home': '6,48 18 /',
	'camera': '53.24,53.24 14.76 / +2',
	'trash': '51.24,53.24 14.76 / -2',
	'wallet': '6,48 18 /',
	'credit-card': '48,48 18 /',
	'clipboard': '48,48 18 /',
	'database': '48,48 18 /',
	'shield': '48,48 18 /',
	'phone': '48,6 18 /',
	'speech-bubble': '48,48 18 /',
	'clock': '48.24,51.24 14.76 /',
	'map-marker': '48,48 18 /',
	'tag': '48,48 18 /',
	'bookmark': '48,48 18 /',
	'package': '48,48 18 /',
	'printer': '48,48 18 /',
	'smartphone': '48,48 18 /',
	'desktop': '48,48 18 /',
	'image': '48,48 18 /',
	'microphone': '53.24,53.24 14.76 /',
	'wifi': '51.8,49.8 16.2 /',
	'heart': '45,42 18 /',
	'traffic-light': '48,48 18 /',
	'router': '48,48 18 /',
	'piggy-bank': '48,48 18 /',
	'cash-register': '48,48 18 /',
	'chart-bar': '48,48 18 /',
	'rss': '48,48 18 /',
	'nfc': '4,53.24 14.76 /',
	'dumbbell': '48,48 18 /',
	'glasses': '48,48 18 /',
	'school': '48,48 18 /',
	'kanban': '48,48 18 /',
};

test('the approved bases keep their places', () => {
	for (const [name, expected] of Object.entries(APPROVED)) {
		const base = all[`Icon${name.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join('')}`];
		const [upright, level] = combineIcons(base, IconAdd).nodes.slice(-2).map(({ geometry }) => geometry);
		const slash = combineIcons(base, IconOff).nodes.at(-1).geometry.x1 === '10' ? '\\' : '/';
		const drop = base.nodes.filter((node) => node.drop).length;
		const whole = base.nodes.filter((node) => node.whole).length;
		const found = `${Number(level.x1)},${Number(upright.y1)} ${Math.round((level.x2 - level.x1) * 1000) / 1000} ${slash}${drop ? ` -${drop}` : ''}${whole ? ` +${whole}` : ''}`;
		assert.equal(found, expected, name);
	}
});

test('a sign in the middle sits in the open area and leaves the base whole', () => {
	const icon = combineIcons(IconFile, IconAdd, { at: 'middle' });
	assert.ok(icon.nodes.every(({ cut }) => !cut));
	assert.equal(icon.nodes.length, IconFile.nodes.length + IconAdd.nodes.length);
	assert.deepEqual(icon.nodes.at(-1).geometry, { x1: '27', y1: '45', x2: '45', y2: '45' });
	assert.throws(() => combineIcons(all.IconMenu, IconAdd, { at: 'middle' }), /no open area/);
});

test('a sign in the middle is drawn in lines of the line colour, without what the base leaves out', () => {
	for (const sign of signs.filter((sign) => sign !== IconOff)) {
		const nodes = combineIcons(IconFolder, sign, { at: 'middle' }).nodes.slice(IconFolder.nodes.filter(({ inner }) => !inner).length);
		assert.ok(nodes.every(({ stroke, fill }) => (stroke ? stroke === 'line' && (!fill || fill === 'line') : fill === 'line')), sign.name);
	}
	// The line across a folder goes in the middle, and only there.
	const across = (options) => combineIcons(IconFolder, IconAdd, options).nodes.filter(({ tag, stroke }) => tag === 'line' && stroke === 'accent').length;
	assert.deepEqual([across(), across({ at: 'middle' })], [1, 0]);
});

test('every retired drawing is a ready-made combination, under its old name', async () => {
	const ready = JSON.parse(await readFile(new URL('../../catalog/combined.json', import.meta.url), 'utf8'));
	const camel = (name) => `Icon${name.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join('')}`;
	const index = await import('open-icon/combined');
	assert.deepEqual(Object.keys(index).sort(), Object.keys(ready).map(camel).sort());
	for (const [name, [base, sign, at]] of Object.entries(ready)) {
		const part = (id) => ({ off: IconOff, exclamation: IconExclamation })[id] ?? all[camel(id)];
		assert.equal(all[camel(name)], undefined, name);
		assert.deepEqual(index[camel(name)], combineIcons(part(base), part(sign), { at, name }), name);
	}
	for (const pack of ['vue-open-icon', 'react-open-icon']) {
		const one = await bundle(`export { IconFileAdd } from '${pack}/combined/file-add';`, ['vue', 'react']);
		const from = await bundle(`export { IconFileAdd } from '${pack}/combined';`, ['vue', 'react']);
		// One import brings one base and one sign, from the index too.
		for (const code of [one, from]) {
			assert.deepEqual([...code.matchAll(/name:"([a-z-]+)",(?:own:"[a-z-]+",)?(?:sign:\{[^{}]*\},)?nodes/g)].map(([, name]) => name).filter((name) => name !== 'off').sort(), ['add', 'file'], pack);
		}
	}
});

test('the movement of a combination is that of its sign, ready-made or not', async () => {
	const moving = (icon) => toSvg(icon, { motion: 'own' }).match(/data-motion="([^"]+)"/)[1];
	assert.equal(moving(combineIcons(IconFile, all.IconHeart, { at: 'middle' })), 'beat');
	assert.equal(moving(combineIcons(IconBell, IconAdd)), 'pop');
	assert.equal(moving(combineIcons(IconBell, IconOff)), 'pulse');
	const ready = await import('open-icon/combined');
	assert.equal(moving(ready.IconFileHeart), 'beat');
	assert.equal(moving(ready.IconFolderXCorner), 'shake');
	assert.equal(moving(ready.IconNoteEye), 'blink');
	assert.equal(moving(ready.IconPackageOut), 'nudge-up');
	assert.equal(moving(ready.IconButtonInfo), 'pulse');
});
