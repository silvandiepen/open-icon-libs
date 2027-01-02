import type { IconData, IconNode, SignPlace } from './icon.model.js';

export type { SignCorner, SignPlace, SignPlacement } from './icon.model.js';

export interface CombineOptions {
	/** Where the sign sits. Defaults to the corner that looks best on that base; `middle` leaves the base whole. Ignored by `IconOff`. */
	at?: SignPlace;
	/** Name of the result. Defaults to both names, such as `folder-add`. */
	name?: string;
}

/** A length that grows with the line width: `[fixed, per unit of width, level line the cut stops at]`. */
type Linear = [number, number, ['min' | 'max', number]?];
type Point = [Linear, Linear];

const WIDTH = 'var(--icon-stroke-width, 5)';
/** Room left between the base and the painted edge of the sign: this plus 0.6 of the line width. */
const GAP = 2;
const GAP_PER_WIDTH = 0.4;
/** Where the line of a closed or narrow sign stops growing, so its openings stay open. */
const SIGN_MAX = 6;
/** Far outside the drawing. */
const FAR = 144;

/** A corner of a sign's outline, as `[x, y, radius]` from its middle. */
type Round = [number, number, number];

/**
 * Signs that stay readable when small, as `[scale, centre x, centre y, half width, half height, outline]` of the
 * library drawing. An outline sign is closed, so half a line sticks out on every side. The cut follows the
 * outline when there is one, and otherwise the sign's box, rounded.
 */
const SIGNS: Record<string, [number, number, number, number, number, 0 | 1, Round[]?]> = {
	add: [0.5, 36, 36, 9, 9, 0],
	minus: [0.5, 36, 36, 9, 9, 0],
	close: [0.65, 36, 36, 9, 9, 0],
	check: [0.52, 36, 37.5, 11.5, 7.5, 0],
	// Narrow signs claim more width, or their upright line reads as a piece of the base's side.
	'arrow-up': [0.55, 36, 36, 12, 12.375, 0],
	'arrow-down': [0.55, 36, 36, 12, 12.375, 0],
	heart: [0.55, 36, 36, 12, 10, 1, [[-5.5, -4, 6.5], [5.5, -4, 6.5], [0, 10, 0]]],
	star: [0.52, 36, 36, 11.75, 11.25, 1, [[0, -11, 0.5], [-11.5, -3.5, 0.5], [11.5, -3.5, 0.5], [-7.25, 11, 0.5], [7.25, 11, 0.5]]],
	lock: [0.45, 36, 36, 9.25, 11.25, 1, [[0, -4, 7], [-7, 1, 2], [7, 1, 2], [-7, 9, 2], [7, 9, 2]]],
	search: [0.6, 36, 36, 11, 11, 1, [[-2, -2, 8.75], [10.5, 10.5, 0]]],
	edit: [0.6, 36, 36, 11, 11, 1, [[-11, 11, 0], [-9.5, 4, 0], [6, -9.5, 2], [9.5, -6, 2], [-4, 9.5, 0]]],
	help: [0.65, 36, 38.25, 12, 10.25, 1],
	exclamation: [0.65, 36, 38.25, 12, 10.25, 0],
	info: [0.65, 33.75, 38.25, 12, 10.25, 0],
	eye: [0.6, 36, 36, 12, 8, 1, [[-12, 0, 0], [0, -6, 2.5], [0, 6, 2.5], [12, 0, 0]]],
	'eye-off': [0.55, 36, 36, 11, 10, 1, [[-11, 0, 0], [10, -10, 0], [0, 5, 2.5], [-10, 10, 0], [11, 0, 0]]],
	'heart-broken': [0.6, 36, 36, 13, 11, 1, [[-6, -4, 7], [6, -4, 7], [0, 11, 0]]],
	user: [0.55, 36, 38.25, 8.75, 11, 1, [[0, -6, 5], [-6, 4, 3], [6, 4, 3], [-6, 8, 2.5], [6, 8, 2.5]]],
	shield: [0.4, 36, 36, 9.75, 10.75, 1, [[-9, -6, 1], [0, -10, 1], [9, -6, 1], [-7, 4, 2], [7, 4, 2], [0, 10, 0]]],
};

/** What `motion="own"` does with a sign on a base. The others, and the slash, give the usual pulse. */
const MOTIONS: Record<string, IconData['own']> = {
	add: 'pop', check: 'pop', star: 'pop',
	heart: 'beat',
	close: 'shake', exclamation: 'shake', 'heart-broken': 'shake',
	edit: 'wiggle', help: 'wiggle', search: 'wiggle',
	eye: 'blink', 'eye-off': 'fade',
	minus: 'shrink',
	'arrow-up': 'nudge-up', 'arrow-down': 'nudge-down',
};

