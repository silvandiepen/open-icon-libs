// Works out where a sign goes on an icon, from its drawing, for `open-icon/combine`.
// A record can say it itself in its `sign` field; then nothing is worked out.
import { prepare } from './faults.mjs';

/** Clear space around a sign at the default width, as `combine.ts` keeps it. */
const GAP = 5.25;
/** The places tried: distance of the sign's outer corner from the edge, and half the size of a typical sign. */
const SIZES = [{ edge: 6, half: 6.5 }, { edge: 4, half: 5.3, scale: 0.82 }];
/** What a corner costs before the drawing is looked at: signs stay bottom right unless that is clearly worse. */
const CORNERS = { 'bottom-right': 0, 'top-right': 5, 'bottom-left': 6, 'top-left': 11 };
const SMALLER = 3;
/** A piece of a line shorter than this is a crumb. */
const CRUMB = 7;
/** What the standard place has to lose by before another is taken. */
const MARGIN = 5;
/** A sign in the middle needs at least this much room from its centre, and never takes more. */
const ROOM = [8, 12];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const length = (a) => Math.hypot(a[0], a[1]);

/** Points about one unit apart along a polyline, each with the direction of the line there. */
const resample = (points) => points.slice(1).flatMap((next, index) => {
	const line = sub(next, points[index]);
	const size = length(line);
	if (!size) return [];
	const count = Math.max(1, Math.round(size));
	const direction = [line[0] / size, line[1] / size];
	return Array.from({ length: count }, (_, step) => ({
		at: [points[index][0] + (line[0] * (step + 0.5)) / count, points[index][1] + (line[1] * (step + 0.5)) / count],
		size: size / count,
		direction,
	}));
});

/** The lines of the drawing at the default width, each with the node it belongs to. */
export const lines = (nodes) => nodes.flatMap((node, index) => {
	if (!node.stroke || (node.from ?? 0) > 5 || (node.until ?? Infinity) <= 5) return [];
	return prepare(node).paths.map((path) => ({
		index,
		closed: path.closed,
		dot: path.dot,
		samples: path.dot ? [] : path.segments.flatMap(({ points }) => resample(points)),
	}));
});

const total = (samples) => samples.reduce((sum, { size }) => sum + size, 0);

/** The visible stretches of one line, as their lengths. A closed line that starts and ends visible is one. */
const stretches = ({ samples, closed }, hidden) => {
	const result = [];
	let open = false;
	for (const sample of samples) {
		if (hidden(sample.at)) {
			open = false;
		} else {
			if (!open) result.push(0);
			result[result.length - 1] += sample.size;
			open = true;
		}
	}
	if (closed && result.length > 1 && !hidden(samples[0].at) && !hidden(samples.at(-1).at)) result[0] += result.pop();
	return result;
};

/** Whether a point is under the cut of a sign in a corner: its box plus the clear space, rounded. */
const covered = (corner, { edge, half }) => ([x, y]) => {
	const u = corner.endsWith('right') ? x : 72 - x;
	const v = corner.startsWith('bottom') ? y : 72 - y;
	const start = 72 - edge - 2 * half;
	return Math.hypot(Math.max(0, start - u), Math.max(0, start - v)) <= GAP;
};

/** How much of the drawing one place costs. */
const cost = (drawing, hidden) => {
	const all = drawing.reduce((sum, line) => sum + total(line.samples), 0) || 1;
	let lost = 0;
	let harm = 0;
	for (const line of drawing) {
		if (line.dot) {
			if (hidden(line.dot)) harm += 4;
			continue;
		}
		const size = total(line.samples);
		const left = stretches(line, hidden);
		const visible = left.reduce((sum, value) => sum + value, 0);
		lost += size - visible;
		// A shape that is mostly gone no longer says what it did.
		if (size && visible < size * 0.5) harm += 10;
		if (visible < size) harm += 5 * left.filter((value) => value < CRUMB).length;
		// A cut that runs along a line leaves a sliver of it.
		harm += line.samples.filter(({ at, direction }) => {
			if (hidden(at)) return false;
			const [dx, dy] = direction;
			return (Math.abs(dx) > 0.94 && (hidden([at[0], at[1] + 3]) || hidden([at[0], at[1] - 3])))
				|| (Math.abs(dy) > 0.94 && (hidden([at[0] + 3, at[1]]) || hidden([at[0] - 3, at[1]])));
		}).length * 0.5;
	}
	return (lost / all) * 140 + harm;
};

/** How far a drawing is stretched along the slash: the correlation of its x and y, -1 for the line of the slash itself. */
const lean = (drawing) => {
	const points = drawing.flatMap(({ dot, samples }) => (dot ? [dot] : samples.map(({ at }) => at)));
	const [mx, my] = [0, 1].map((index) => points.reduce((sum, point) => sum + point[index], 0) / points.length);
	const [xx, yy, xy] = points.reduce(([a, b, c], [x, y]) => [a + (x - mx) ** 2, b + (y - my) ** 2, c + (x - mx) * (y - my)], [0, 0, 0]);
	return xy / Math.sqrt(xx * yy) || 0;
};

/** How much line lies along a slash and under it, where it can't be told from the slash. */
const along = (drawing, down) => drawing.reduce((sum, { samples }) => sum + total(samples.filter(({ at: [x, y], direction: [dx, dy] }) => {
	const away = Math.abs(down ? x - y : x + y - 72) / Math.SQRT2;
	return away < 7 && Math.abs(dx * Math.SQRT1_2 + (down ? 1 : -1) * dy * Math.SQRT1_2) > 0.93;
})), 0);

