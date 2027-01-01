import type { IconData, IconNode } from './icon.model.js';

export type SignCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface CombineOptions {
	/** Corner of the base that the sign sits on. Defaults to what looks best on that base. Ignored by `IconOff`. */
	at?: SignCorner;
}

/** A point or a length that grows with the line width: `[fixed, per unit of width]`. */
type Linear = [number, number];
type Point = [Linear, Linear];

const WIDTH = 'var(--icon-stroke-width, 5)';
/** Room left between the base and the painted edge of the sign: this plus 0.6 of the line width. */
const GAP = 2;
const GAP_PER_WIDTH = 0.4;
/** Far outside the drawing. */
const FAR = 144;

/**
 * Signs that stay readable when small, as `[scale, centre x, centre y, half width, half height, outline]` of the
 * library drawing. An outline sign is closed, so half a line sticks out on every side.
 */
const SIGNS: Record<string, [number, number, number, number, number, 0 | 1]> = {
	add: [0.5, 36, 36, 9, 9, 0],
	minus: [0.5, 36, 36, 9, 9, 0],
	close: [0.65, 36, 36, 9, 9, 0],
	check: [0.6, 38.25, 33.75, 10, 10, 0],
	// Narrow signs claim more width, or their upright line reads as a piece of the base's side.
	'arrow-up': [0.55, 36, 36, 12, 12.375, 0],
	'arrow-down': [0.55, 36, 36, 12, 12.375, 0],
	heart: [0.55, 36, 36, 12, 10, 1],
	star: [0.52, 36, 36, 11.75, 11.25, 1],
	lock: [0.45, 36, 36, 9.25, 11.25, 1],
	search: [0.6, 36, 36, 11, 11, 1],
	edit: [0.6, 36, 36, 11, 11, 1],
	help: [0.65, 36, 38.25, 12, 10.25, 1],
	exclamation: [0.65, 36, 38.25, 12, 10.25, 0],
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
	nodes: [{ tag: 'line', geometry: { x1: '60', y1: '12', x2: '12', y2: '60' }, stroke: 'line' }],
};

/** Bases where the standard place, bottom right with the sign's outside at 66, looks bad. */
const BASES: Record<string, { at?: SignCorner; scale?: number; edge?: Partial<Record<SignCorner, [number, number]>>; mirror?: boolean }> = {
	// The clapper is at the bottom, as are the cart's wheels.
	bell: { at: 'top-right' },
	// Smaller and higher, so the cut stays above the bottom of the basket.
	'shopping-cart': { at: 'top-right', scale: 0.85, edge: { 'top-right': [66, 5] } },
	// Lower, so the cut doesn't run along the shoulder.
	user: { edge: { 'bottom-right': [68, 68] } },
	// Smaller and further out, so the cut misses the lens.
	camera: { scale: 0.8, edge: { 'bottom-right': [67, 67] } },
	// A slash from the top left leaves the folded corner whole.
	file: { mirror: true },
	'file-text': { mirror: true },
};

const placeOf = ({ name }: IconData) => (Object.hasOwn(BASES, name) ? BASES[name] : undefined);

const round = (value: number): number => Math.round(value * 1000) / 1000 || 0;

const length = ([fixed, factor]: Linear): string =>
	factor ? `calc(${round(fixed)}px ${factor < 0 ? '-' : '+'} ${WIDTH} * ${round(Math.abs(factor))}px)` : `${round(fixed)}px`;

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
	const corners = points.map(([[x, dx], [y, dy]]) => [
		length([(d * (x - e) - c * (y - f)) / det, (d * dx - c * dy) / det]),
		length([(a * (y - f) - b * (x - e)) / det, (a * dy - b * dx) / det]),
	].join(' '));
	return `polygon(${corners.join(', ')}) view-box`;
};

/** Cuts the base. Parts stop moving, or the cut would move with them. */
const cutBase = (base: IconData, points: Point[], covered: (x: number, y: number, radius: number) => boolean): IconNode[] =>
	base.nodes
		// Half a dot looks like a mistake, so a dot that touches the cut goes.
		.filter(({ dot, geometry, width = 1 }) => !dot || !covered(Number(geometry.x1), Number(geometry.y1), 3.5 * width))
		.map(({ part: _, ...node }) => ({ ...node, cut: clip(points, node.geometry.transform) }));