/** The names of the signs that `combineIcons` accepts. `off` is the slash, `IconOff`. */
export const SIGN_NAMES: readonly string[] = /*#__PURE__*/ [...Object.keys(SIGNS), 'off'];

/** The library has no exclamation mark of its own. */
export const IconExclamation: IconData = {
	name: 'exclamation',
	nodes: [
		{ tag: 'line', geometry: { x1: '36', y1: '22.5', x2: '36', y2: '43.5' }, stroke: 'line' },
		{ tag: 'line', geometry: { x1: '36', y1: '54', x2: '36', y2: '54' }, stroke: 'line', cap: 'round', dot: true },
	],
};

/** A slash across the whole icon, such as `bell-off`. */
export const IconOff: IconData = {
	name: 'off',
	// Long enough to cover the corner of a square drawing, which would otherwise stick out beside it.
	nodes: [{ tag: 'line', geometry: { x1: '62', y1: '10', x2: '10', y2: '62' }, stroke: 'line' }],
};

const round = (value: number): number => Math.round(value * 1000) / 1000 || 0;

const sum = (fixed: number, factor: number): string =>
	factor ? `calc(${round(fixed)}px ${factor < 0 ? '-' : '+'} ${WIDTH} * ${round(Math.abs(factor))}px)` : `${round(fixed)}px`;

const length = ([fixed, factor, limit]: Linear): string =>
	limit ? `${limit[0]}(${sum(fixed, factor)}, ${sum(limit[1], limit[0] === 'min' ? -0.5 : 0.5)})` : sum(fixed, factor);

/**
 * Moves and scales a shape in its own numbers, so a sign needs no `transform` that a stylesheet could override.
 * No sign has an arc, so the numbers of a path are all points or distances.
 */
const place = ({ tag, geometry }: IconNode, scale: number, dx: number, dy: number): Record<string, string> => {
	const x = (value: number): number => round(value * scale + dx);
	const y = (value: number): number => round(value * scale + dy);
	const size = (value: number): number => round(value * scale);
	const numbers = (text: string): number[] => (text.match(/-?(\d*\.\d+|\d+)(e-?\d+)?/g) ?? []).map(Number);
	if (tag === 'path') {
		let first = true;
		const d = geometry.d.replace(/([a-z])([^a-z]*)/gi, (_, command: string, list: string) => {
			const values = numbers(list);
			const upper = command.toUpperCase();
			const absolute = command === upper;
			const moved = values.map((value, index) => {
				// A path that starts with a small `m` still starts at an absolute point.
				if (!absolute && !(first && index < 2)) return size(value);
				return upper === 'V' || (upper !== 'H' && index % 2) ? y(value) : x(value);
			});
			first = false;
			return `${command}${moved.join(' ')}`;
		});
		return { d };
	}
	if (tag === 'polyline' || tag === 'polygon') {
		return { points: numbers(geometry.points).map((value, index) => (index % 2 ? y(value) : x(value))).join(' ') };
	}
	return Object.fromEntries(
		Object.entries(geometry).map(([key, value]) => [
			key,
			String(/^(x|x1|x2|cx)$/.test(key) ? x(Number(value)) : /^(y|y1|y2|cy)$/.test(key) ? y(Number(value)) : size(Number(value))),
		])
	);
};

/** A `transform` attribute as a matrix `[a, b, c, d, e, f]`. */
const matrix = (transform: string): number[] => {
	let result = [1, 0, 0, 1, 0, 0];
	for (const [, kind, list] of transform.matchAll(/(\w+)\(([^)]*)\)/g)) {
		const [first, second, third] = list.trim().split(/[\s,]+/).map(Number);
		const angle = (first * Math.PI) / 180;
		const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
		const next =
			kind === 'translate' ? [1, 0, 0, 1, first, second ?? 0]
			: kind === 'scale' ? [first, 0, 0, second ?? first, 0, 0]
			: [cos, sin, -sin, cos, (second ?? 0) * (1 - cos) + (third ?? 0) * sin, (third ?? 0) * (1 - cos) - (second ?? 0) * sin];
		const [a, b, c, d, e, f] = result;
		const [g, h, i, j, k, l] = next;
		result = [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
	}
	return result;
};

/** The CSS that keeps everything inside the polygon. It is read in the coordinates of the shape, before its transform. */
const clip = (points: Point[], transform?: string): string => {
	const [a, b, c, d, e, f] = matrix(transform ?? '');
	const det = a * d - b * c;
	const local = ([[x, dx], [y, dy]]: Point): Point => [
		[(d * (x - e) - c * (y - f)) / det, (d * dx - c * dy) / det],
		[(a * (y - f) - b * (x - e)) / det, (a * dy - b * dx) / det],
	];
	const corners = points.map((point) => (transform ? local(point) : point).map(length).join(' '));
	return `polygon(${corners.join(', ')}) view-box`;
};

