// Finds what draws badly: slivers, corners that fold back, loose ends that meet and paint off the canvas.

/** Segments shorter than this are slivers: too short to be meant, long enough for a miter join to use. */
const SLIVER = 0.4;
/** A sliver that points this far away from its neighbour sticks out of the line. */
const SLIVER_TURN = 30;
/** A miter corner sharper than this is a spike, or is chopped off when it passes the miter limit. */
const FOLD = 20;
/** The widths the sharp corners and ends are looked at, and the width nothing may leave the canvas at. */
const WIDTHS = [3, 5, 8];
const WIDEST = 8;
const MITER_LIMIT = 10;
/** Less than this over the edge of the canvas can't be seen. */
const TOLERANCE = 0.25;
const PARAMETERS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const scale = (a, factor) => [a[0] * factor, a[1] * factor];
const length = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => scale(a, 1 / (length(a) || 1));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const degrees = (a, b) => (Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * 180) / Math.PI;

const tokens = (d) => {
	const commands = [];
	const letter = /\s*,?\s*([a-zA-Z])/y;
	const number = /\s*,?\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/iy;
	const flag = /\s*,?\s*([01])/y;
	const read = (pattern, from) => {
		pattern.lastIndex = from;
		return pattern.exec(d);
	};
	let at = 0;
	let command;
	while (at < d.length) {
		const found = read(letter, at);
		if (found) {
			command = found[1];
			at = letter.lastIndex;
		} else if (!d.slice(at).trim()) break;
		const key = command.toLowerCase();
		const values = [];
		for (let index = 0; index < PARAMETERS[key]; index += 1) {
			const pattern = key === 'a' && (index === 3 || index === 4) ? flag : number;
			const value = read(pattern, at);
			if (!value) throw new Error(`cannot read the path at "${d.slice(at, at + 20)}"`);
			values.push(Number(value[1]));
			at = pattern.lastIndex;
		}
		commands.push([command, values]);
		if (command === 'm') command = 'l';
		if (command === 'M') command = 'L';
	}
	return commands;
};

/** An elliptical arc as cubic curves, each at most a quarter turn. */
const arc = (start, [radiusX, radiusY, rotation, large, sweep], end) => {
	const angle = (rotation * Math.PI) / 180;
	const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	const half = scale(sub(start, end), 0.5);
	const x = cos * half[0] + sin * half[1];
	const y = -sin * half[0] + cos * half[1];
	let [rx, ry] = [Math.abs(radiusX), Math.abs(radiusY)];
	if (!rx || !ry) return [[start, end]];
	const over = (x * x) / (rx * rx) + (y * y) / (ry * ry);
	if (over > 1) [rx, ry] = [rx * Math.sqrt(over), ry * Math.sqrt(over)];
	const below = rx * rx * y * y + ry * ry * x * x;
	const factor = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - below) / below));
	const [cx, cy] = [(factor * rx * y) / ry, (-factor * ry * x) / rx];
	const middle = scale(add(start, end), 0.5);
	const centre = [cos * cx - sin * cy + middle[0], sin * cx + cos * cy + middle[1]];
	const first = Math.atan2((y - cy) / ry, (x - cx) / rx);
	let turn = Math.atan2((-y - cy) / ry, (-x - cx) / rx) - first;
	if (sweep && turn < 0) turn += 2 * Math.PI;
	if (!sweep && turn > 0) turn -= 2 * Math.PI;
	const count = Math.max(1, Math.ceil(Math.abs(turn) / (Math.PI / 2) - 1e-9));
	const step = turn / count;
	const handle = (4 / 3) * Math.tan(step / 4);
	const point = (t) => add(centre, [rx * cos * Math.cos(t) - ry * sin * Math.sin(t), rx * sin * Math.cos(t) + ry * cos * Math.sin(t)]);
	const slope = (t) => [-rx * cos * Math.sin(t) - ry * sin * Math.cos(t), -rx * sin * Math.sin(t) + ry * cos * Math.cos(t)];
	return Array.from({ length: count }, (_, index) => {
		const [from, to] = [first + step * index, first + step * (index + 1)];
		const a = index ? point(from) : start;
		const b = index === count - 1 ? end : point(to);
		return [a, add(a, scale(slope(from), handle)), sub(b, scale(slope(to), handle)), b];
	});
};

