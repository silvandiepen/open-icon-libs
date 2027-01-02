// Reads an Open Icon source SVG into plain nodes: what to draw, and which role each shape has.
import saxes from 'saxes';
import { roundSharpCorners } from './corners.mjs';

const SHAPES = {
	path: ['d'],
	line: ['x1', 'y1', 'x2', 'y2'],
	polyline: ['points'],
	polygon: ['points'],
	circle: ['cx', 'cy', 'r'],
	ellipse: ['cx', 'cy', 'rx', 'ry'],
	rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
};
const MAIN = new Set(['#000', '#000000', '#010101', '#231f20', 'black']);
const ACCENT = new Set(['#ed2024', '#ed1c24', '#ed1f24', '#ee1c4e', '#ed1e2b', '#ed1e27', '#ff0013', 'red']);
const SECOND = new Set(['#fff', '#ffffff', 'white']);
// Source width to a factor of the chosen width. 8 and 5 keep their 1.x size at the default of 5.
const WIDTHS = { 2: 0.5, 4: 1, 5: 1, 6: 1.5, 8: 1.6, 12: 3 };
const LIGHTS = new Set(['stop', 'wait', 'go']);
const STYLE = new Set(['fill', 'stroke', 'opacity', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray']);
const SLUG = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

const parseStyle = (value, fail) => {
	const style = {};
	for (const declaration of value.split(';')) {
		if (!declaration.trim()) continue;
		const [property, ...rest] = declaration.split(':');
		const name = property.trim();
		if (!STYLE.has(name) || !rest.length) fail(`style "${declaration.trim()}" is not supported`);
		style[name] = rest.join(':').trim();
	}
	return style;
};

/**
 * A dash pattern, if the shape has one. Flat dashes look the same at every width. Round and square caps
 * grow into the gaps, so such a line needs a data-max that keeps every gap open.
 */
const dashes = (value, { cap, width, max }, fail) => {
	if (value === undefined || value === 'none') return undefined;
	const lengths = value.split(/[\s,]+/).filter(Boolean).map(Number);
	if (!lengths.length || lengths.length % 2 || lengths.some((length) => !(length >= 0))) fail(`dash pattern "${value}" must be pairs of a dash and a gap`);
	const gaps = lengths.filter((_, index) => index % 2);
	if (gaps.includes(0)) fail(`dash pattern "${value}" has an empty gap`);
	if (cap === 'butt') {
		if (lengths.some((length, index) => !(index % 2) && length === 0)) fail('a zero-length dash with a butt cap is invisible');
	} else if (max === undefined || max * width >= Math.min(...gaps)) {
		fail(`dash pattern "${value}" closes up on a heavy line; add data-max below ${Math.min(...gaps) / width}`);
	}
	return lengths.join(' ');
};

const ARGUMENTS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7 };
/** Larger gaps are part of the drawing. */
const ROUNDING = 0.05;
const tidy = (value) => String(Math.round(value * 1000) / 1000);

/**
 * Drawing programs round every step, so an outline can end a hair from where it started. Closing it then
 * adds a tiny line with a direction of its own, which puts a wrong corner in the outline. This moves the
 * last point onto the first.
 */
export const closeOutline = (d) => {
	const edits = [];
	let [at, command, x, y, startX, startY, last] = [0, '', 0, 0, 0, 0, undefined];
	const read = (pattern) => {
		pattern.lastIndex = at;
		const match = pattern.exec(d);
		if (match) at = pattern.lastIndex;
		return match;
	};
	while (at < d.length) {
		const letter = read(/[\s,]*([a-zA-Z])/y);
		if (letter) command = letter[1];
		const kind = command.toLowerCase();
		const relative = command === kind;
		if (kind === 'z') {
			if (!letter) break;
			const [gapX, gapY] = [startX - x, startY - y];
			if (last && Math.hypot(gapX, gapY) > 1e-6 && Math.hypot(gapX, gapY) <= ROUNDING) {
				if (last.x && last.y) edits.push([last.x, gapX], [last.y, gapY]);
				else if (last.x && Math.abs(gapY) < 1e-6) edits.push([last.x, gapX]);
				else if (last.y && Math.abs(gapX) < 1e-6) edits.push([last.y, gapY]);
				else if (last.letter) {
					// A horizontal or vertical line can only end on the first point as a free one.
					const { start, end, value } = last.x ?? last.y;
					const [moved, still] = last.x ? [value + gapX, (last.relative ? 0 : y) + gapY] : [value + gapY, (last.relative ? 0 : x) + gapX];
					const points = last.x ? [moved, still] : [still, moved];
					edits.push([{ start: start - 1, end, text: `${last.relative ? 'l' : 'L'}${points.map(tidy).join(' ')}` }]);
				}
			}
			[x, y, last] = [startX, startY, undefined];
			continue;
		}
		const numbers = [];
		for (let index = 0; index < ARGUMENTS[kind]; index += 1) {
			// The two flags of an arc may be written without anything between them.
			const match = read(kind === 'a' && (index === 3 || index === 4) ? /[\s,]*([01])/y : /[\s,]*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/y);
			if (!match) return d;
			numbers.push({ value: Number(match[1]), start: at - match[1].length, end: at });
		}
		const endX = kind === 'v' ? undefined : numbers.at(kind === 'h' ? -1 : -2);
		const endY = kind === 'h' ? undefined : numbers.at(-1);
		if (endX) x = relative ? x + endX.value : endX.value;
		if (endY) y = relative ? y + endY.value : endY.value;
		last = { x: endX, y: endY, relative, letter: letter !== null && d[numbers[0].start - 1] === command };
		if (kind === 'm') {
			[startX, startY, last] = [x, y, undefined];
			command = relative ? 'l' : 'L';
		}
	}
	let closed = d;
	for (const [{ value, start, end, text }, gap] of edits.sort(([a], [b]) => b.start - a.start)) {
		const moved = text ?? tidy(value + gap);
		const before = closed.slice(0, start);
		closed = `${before}${/[\d.]$/.test(before) && /^[\d.]/.test(moved) ? ' ' : ''}${moved}${closed.slice(end)}`;
	}
	return closed;
};

/**
 * A clock hand is a line from the middle of the dial. This turns its name into the CSS that puts it at
 * `--icon-hour` and `--icon-minute`; without them it stays where it is drawn.
 */
const setHands = (nodes, fail) => {
	const hands = nodes.filter(({ hand }) => hand);
	if (!hands.length) return nodes;
	/** Degrees clockwise from twelve, as drawn. */
	const drawn = ({ geometry: { x1, y1, x2, y2 } }) => ((Math.atan2(x2 - x1, y1 - y2) * 180) / Math.PI + 360) % 360;
	const round = (value) => Math.round(value * 1e5) / 1e5;
	const minute = hands.find(({ hand }) => hand === 'minute') ?? fail('a clock with hands needs a minute hand');
	const minutes = round(drawn(minute) / 6);
	return nodes.map((node) => {
		if (!node.hand) return node;
		const angle = round(drawn(node));
		const turn =
			node.hand === 'minute'
				? `var(--icon-minute, ${minutes}) * 6deg`
				: `var(--icon-hour, ${round((angle - minutes / 2) / 30)}) * 30deg + var(--icon-minute, ${minutes}) * 0.5deg`;
		return { ...node, hand: `rotate(calc(${turn} - ${angle}deg))` };
	});
};

/** Returns the nodes of one shape: a fill, a stroke, or both in drawing order. */
const paint = (tag, geometry, style, { part, hand, light, max, from, until }, fail) => {
	const nodes = [];
	const add = (roles) => nodes.push({
		tag,
		geometry,
		...roles,
		...(max !== undefined && roles.stroke ? { max } : {}),
		...(from === undefined ? {} : { from }),
		...(until === undefined ? {} : { until }),
		...(part ? { part } : {}),
		...(hand ? { hand } : {}),
		...(light && roles.stroke ? { light } : {}),
	});
	const fill = style.fill ?? 'black';
	const stroke = style.stroke ?? 'none';

	if (fill !== 'none' && tag !== 'line') {
		if (ACCENT.has(fill)) add({ fill: 'area' });
		else if (SECOND.has(fill)) add({ fill: 'second' });
		else if (MAIN.has(fill)) add({ fill: 'line' });
		else fail(`fill ${fill} has no role; use black, red or white`);
	}
	if (stroke !== 'none') {
		const role = MAIN.has(stroke) ? 'line' : ACCENT.has(stroke) ? 'accent' : fail(`stroke ${stroke} has no role; use black or red`);
		const width = WIDTHS[Number.parseFloat(style['stroke-width'] ?? '1')] ?? fail(`stroke width ${style['stroke-width'] ?? '(unset)'} is not supported`);
		const cap = style['stroke-linecap'] ?? 'butt';
		const join = style['stroke-linejoin'] ?? 'miter';
		if (!['butt', 'round', 'square'].includes(cap)) fail(`line cap ${cap} is not supported`);
		if (!['miter', 'round', 'bevel'].includes(join)) fail(`line join ${join} is not supported`);
		const dot = tag === 'line' && geometry.x1 === geometry.x2 && geometry.y1 === geometry.y2;
		if (dot && cap === 'butt') fail('a zero-length line with a butt cap is invisible');
		const dash = dashes(style['stroke-dasharray'], { cap, width, max }, fail);
		const sharp = style['stroke-linejoin'] === 'miter';
		add({
			stroke: role,
			...(width === 1 ? {} : { width }),
			...(cap === 'butt' ? {} : { cap }),
			...(join === 'miter' ? {} : { join }),
			...(dot ? { dot } : {}),
			...(dash ? { dash } : {}),
		});
		// `stroke-linejoin: miter` written out keeps the points of this shape sharp.
		if (!sharp) nodes.push(roundSharpCorners(nodes.pop()));
	}
	return nodes;
};

/** Parses a source SVG. Anything outside the drawing rules is an error that says what to change. */
export const parseSource = (svg, name) => {
	const fail = (message) => {
		throw new Error(`${name}: ${message}`);
	};
	const nodes = [];
	const stack = [];
	const parser = new saxes.SaxesParser();
	parser.on('error', (error) => fail(error.message));
	parser.on('doctype', () => fail('a doctype is not allowed'));
	parser.on('text', (text) => text.trim() && fail('text is not allowed'));
	parser.on('opentag', ({ name: tag, attributes }) => {
		const parent = stack.at(-1) ?? { style: {} };
		const { id, style = '', 'data-part': part = parent.part, 'data-max': max, 'data-from': from, 'data-until': until, 'data-hand': hand, 'data-light': light, ...rest } = attributes;
		const limits = { max: parent.max, from: parent.from, until: parent.until };
		for (const [key, value] of Object.entries({ max, from, until })) {
			if (value === undefined) continue;
			if (!/^\d+(?:\.\d+)?$/.test(value) || Number(value) <= 0) fail(`data-${key}="${value}" must be a line width above 0`);
			limits[key] = Number(value);
		}
		if (limits.from >= limits.until) fail(`data-from ${limits.from} must be lower than data-until ${limits.until}`);
		if (part !== undefined && !SLUG.test(part)) fail(`part "${part}" must be lowercase words with dashes`);
		const merged = { ...parent.style, ...parseStyle(style, fail) };
		stack.push({ style: merged, part, ...limits });

		if (tag === 'svg') {
			if (stack.length > 1) fail('a nested svg is not allowed');
			if (rest.viewBox !== '0 0 72 72') fail(`viewBox must be "0 0 72 72", found "${rest.viewBox}"`);
			const extra = Object.keys(rest).filter((key) => !['viewBox', 'xmlns', 'data-name'].includes(key));
			if (extra.length) fail(`attribute ${extra[0]} on svg is not supported`);
			return;
		}
		if (!stack.length || stack.length === 1) fail('the root element must be svg');
		if (tag === 'g') {
			if (Object.keys(rest).length) fail(`attribute ${Object.keys(rest)[0]} on a group is not supported`);
			return;
		}
		const allowed = SHAPES[tag] ?? fail(`<${tag}> is not supported`);
		const geometry = {};
		for (const [key, value] of Object.entries(rest)) {
			if (key === 'transform') {
				if (!/^(?:(?:translate|rotate|scale)\([-\d.,\s]+\)\s*)+$/.test(value)) fail(`transform "${value}" is not supported`);
			} else if (!allowed.includes(key)) fail(`attribute ${key} on <${tag}> is not supported`);
			else if (key === 'd' ? !/^[MmLlHhVvCcSsQqTtAaZz\d\s.,eE+-]+$/.test(value) : !/^[\d\s.,eE+-]+$/.test(value)) fail(`${key}="${value}" is not valid`);
			const text = value.replace(/\s+/g, ' ').trim();
			geometry[key] = key === 'd' ? closeOutline(text) : text;
		}
		if (hand !== undefined && (tag !== 'line' || (hand !== 'hour' && hand !== 'minute'))) fail(`data-hand="${hand}" must be "hour" or "minute" on a line from the middle of the dial`);
		if (light !== undefined && (!LIGHTS.has(light) || !ACCENT.has(merged.stroke))) fail(`data-light="${light}" must be "stop", "wait" or "go" on a red line`);
		nodes.push(...paint(tag, geometry, merged, { part, hand, light, ...limits }, fail));
	});
	parser.on('closetag', () => stack.pop());
	parser.write(svg).close();
	if (!nodes.length) fail('the icon draws nothing');
	return setHands(nodes, fail);
};