/** The placement a drawing asks for, or `undefined` for the standard one, and the shapes it would leave in crumbs. */
export const placeSign = (nodes) => {
	const drawing = lines(nodes);
	const places = Object.entries(CORNERS).flatMap(([at, corner]) => SIZES.map((size) => ({
		at,
		size,
		cost: cost(drawing, covered(at, size)) + corner + (size.scale ? SMALLER : 0),
	})));
	const usual = places[0];
	const cheapest = places.reduce((best, next) => (next.cost < best.cost ? next : best));
	const best = cheapest.cost < usual.cost - MARGIN ? cheapest : usual;
	const { at, size } = best;

	const hidden = covered(at, size);
	const left = new Map();
	for (const line of drawing) {
		if (line.dot) continue;
		const visible = stretches(line, hidden).reduce((sum, value) => sum + value, 0);
		const [before, after] = left.get(line.index) ?? [0, 0];
		left.set(line.index, [before + total(line.samples), after + visible]);
	}
	const drop = [...left].filter(([, [before, after]]) => after > 0 && after < CRUMB && after < before * 0.5).map(([index]) => index);

	const [up, down] = [along(drawing, false), along(drawing, true)];
	const sign = {
		...(at === 'bottom-right' ? {} : { at }),
		...(size.scale ? {
			scale: size.scale,
			edge: [at.endsWith('right') ? 72 - size.edge : size.edge, at.startsWith('bottom') ? 72 - size.edge : size.edge],
		} : {}),
		...((up >= 14 && up > down + 10) || lean(drawing) < -0.36 ? { slash: 'down' } : {}),
	};
	return { sign: Object.keys(sign).length ? sign : undefined, drop };
};

/**
 * The largest open square inside a drawing, as `[x, y, half its size]`, or `undefined` where there is no room.
 * Inside means that lines lie on all four sides.
 */
export const openArea = (nodes) => {
	const drawing = lines(nodes);
	// A sign on a solid shape can't be seen.
	const solid = nodes.filter(({ fill }) => fill === 'line' || fill === 'accent').map((node) => {
		const points = lines([{ ...node, stroke: 'line' }]).flatMap(({ dot, samples }) => (dot ? [dot] : samples.map(({ at }) => at)));
		return [0, 1].map((axis) => [Math.min(...points.map((point) => point[axis])), Math.max(...points.map((point) => point[axis]))]);
	}).filter(([[left]]) => Number.isFinite(left));
	const points = drawing.flatMap(({ dot, samples }) => (dot ? [dot] : samples.map(({ at }) => at)));
	let best;
	for (let y = 18; y <= 54; y += 1.5) {
		for (let x = 18; x <= 54; x += 1.5) {
			// The lines of both, at the default width, and a little air stay free around the square.
			const room = Math.min(ROOM[1], Math.floor((Math.min(...points.map(([u, v]) => Math.max(Math.abs(u - x), Math.abs(v - y)))) - 4.5) * 2) / 2);
			const off = Math.hypot(x - 36, y - 36);
			if (room < ROOM[0] || (best && (room < best.room || (room === best.room && off >= best.off)))) continue;
			const inside = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) =>
				points.some(([u, v]) => (u - x) * dx + (v - y) * dy > 0 && Math.abs((u - x) * dy - (v - y) * dx) <= 1.5));
			const covered = solid.some(([[left, right], [top, bottom]]) => left < x + room && right > x - room && top < y + room && bottom > y - room);
			if (inside && !covered) best = { x, y, room, off };
		}
	}
	return best && [best.x, best.y, best.room];
};

const matches = ({ tag, stroke, over }) => ({ tag: ownTag, stroke: ownStroke, geometry }) =>
	(!tag || tag === ownTag) && (!stroke || stroke === ownStroke) && (over === undefined || Number(geometry.x ?? geometry.x1) > over);

/** Gives a record the placement its combined icons use: its own `sign` field, or one worked out here. */
export const withPlacement = (record) => {
	const { sign: own, nodes, ...rest } = record;
	const flag = (test, key) => (node, index) => (test(node, index) ? { ...node, [key]: true } : node);
	// The open area is worked out unless the record says it, whatever else the record says.
	const { middleOmit = [], middle: set, ...given } = own ?? {};
	const select = (list, selectors, key) => selectors.reduce((marked, selector) => {
		if (!marked.some(matches(selector))) throw new Error(`${record.name}: nothing matches ${JSON.stringify(selector)} in sign`);
		return marked.map(flag(matches(selector), key));
	}, list);
	// Shapes left out for a sign in the middle are not in its way.
	const inner = select(nodes, middleOmit, 'inner');
	const middle = set ?? openArea(inner.filter((node) => !node.inner));
	const result = (sign, marked) => {
		const all = { ...sign, ...(middle ? { middle } : {}) };
		return { ...rest, ...(Object.keys(all).length ? { sign: all } : {}), nodes: marked };
	};
	// A record that only says something about the middle or the slash leaves the corner to be worked out. `{}` does not.
	const keys = Object.keys(own ?? {});
	if (!own || (keys.length && keys.every((key) => ['middle', 'middleOmit', 'slash'].includes(key)))) {
		const { sign, drop } = placeSign(nodes);
		return result({ ...sign, ...given }, inner.map(flag((_, index) => drop.includes(index), 'drop')));
	}
	const { omit = [], whole, ...sign } = given;
	return result(sign, select(select(inner, omit, 'drop'), whole ? [whole] : [], 'whole'));
};
