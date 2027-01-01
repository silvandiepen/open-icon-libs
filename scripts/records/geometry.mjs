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

/** Returns the nodes of one shape: a fill, a stroke, or both in drawing order. */
const paint = (tag, geometry, style, { part, max, from, until }, fail) => {
	const nodes = [];
	const add = (roles) => nodes.push({
		tag,
		geometry,
		...roles,
		...(max !== undefined && roles.stroke ? { max } : {}),
		...(from === undefined ? {} : { from }),
		...(until === undefined ? {} : { until }),
		...(part ? { part } : {}),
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
		const { id, style = '', 'data-part': part = parent.part, 'data-max': max, 'data-from': from, 'data-until': until, ...rest } = attributes;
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
			geometry[key] = value.replace(/\s+/g, ' ').trim();
		}
		nodes.push(...paint(tag, geometry, merged, { part, ...limits }, fail));
	});
	parser.on('closetag', () => stack.pop());
	parser.write(svg).close();
	if (!nodes.length) fail('the icon draws nothing');
	return nodes;
};