/** The line width up to which a dot is clear of the cut and of the sign. It may lose a unit of its edge. */
type Clear = (x: number, y: number, size: number) => number;

/**
 * Cuts the base. Parts stop moving, or the cut would move with them. Half a dot looks like a mistake, so a dot
 * is only shown at the widths that leave it whole. In the base's own place, shapes it marks are left out or whole.
 */
const cutBase = (base: IconData, points: Point[], clear: Clear, usual: boolean): IconNode[] =>
	base.nodes.flatMap(({ part: _, drop, whole, inner, ...node }): IconNode[] => {
		if (usual && drop) return [];
		const { dot, geometry, width = 1, from = 0, until = Infinity } = node;
		const limit = dot ? Math.floor(clear(Number(geometry.x1), Number(geometry.y1), width / 2) * 2 + 1) / 2 : Infinity;
		// Gone at every width it would show at, or too thin to be worth keeping.
		if (limit <= Math.max(from, 3)) return [];
		// A shape the sign stays clear of is left whole: a cut that only grazes it leaves a sliver.
		// The cut of a clock hand would turn with it, so a cut hand stays where it is drawn.
		const { hand: _hand, ...still } = node;
		const kept = usual && whole ? node : { ...still, cut: clip(points, geometry.transform) };
		return [limit <= 8 && limit < until ? { ...kept, until: limit } : kept];
	});

/** Crosses an icon out with a slash, such as `bell-off`. */
const crossOut = (base: IconData, name = `${base.name}-off`): IconData => {
	const mirror = base.sign?.slash === 'down';
	const flip = (x: number): number => (mirror ? 72 - x : x);
	// The slash runs from the top right to the bottom left, where x + y is 72. Mirrored bases swap left and right.
	// The cut is on its lower side only: a piece above it stays joined to the slash, so no crumbs float.
	const reach: Linear = [GAP * Math.SQRT2, (GAP_PER_WIDTH + 0.5) * Math.SQRT2];
	const low: Linear = [72, 0];
	const high: Linear = [72 + reach[0], reach[1]];
	const at = (x: number, y: number): Point => [[x, 0], [y, 0]];
	const edge = (sum: Linear, x: number): Point => [[x, 0], [sum[0] - x, sum[1]]];
	const back = (sum: Linear, y: number): Point => [[sum[0] - y, sum[1]], [y, 0]];
	// Both halves in one polygon. The way from one to the other stays outside the drawing.
	const points: Point[] = [
		at(-FAR, -FAR), back(low, -FAR), edge(low, -FAR), at(-FAR, -FAR),
		at(-FAR * 2, FAR * 3), at(FAR * 2, FAR * 2), edge(high, FAR * 2), back(high, FAR * 2),
		at(FAR * 2, FAR * 2), at(-FAR * 2, FAR * 3),
	];
	const shown = mirror ? points.map(([[x, dx], y]): Point => [[72 - x, dx ? -dx : 0], y]) : points;
	// Above the slash a dot has to stay off the line, below it off the cut.
	const clear: Clear = (x, y, size) => {
		const side = (flip(x) + y - 72) / Math.SQRT2;
		return side < 0 ? (1 - side) / (0.5 + size) : (side - GAP + 1) / (GAP_PER_WIDTH + 0.5 + size);
	};
	const slash: IconNode = {
		...IconOff.nodes[0],
		geometry: { x1: String(flip(62)), y1: '10', x2: String(flip(10)), y2: '62' },
	};
	return { name, nodes: [...cutBase(base, shown, clear, false), slash] };
};

/**
 * A sign inside a base leaves it whole, but for the shapes the base marks. The sign is drawn in lines only, all
 * in the line colour: an accent or a second fill gets lost on the filled base.
 */
const inMiddle = (base: IconNode[], sign: IconNode[]): IconNode[] => [
	...base.flatMap(({ part: _, drop, whole, inner, ...node }) => (inner ? [] : [node])),
	...sign.flatMap((node): IconNode[] => {
		if (node.fill === 'line') return [node];
		const { fill: _, ...lines } = node;
		// A closed sign stops growing where the old drawings stopped, so it stays open at the heavy widths.
		return node.stroke ? [{ ...lines, stroke: 'line', ...(lines.max ? { max: 5 } : {}) }] : [];
	}),
];

/**
 * Puts a sign on a corner of a base icon and cuts the base around it. The result is a normal icon,
 * named after both, such as `folder-add`. With `IconOff` the sign is a slash across the whole base.
 */