/**
 * The subpaths of path data. A segment is a straight line (2 points) or a cubic curve (4 points). A subpath
 * that goes nowhere has no segments, only the place of its dot.
 */
export const subpaths = (d) => {
	const result = [];
	let current;
	let point = [0, 0];
	let start = [0, 0];
	let cubic = null;
	let quadratic = null;
	const push = (segment) => {
		if (segment.some((other) => length(sub(other, segment[0])) > 1e-6)) current.segments.push(segment);
		else current.dot = segment[0];
	};
	const open = () => {
		current = { segments: [], closed: false };
		result.push(current);
	};
	for (const [command, values] of tokens(d)) {
		const key = command.toLowerCase();
		const origin = command === key ? point : [0, 0];
		const at = (index) => add([values[index], values[index + 1]], origin);
		let nextCubic = null;
		let nextQuadratic = null;
		if (key === 'm') {
			point = at(0);
			start = point;
			open();
		} else if (key === 'z') {
			push([point, start]);
			current.closed = true;
			point = start;
			open();
		} else {
			let end;
			if (key === 'l' || key === 'h' || key === 'v') {
				end = key === 'l' ? at(0) : key === 'h' ? [values[0] + origin[0], point[1]] : [point[0], values[0] + origin[1]];
				push([point, end]);
			} else if (key === 'c' || key === 's') {
				const first = key === 'c' ? at(0) : cubic ? sub(scale(point, 2), cubic) : point;
				const second = at(key === 'c' ? 2 : 0);
				end = at(key === 'c' ? 4 : 2);
				push([point, first, second, end]);
				nextCubic = second;
			} else if (key === 'q' || key === 't') {
				const control = key === 'q' ? at(0) : quadratic ? sub(scale(point, 2), quadratic) : point;
				end = at(key === 'q' ? 2 : 0);
				push([point, add(point, scale(sub(control, point), 2 / 3)), add(end, scale(sub(control, end), 2 / 3)), end]);
				nextQuadratic = control;
			} else {
				end = at(5);
				if (length(sub(end, point)) > 1e-6) arc(point, values, end).forEach(push);
				else push([point, end]);
			}
			point = end;
		}
		cubic = nextCubic;
		quadratic = nextQuadratic;
	}
	return result.filter(({ segments, dot: place }) => segments.length || place);
};

const number = (geometry, key) => Number(geometry[key] ?? 0);

const pathData = ({ tag, geometry }) => {
	const at = (key) => number(geometry, key);
	if (tag === 'path') return geometry.d;
	if (tag === 'line') return `M${at('x1')},${at('y1')}L${at('x2')},${at('y2')}`;
	if (tag === 'polyline' || tag === 'polygon') return `M${geometry.points.trim()}${tag === 'polygon' ? 'Z' : ''}`;
	const ellipse = (x, y, rx, ry) => `M${x - rx},${y}a${rx},${ry} 0 1 1 ${2 * rx},0a${rx},${ry} 0 1 1 ${-2 * rx},0Z`;
	if (tag === 'circle') return ellipse(at('cx'), at('cy'), at('r'), at('r'));
	if (tag === 'ellipse') return ellipse(at('cx'), at('cy'), at('rx'), at('ry'));
	const [x, y, width, height] = ['x', 'y', 'width', 'height'].map(at);
	const rx = Math.min(at('rx') || at('ry'), width / 2);
	const ry = Math.min(at('ry') || at('rx'), height / 2);
	if (!rx) return `M${x},${y}h${width}v${height}h${-width}Z`;
	const corner = (dx, dy) => `a${rx},${ry} 0 0 1 ${dx},${dy}`;
	return `M${x + rx},${y}h${width - 2 * rx}${corner(rx, ry)}v${height - 2 * ry}${corner(-rx, ry)}h${2 * rx - width}${corner(-rx, -ry)}v${2 * ry - height}${corner(rx, -ry)}Z`;
};

