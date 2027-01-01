import type { IconData, IconNode, IconSettings } from './icon.model.js';

export type { IconData, IconNode, IconSettings } from './icon.model.js';

type Style = Record<string, string>;

const WIDTH = 'var(--icon-stroke-width, 5)';
const ACCENT_WIDTH = `var(--icon-stroke-width-secondary, ${WIDTH})`;
const LINE_COLOR = 'var(--icon-stroke-color, currentColor)';
const FILLS = {
	line: LINE_COLOR,
	area: 'var(--icon-fill, transparent)',
	second: 'var(--icon-fill-secondary, white)',
};

/** 1 inside the range and 0 outside it. CSS has no "if", so a steep slope just below the limit does it. */
const visibility = ({ from, until }: IconNode): string => {
	const limits = [
		...(from === undefined ? [] : [`(${WIDTH} - ${from}) * 1000 + 1`]),
		...(until === undefined ? [] : [`(${until} - ${WIDTH}) * 1000`]),
	];
	return `clamp(0, ${limits.length > 1 ? `min(${limits.join(', ')})` : limits[0]}, 1)`;
};

/** Style of one shape, with camelCase properties. */
export const nodeStyle = (node: IconNode): Style => {
	const { fill, stroke, width = 1, cap, join, dot, dash, max, from, until } = node;
	const shown = from === undefined && until === undefined ? undefined : visibility(node);
	if (!stroke) {
		const opacity = [...(fill === 'area' ? ['var(--icon-fill-opacity, 1)'] : []), ...(shown ? [shown] : [])];
		return {
			fill: FILLS[fill ?? 'line'],
			...(opacity.length ? { opacity: opacity.length > 1 ? `calc(${opacity.join(' * ')})` : opacity[0] } : {}),
		};
	}
	const chosen = stroke === 'accent' ? ACCENT_WIDTH : WIDTH;
	const limited = max === undefined ? chosen : `min(${chosen}, ${max})`;
	return {
		...(shown ? { opacity: shown } : {}),
		fill: 'none',
		stroke: stroke === 'accent' ? `var(--icon-stroke-color-secondary, ${LINE_COLOR})` : LINE_COLOR,
		// Firefox drops a calculated width without a unit and draws a hairline.
		strokeWidth: width === 1 && max === undefined ? chosen : `calc(${limited} * ${width}px)`,
		strokeLinecap: dash || (dot && cap) ? (cap ?? 'butt') : `var(--icon-stroke-linecap, ${cap ?? 'butt'})`,
		strokeLinejoin: `var(--icon-stroke-linejoin, ${join ?? 'miter'})`,
		strokeMiterlimit: '10',
		...(dash ? { strokeDasharray: dash } : {}),
	};
};

/** Attributes of one shape. Drawing a line needs its length to count as 1; a dot has no length, and a
 * dashed line would lose its dashes, so it fades in instead. */
export const nodeAttributes = ({ geometry, part, stroke, dot, dash }: IconNode, { motion }: IconSettings = {}): Record<string, string> => ({
	...geometry,
	...(part ? { 'data-part': part } : {}),
	...(motion === 'draw' && stroke && !dot && !dash ? { pathLength: '1' } : {}),
});

/** Attributes of the svg element. */
export const rootAttributes = ({ size = '1em', label, motion, motionOn = 'load' }: IconSettings = {}): Record<string, string> => {
	const length = typeof size === 'number' ? String(size) : size;
	return {
		xmlns: 'http://www.w3.org/2000/svg',
		viewBox: '0 0 72 72',
		width: length,
		height: length,
		...(motion ? { 'data-motion': motion, 'data-motion-on': motionOn } : {}),
		...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }),
	};
};

/** Style of the svg element: only the settings that were given, so CSS can set the rest. */
export const rootStyle = ({ width }: IconSettings = {}): Style =>
	width === undefined ? {} : { '--icon-stroke-width': String(width) };

const escape = (value: string): string =>
	value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attributes = (values: Record<string, string>): string =>
	Object.entries(values).map(([key, value]) => ` ${key}="${escape(value)}"`).join('');
const css = (style: Style): string =>
	Object.entries(style)
		.map(([key, value]) => `${key.startsWith('--') ? key : key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${value}`)
		.join(';');

/** Renders an icon as an SVG string, for use without a framework. */
export const toSvg = (icon: IconData, settings: IconSettings = {}): string => {
	const style = css(rootStyle(settings));
	const shapes = icon.nodes.map((node) =>
		`<${node.tag}${attributes({ ...nodeAttributes(node, settings), style: css(nodeStyle(node)) })}/>`
	);
	return `<svg${attributes({ ...rootAttributes(settings), ...(style ? { style } : {}) })}>${shapes.join('')}</svg>`;
};
