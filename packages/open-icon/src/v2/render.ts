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

/** Style of one shape, with camelCase properties. */
export const nodeStyle = ({ fill, stroke, width = 1, cap, join, dot }: IconNode): Style => {
	if (!stroke) {
		return { fill: FILLS[fill ?? 'line'], ...(fill === 'area' ? { opacity: 'var(--icon-fill-opacity, 1)' } : {}) };
	}
	const strokeWidth = stroke === 'accent' ? ACCENT_WIDTH : WIDTH;
	return {
		fill: 'none',
		stroke: stroke === 'accent' ? `var(--icon-stroke-color-secondary, ${LINE_COLOR})` : LINE_COLOR,
		strokeWidth: width === 1 ? strokeWidth : `calc(${strokeWidth} * ${width})`,
		...(cap ? { strokeLinecap: dot ? cap : `var(--icon-stroke-linecap, ${cap})` } : {}),
		strokeLinejoin: join ? `var(--icon-stroke-linejoin, ${join})` : 'miter',
		strokeMiterlimit: '10',
	};
};

/** Attributes of the svg element. */
export const rootAttributes = ({ size = '1em', label }: IconSettings = {}): Record<string, string> => {
	const length = typeof size === 'number' ? String(size) : size;
	return {
		xmlns: 'http://www.w3.org/2000/svg',
		viewBox: '0 0 72 72',
		width: length,
		height: length,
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
		`<${node.tag}${attributes({ ...node.geometry, ...(node.part ? { 'data-part': node.part } : {}), style: css(nodeStyle(node)) })}/>`
	);
	return `<svg${attributes({ ...rootAttributes(settings), ...(style ? { style } : {}) })}>${shapes.join('')}</svg>`;
};
