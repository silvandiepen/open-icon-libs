// The corner rule: a miter corner sharper than 60 degrees gets a round tip, because the point of a miter
// grows with the line width. Only a tip that sticks out of its shape: a notch into a closed shape stays
// sharp, and so does every other corner.
import { subpaths } from './faults.mjs';

const SHARP = 59.5;
/** Below this the line folds back on itself, which is not a corner to soften. */
const FOLDED = 12;
/** A miter join turns less than this sharp a corner into a visible point or flat. */
const FLAT = 150;
/** How far before a corner the line starts to turn, when only that corner is softened. */
const CUT = 1;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const length = (a) => Math.hypot(a[0], a[1]);
const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const tangent = (segment, atEnd) => {
	const points = atEnd ? [...segment].reverse() : segment;
	const other = points.find((point) => length(sub(point, points[0])) > 1e-4) ?? points.at(-1);
	const line = atEnd ? sub(points[0], other) : sub(other, points[0]);
	return [line[0] / length(line), line[1] / length(line)];
};
const angle = (before, after) => {
	const [into, out] = [tangent(before, true), tangent(after, false)];
	return 180 - (Math.acos(Math.max(-1, Math.min(1, into[0] * out[0] + into[1] * out[1]))) * 180) / Math.PI;
};

/** Which way a closed outline runs, as the sign of its area. */
const winding = (segments) => {
	const points = segments.flatMap((segment) => [0, 0.25, 0.5, 0.75].map((t) => split(segment, t)[0].at(-1)));
	return Math.sign(points.reduce((area, [x, y], index) => {
		const [nextX, nextY] = points[(index + 1) % points.length];
		return area + x * nextY - nextX * y;
	}, 0));
};
/** Whether the corner between two segments points into the shape: it turns against the outline. */
const inward = (before, after, way) => {
	const [into, out] = [tangent(before, true), tangent(after, false)];
	return Math.sign(into[0] * out[1] - into[1] * out[0]) === -way;
};

const pathData = ({ tag, geometry }) => {
	if (tag === 'path') return geometry.d;
	if (tag === 'polyline' || tag === 'polygon') return `M${geometry.points}${tag === 'polygon' ? 'Z' : ''}`;
	return null;
};

/** The two halves of a segment, split at `t`. */
const split = (segment, t) => {
	const rows = [segment];
	while (rows.at(-1).length > 1) rows.push(rows.at(-1).slice(1).map((point, index) => between(rows.at(-1)[index], point, t)));
	return [rows.map((row) => row[0]), rows.map((row) => row.at(-1)).reverse()];
};

/** Where a segment is a distance away from one of its ends, as the parameter of that point. */
const parameter = (segment, distance, fromEnd) => {
	let [low, high] = [0, 1];
	const end = fromEnd ? segment.at(-1) : segment[0];
	for (let step = 0; step < 30; step += 1) {
		const middle = (low + high) / 2;
		const point = split(segment, fromEnd ? 1 - middle : middle)[0].at(-1);
		if (length(sub(point, end)) < distance) low = middle;
		else high = middle;
	}
	return fromEnd ? 1 - low : low;
};

const text = (numbers) => numbers
	.map((number) => String(Math.round(number * 100) / 100).replace(/^(-?)0\./, '$1.'))
	.reduce((result, number) => result + (result && !number.startsWith('-') ? ',' : '') + number, '');

/** Relative path commands, counted from rounded positions so the rounding does not add up. */
const write = (paths) => {
	const round = (point) => point.map((value) => Math.round(value * 100) / 100);
	return paths.map(({ pieces, closed, dot }) => {
		if (!pieces.length) return `M${text(round(dot))}h0`;
		let at = round(pieces[0][0]);
		let result = `M${text(at)}`;
		pieces.forEach((piece, index) => {
			const points = piece.slice(1).map(round);
			const end = points.at(-1);
			const last = closed && index === pieces.length - 1 && piece.length === 2;
			if (!last) {
				const relative = points.flatMap((point) => sub(point, at));
				if (piece.length === 2 && relative[1] === 0) result += `h${text([relative[0]])}`;
				else if (piece.length === 2 && relative[0] === 0) result += `v${text([relative[1]])}`;
				else result += `${{ 2: 'l', 3: 'q', 4: 'c' }[piece.length]}${text(relative)}`;
			}
			at = end;
		});
		return closed ? `${result}Z` : result;
	}).join('');
};

/** Rounds only the corners in `sharp`, by turning off just before each one and back on just after it. */
const soften = ({ segments, closed, dot }, sharp) => {
	const pieces = segments.map((segment) => [...segment]);
	const turns = new Map();
	for (const index of sharp) {
		const next = (index + 1) % pieces.length;
		const corner = pieces[index].at(-1);
		const cut = Math.min(CUT, length(sub(pieces[index][0], corner)) / 3, length(sub(pieces[next].at(-1), corner)) / 3);
		pieces[index] = split(pieces[index], parameter(pieces[index], cut, true))[0];
		pieces[next] = split(pieces[next], parameter(pieces[next], cut, false))[1];
		turns.set(index, corner);
	}
	return {
		closed,
		dot,
		pieces: pieces.flatMap((piece, index) => {
			const next = pieces[(index + 1) % pieces.length];
			return turns.has(index) ? [piece, [piece.at(-1), turns.get(index), next[0]]] : [piece];
		}),
	};
};

/**
 * One stroked node with its sharp corners rounded. A shape whose corners are all sharp gets a round join;
 * a shape that also has wider corners keeps its miter join and turns its sharp corners in the path.
 */
export const roundSharpCorners = (node) => {
	const d = pathData(node);
	if (!node.stroke || node.join || node.dot || d === null) return node;
	let wider = false;
	const paths = subpaths(d).map((path) => {
		const { segments, closed } = path;
		const ends = segments.length && length(sub(segments[0][0], segments.at(-1).at(-1))) < 1e-4;
		const way = closed || ends ? winding(segments) : 0;
		const sharp = segments.flatMap((segment, index) => {
			const next = segments[index + 1] ?? (closed ? segments[0] : undefined);
			if (!next) return [];
			const corner = angle(segment, next);
			if (corner >= FOLDED && corner < SHARP && !(way && inward(segment, next, way))) return [index];
			if (corner < FLAT) wider = true;
			return [];
		});
		return { path, sharp };
	});
	if (!paths.some(({ sharp }) => sharp.length)) return node;
	if (!wider) return { ...node, join: 'round' };
	const { points, d: drawn, ...rest } = node.geometry;
	return { ...node, tag: 'path', geometry: { d: write(paths.map(({ path, sharp }) => soften(path, sharp))), ...rest } };
};