export const combineIcons = (base: IconData, sign: IconData, { at, name }: CombineOptions = {}): IconData => {
	if (sign.name === 'off') return crossOut(base, name);
	const spec = Object.hasOwn(SIGNS, sign.name) ? SIGNS[sign.name] : undefined;
	if (!spec) {
		throw new Error(`"${sign.name}" can't be used as a sign: it does not stay readable that small. Use one of ${SIGN_NAMES.join(', ')}.`);
	}
	const own = base.sign ?? {};
	const middle = at === 'middle' ? own.middle : undefined;
	if (at === 'middle' && !middle) throw new Error(`"${base.name}" has no open area for a sign in the middle.`);
	const [, x, y, , , outline, shape] = spec;
	// The sizes of the signs fit an area of 12 units from its middle. Closed signs have more room there than in a corner.
	const smaller = middle ? Math.min(1, middle[2] / 12) * (outline ? 1.1 : 1) : own.scale ?? 1;
	const [scale, halfWidth, halfHeight] = [spec[0], spec[3], spec[4]].map((value) => value * smaller);
	const standard = own.at ?? 'bottom-right';
	const corner = at === undefined || at === 'middle' ? standard : at;
	const right = corner.endsWith('right') ? 1 : -1;
	const down = corner.startsWith('bottom') ? 1 : -1;
	const usual = corner === standard;
	const [edgeX, edgeY] = (usual && own.edge) || [36 + right * 30, 36 + down * 30];
	const cx = middle ? middle[0] : edgeX - right * halfWidth;
	const cy = middle ? middle[1] : edgeY - down * halfHeight;

	const limit: Linear[2] = own.level === undefined ? undefined : [down > 0 ? 'max' : 'min', own.level];
	// A closed sign has half a line on every side; an open one only sticks out where a cap does.
	const factor = GAP_PER_WIDTH + (outline ? 0.5 : 0.25);
	// Worked out as if the sign is in the bottom right corner, then mirrored.
	const outlineCorners: Round[] = shape
		? shape.map(([u, v, radius]) => [u * right * smaller, v * down * smaller, radius * smaller])
		: [[-halfWidth, -halfHeight, 0]];
	const edgePoints = [180, 202.5, 225, 247.5, 270].map((degrees): Point => {
		const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
		const reach = ([u, v, radius]: Round): number => u * cos + v * sin + radius;
		const [u, v, radius] = outlineCorners.reduce((best, next) => (reach(next) > reach(best) ? next : best));
		return [
			[cx + right * (u + (radius + GAP) * cos), right * factor * cos],
			[cy + down * (v + (radius + GAP) * sin), down * factor * sin, limit],
		];
	});
	const [leftEnd, topEnd] = [edgePoints[0], edgePoints[4]];
	const farX: Linear = [36 - right * FAR, 0];
	const farY: Linear = [36 - down * FAR, 0];
	const endX: Linear = [36 + right * FAR, 0];
	const endY: Linear = [36 + down * FAR, 0];
	const points: Point[] = [[farX, farY], [endX, farY], [endX, topEnd[1]], ...edgePoints.reverse(), [leftEnd[0], endY], [farX, endY]];

	// The distance from a dot to the sign's box, which the gap and the line have to fit in.
	const clear: Clear = (x, y, size) => {
		const dx = Math.max(0, right * (leftEnd[0][0] - x) + GAP);
		const dy = Math.max(0, down * (topEnd[1][0] - y) + GAP);
		return (Math.hypot(dx, dy) - GAP + 1) / (factor + size);
	};

	const seen = new Set<string>();
	const signNodes = sign.nodes
		.filter((node) => {
			// The pencil's inner line and doubled outline turn into a blob when small.
			const key = JSON.stringify(node);
			const kept = !seen.has(key) && !(sign.name === 'edit' && node.tag === 'line');
			seen.add(key);
			return kept;
		})
		.map(({ part: _, ...node }): IconNode => {
			if (node.geometry.transform) throw new Error(`"${sign.name}" can't be used as a sign: a shape of it has a transform.`);
			const capped = node.stroke && !node.dot && (outline || sign.name.startsWith('arrow'));
			// A ring this small closes up: the pupil of the eye is a filled dot.
			const pupil = sign.name === 'eye' && node.tag === 'circle';
			return {
				...(pupil ? { tag: node.tag, fill: 'line' as const } : node),
				geometry: place(pupil ? { ...node, geometry: { ...node.geometry, r: '5' } } : node, scale, cx - x * scale, cy - y * scale),
				...(capped && !pupil ? { max: Math.min(node.max ?? SIGN_MAX, SIGN_MAX) } : {}),
				// The eye's path can close with a hair of a segment, and a sharp join there shoots out.
				...(capped && !pupil && sign.name.startsWith('eye') ? { join: 'round' as const } : {}),
			};
		});

	return { name: name ?? `${base.name}-${sign.name}`, own: MOTIONS[sign.name], nodes: middle ? inMiddle(base.nodes, signNodes) : [...cutBase(base, points, clear, usual), ...signNodes] };
};