/** The transforms the sources may use, as one function on a point. */
const transform = (value = '') => {
	let matrix = [1, 0, 0, 1, 0, 0];
	const apply = ([a, b, c, d, e, f], [x, y]) => [a * x + c * y + e, b * x + d * y + f];
	const multiply = (m, n) => [
		...apply([m[0], m[1], m[2], m[3], 0, 0], [n[0], n[1]]),
		...apply([m[0], m[1], m[2], m[3], 0, 0], [n[2], n[3]]),
		...apply(m, [n[4], n[5]]),
	];
	for (const [, kind, list] of value.matchAll(/(\w+)\(([^)]*)\)/g)) {
		const [a, b, c] = list.trim().split(/[\s,]+/).map(Number);
		if (kind === 'translate') matrix = multiply(matrix, [1, 0, 0, 1, a, b ?? 0]);
		if (kind === 'scale') matrix = multiply(matrix, [a, 0, 0, b ?? a, 0, 0]);
		if (kind === 'rotate') {
			const [cos, sin] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
			const [x, y] = [b ?? 0, c ?? 0];
			matrix = multiply(matrix, [cos, sin, -sin, cos, x - cos * x + sin * y, y - sin * x - cos * y]);
		}
	}
	return (point) => apply(matrix, point);
};

const pointAt = (segment, t) => {
	let points = segment;
	while (points.length > 1) points = points.slice(1).map((next, index) => add(points[index], scale(sub(next, points[index]), t)));
	return points[0];
};
const samples = (segment) => {
	const steps = segment.length === 2 ? 1 : 24;
	return Array.from({ length: steps + 1 }, (_, index) => pointAt(segment, index / steps));
};
const segmentLength = (points) => points.slice(1).reduce((sum, point, index) => sum + length(sub(point, points[index])), 0);

/** The direction a segment leaves its start in, or arrives at its end in. */
const tangent = (segment, atEnd) => {
	const points = atEnd ? [...segment].reverse() : segment;
	const other = points.find((point) => length(sub(point, points[0])) > 1e-4) ?? points.at(-1);
	return unit(atEnd ? sub(points[0], other) : sub(other, points[0]));
};

/** The point a distance along a polyline, or its last point when it is shorter. */
const along = (points, distance) => {
	let left = distance;
	for (let index = 1; index < points.length; index += 1) {
		const step = length(sub(points[index], points[index - 1]));
		if (step >= left) return add(points[index - 1], scale(sub(points[index], points[index - 1]), left / (step || 1)));
		left -= step;
	}
	return points.at(-1);
};

const shownAt = ({ from = 0, until = Infinity }, width) => width >= from && width < until;
const halfWidth = ({ width: factor = 1, max = Infinity }, width) => (Math.min(width, max) * factor) / 2;

export const prepare = (node) => {
	const move = transform(node.geometry.transform);
	return {
		node,
		paths: subpaths(pathData(node)).map(({ segments, closed, dot: place }) => ({
			closed,
			...(segments.length ? {} : { dot: move(place) }),
			segments: segments.map((segment) => {
				const moved = segment.map(move);
				const points = samples(moved);
				return { control: moved, points, length: segmentLength(points) };
			}),
		})),
	};
};

/** Corners of a subpath, over its slivers. */
const corners = ({ segments, closed }) => {
	const real = segments.filter((segment) => segment.length >= SLIVER);
	return real.flatMap((segment, index) => {
		const next = real[index + 1] ?? (closed ? real[0] : undefined);
		return next ? [{ before: segment, after: next, at: next.control[0] }] : [];
	});
};

