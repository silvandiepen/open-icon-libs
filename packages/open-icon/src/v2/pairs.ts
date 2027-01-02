import type { IconData, IconNode } from './icon.model.js';
import { IconEyeOff } from './icons/eye-off.js';
import { IconEye } from './icons/eye.js';
import { IconMenu } from './icons/menu.js';
import { IconPause } from './icons/pause.js';
import { IconPlay } from './icons/play.js';

/**
 * Makes one icon from two: the first shows normally, the second with the `on` setting.
 * Shapes both have stay put, as long as that keeps the drawing order of each icon.
 */
export const pairIcons = (off: IconData, on: IconData): IconData => {
	// A part name only says how a shape moves, so two shapes that differ in nothing else are still one.
	const key = ({ part, ...drawn }: IconNode): string => JSON.stringify(drawn);
	const keys = on.nodes.map(key);
	const second = (from: number, to?: number): IconNode[] => on.nodes.slice(from, to).map((node) => ({ ...node, state: 'on' }));
	const nodes: IconNode[] = [];
	let next = 0;
	for (const node of off.nodes) {
		const shared = keys.indexOf(key(node), next);
		if (shared === -1) {
			nodes.push({ ...node, state: 'off' });
		} else {
			nodes.push(...second(next, shared), node);
			next = shared + 1;
		}
	}
	return { name: `${off.name}-${on.name}`, nodes: [...nodes, ...second(next)] };
};

export const IconPlayPause = /*#__PURE__*/ pairIcons(IconPlay, IconPause);
export const IconEyeEyeOff = /*#__PURE__*/ pairIcons(IconEye, IconEyeOff);

/** The outer lines of the menu turn into the cross, so this pair has no second drawing. */
const menuClose = (menu: IconData): IconData => ({
	name: 'menu-close',
	nodes: menu.nodes.map((node, index): IconNode =>
		index === 1
			? { ...node, state: 'off' }
			: { ...node, turn: index === 0 ? 'rotate(45deg) scaleX(0.8) translateY(18px)' : 'rotate(-45deg) scaleX(0.8) translateY(-18px)' }
	),
});
export const IconMenuClose = /*#__PURE__*/ menuClose(IconMenu);