/** Crosses an icon out with a slash, such as `bell-off`. */
const crossOut = (base: IconData): IconData => {
	const mirror = placeOf(base)?.mirror ?? false;
	const flip = (x: number): number => (mirror ? 72 - x : x);
	// The slash runs from the top right to the bottom left, where x + y is 72. Mirrored bases swap left and right.
	const reach: Linear = [GAP * Math.SQRT2, (GAP_PER_WIDTH + 0.5) * Math.SQRT2];
	const low: Linear = [72 - reach[0], -reach[1]];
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
	const covered = (x: number, y: number, radius: number): boolean => Math.abs(flip(x) + y - 72) < reach[0] + reach[1] * 7 + radius;
	const slash: IconNode = mirror
		? { ...IconOff.nodes[0], geometry: { x1: '12', y1: '12', x2: '60', y2: '60' } }
		: IconOff.nodes[0];
	return { name: `${base.name}-off`, nodes: [...cutBase(base, shown, covered), slash] };
};

/**
 * Puts a sign on a corner of a base icon and cuts the base around it. The result is a normal icon,
 * named after both, such as `folder-add`. With `IconOff` the sign is a slash across the whole base.
 */
export const combineIcons = (base: IconData, sign: IconData, { at }: CombineOptions = {}): IconData => {
	if (sign.name === 'off') return crossOut(base);
	const spec = Object.hasOwn(SIGNS, sign.name) ? SIGNS[sign.name] : undefined;
	if (!spec) {
		throw new Error(`"${sign.name}" can't be used as a sign: it does not stay readable that small. Use one of ${SIGN_NAMES.join(', ')}.`);
	}
	const place = placeOf(base);
	const smaller = place?.scale ?? 1;
	const [, x, y, , , outline] = spec;
	const [scale, halfWidth, halfHeight] = [spec[0], spec[3], spec[4]].map((value) => value * smaller);
	const corner = at ?? place?.at ?? 'bottom-right';
	const right = corner.endsWith('right') ? 1 : -1;
	const down = corner.startsWith('bottom') ? 1 : -1;
	const [edgeX, edgeY] = place?.edge?.[corner] ?? [36 + right * 30, 36 + down * 30];
	const cx = edgeX - right * halfWidth;
	const cy = edgeY - down * halfHeight;

	// Worked out for the bottom right corner and mirrored for the others.
	const pad = GAP;
	// A closed sign has half a line on every side; an open one only sticks out where a cap does.
	const factor = GAP_PER_WIDTH + (outline ? 0.5 : 0.25);
	const cutX: Linear = [cx - right * (halfWidth + pad), -right * factor];
	const cutY: Linear = [cy - down * (halfHeight + pad), -down * factor];
	const farX: Linear = [36 - right * FAR, 0];
	const farY: Linear = [36 - down * FAR, 0];
	const endX: Linear = [36 + right * FAR, 0];
	const endY: Linear = [36 + down * FAR, 0];
	const points: Point[] = [[farX, farY], [endX, farY], [endX, cutY], [cutX, cutY], [cutX, endY], [farX, endY]];

	// Judged at a heavy width, so a dot never ends up half cut.
	const covered = (dotX: number, dotY: number, radius: number): boolean =>
		right * (dotX - cutX[0] - cutX[1] * 7) + radius > 0 && down * (dotY - cutY[0] - cutY[1] * 7) + radius > 0;

	const shift = `translate(${round(cx - x * scale)} ${round(cy - y * scale)}) scale(${scale})`;
	const seen = new Set<string>();
	const signNodes = sign.nodes
		.filter((node) => {
			// The pencil's inner line and doubled outline turn into a blob when small.
			const key = JSON.stringify(node);
			const kept = !seen.has(key) && !(sign.name === 'edit' && node.tag === 'line');
			seen.add(key);
			return kept;
		})
		.map(({ part: _, ...node }): IconNode => ({
			...node,
			geometry: { ...node.geometry, transform: node.geometry.transform ? `${shift} ${node.geometry.transform}` : shift },
			// The drawing is scaled down, so the line is scaled up to weigh the same as the base's.
			...(node.stroke ? { width: round((node.width ?? 1) / scale) } : {}),
		}));

	return { name: `${base.name}-${sign.name}`, nodes: [...cutBase(base, points, covered), ...signNodes] };
};