const slivers = ({ node, paths }, report) => {
	if (node.join) return;
	for (const { segments, closed } of paths) {
		if (segments.length < 2) continue;
		segments.forEach((segment, index) => {
			if (segment.length >= SLIVER) return;
			const before = segments[index - 1] ?? (closed ? segments.at(-1) : undefined);
			const after = segments[index + 1] ?? (closed ? segments[0] : undefined);
			const turns = [
				...(before ? [degrees(tangent(before.control, true), tangent(segment.control, false))] : []),
				...(after ? [degrees(tangent(segment.control, true), tangent(after.control, false))] : []),
			];
			if (Math.max(...turns) > SLIVER_TURN) report('sliver', segment.control[0]);
		});
	}
};

const folds = (shape, shapes, report) => {
	const { node, paths } = shape;
	if (node.join) return;
	for (const path of paths) {
		for (const { before, after, at } of corners(path)) {
			const angle = 180 - degrees(tangent(before.control, true), tangent(after.control, false));
			if (angle >= FOLD) continue;
			// A line that only returns along itself shows nothing: both sides stay in the same place.
			const apart = length(sub(along([...before.points].reverse(), 6), along(after.points, 6)));
			// Nor does a corner that another line of the same colour lies over.
			const covered = shapes.some((other) => other !== shape && covers(other, at, WIDEST, node.stroke));
			if (apart > 1.2 && !covered) report('fold', at);
		}
	}
};

const distance = (point, a, b) => {
	const line = sub(b, a);
	const t = Math.max(0, Math.min(1, dot(sub(point, a), line) / (dot(line, line) || 1)));
	return length(sub(point, add(a, scale(line, t))));
};

const covers = ({ node, paths }, point, width, colour) =>
	node.stroke === colour && shownAt(node, width) && paths.some(({ segments }) => segments.some(({ points }) => {
		const half = halfWidth(node, width);
		return points.slice(1).some((next, index) => {
			const line = sub(next, points[index]);
			const t = dot(sub(point, points[index]), line) / (dot(line, line) || 1);
			// Between two samples of a curve the line is round; only its first and last end are flat.
			return (t >= 0 || index > 0) && (t <= 1 || index < points.length - 2) && distance(point, points[index], next) < half;
		});
	}));

/** Two flat ends that meet at an angle leave a bite out of the outer corner, unless a third line fills it. */
const looseEnds = (shapes, report) => {
	const ends = shapes.flatMap(({ node, paths }) =>
		node.cap || node.dash ? [] : paths.filter(({ closed, segments }) => !closed && segments.length).flatMap(({ segments }) => [
			{ node, at: segments[0].control[0], out: scale(tangent(segments[0].control, false), -1) },
			{ node, at: segments.at(-1).control.at(-1), out: tangent(segments.at(-1).control, true) },
		])
	);
	ends.forEach((first, index) => {
		for (const second of ends.slice(index + 1)) {
			if (length(sub(first.at, second.at)) >= 0.6) continue;
			const cosine = dot(first.out, second.out);
			if (cosine <= -0.94 || cosine >= 0.94) continue;
			const width = WIDTHS.find((value) => {
				if (!shownAt(first.node, value) || !shownAt(second.node, value)) return false;
				const corner = add(first.at, scale(unit(add(first.out, second.out)), Math.min(halfWidth(first.node, value), halfWidth(second.node, value)) * 0.6));
				return !shapes.some((shape) => covers(shape, corner, value, first.node.stroke));
			});
			if (width !== undefined) report('end', first.at);
		}
	});
};

/** Points on the outline of the paint of one shape, miter tips and caps included. */
const paintPoints = ({ node, paths }, width) => {
	const half = halfWidth(node, width);
	const result = [];
	const disc = (centre) => result.push(...[[half, 0], [-half, 0], [0, half], [0, -half]].map((offset) => add(centre, offset)));
	for (const path of paths) {
		// A subpath that goes nowhere shows only its cap, and a flat cap shows nothing.
		if (path.dot) {
			if (node.cap === 'round') disc(path.dot);
			if (node.cap === 'square') result.push(...[[half, half], [half, -half], [-half, half], [-half, -half]].map((offset) => add(path.dot, offset)));
			continue;
		}
		for (const { control, points } of path.segments) {
			points.forEach((point, index) => {
				const direction = index === 0 ? tangent(control, false) : index === points.length - 1 ? tangent(control, true) : unit(sub(points[index + 1], points[index - 1]));
				const side = scale([-direction[1], direction[0]], half);
				result.push(add(point, side), sub(point, side));
			});
		}
		const { segments, closed } = path;
		segments.forEach((segment, index) => {
			const next = segments[index + 1] ?? (closed ? segments[0] : undefined);
			if (!next) return;
			const [into, out] = [tangent(segment.control, true), tangent(next.control, false)];
			if (degrees(into, out) < 1) return;
			const vertex = next.control[0];
			if (node.join === 'round') disc(vertex);
			else if (!node.join) {
				const ratio = 1 / Math.sin(((180 - degrees(into, out)) * Math.PI) / 360);
				if (ratio <= MITER_LIMIT) result.push(add(vertex, scale(unit(sub(into, out)), half * ratio)));
			}
		});
		if (!closed && node.cap) {
			for (const [point, outward] of [[segments[0].control[0], scale(tangent(segments[0].control, false), -1)], [segments.at(-1).control.at(-1), tangent(segments.at(-1).control, true)]]) {
				if (node.cap === 'round') disc(point);
				else {
					const side = scale([-outward[1], outward[0]], half);
					const front = add(point, scale(outward, half));
					result.push(add(front, side), sub(front, side));
				}
			}
		}
	}
	return result;
};

const offCanvas = (shape, report) => {
	const width = [WIDEST, 5].find((value) => shownAt(shape.node, value));
	if (width === undefined) return;
	let worst;
	for (const point of paintPoints(shape, width)) {
		const over = Math.max(-point[0], -point[1], point[0] - 72, point[1] - 72);
		if (over > TOLERANCE && !(over <= worst?.over)) worst = { over, point };
	}
	if (worst) report('canvas', worst.point);
};

export const ADVICE = {
	sliver: 'a segment shorter than 0.4 units sticks out of a sharp join; make the commands before it end exactly where the next one starts',
	fold: `a corner under ${FOLD} degrees folds back into a spike or a chopped end; open it up, or give the shape stroke-linejoin round`,
	end: 'two flat line ends meet at an angle and leave a bite out of the corner; draw them as one path, or give them a round cap',
	canvas: `paint leaves the 72 unit canvas at width ${WIDEST}; move the shape inwards, or round the corner that sticks out`,
};

/** The faults of one icon record: `{ kind, at }`, with `at` as a point on the canvas. */
export const findFaults = ({ nodes }) => {
	const faults = new Map();
	const report = (kind, point) => {
		const at = point.map((value) => Math.round(value * 10) / 10);
		faults.set(`${kind} ${at.map(Math.round)}`, { kind, at });
	};
	const shapes = nodes.filter((node) => node.stroke).map(prepare);
	for (const shape of shapes) {
		if (!shape.node.dot && WIDTHS.some((width) => shownAt(shape.node, width))) {
			slivers(shape, report);
			folds(shape, shapes, report);
		}
		offCanvas(shape, report);
	}
	looseEnds(shapes.filter(({ node }) => !node.dot), report);
	return [...faults.values()];
};

/**
 * Checks a list of icon records against the allowed faults, `{ name: { kind: reason } }`. Returns one message
 * per icon, kind and place, and one for an exception that no longer has anything to allow.
 */
export const checkDrawings = (icons, allowed = {}) => {
	const messages = [];
	const used = new Set();
	for (const icon of icons) {
		for (const { kind, at } of findFaults(icon)) {
			if (allowed[icon.name]?.[kind]) used.add(`${icon.name} ${kind}`);
			else messages.push(`${icon.name}: ${kind} at ${at.join(',')}: ${ADVICE[kind]}`);
		}
	}
	for (const [name, kinds] of Object.entries(allowed)) {
		for (const kind of Object.keys(kinds)) {
			if (!used.has(`${name} ${kind}`)) messages.push(`${name}: the exception for "${kind}" is not needed any more; remove it`);
		}
	}
	return messages;
};
