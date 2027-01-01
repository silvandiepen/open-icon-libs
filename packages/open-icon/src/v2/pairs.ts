import type { IconData, IconNode } from './icon.model.js';
import { IconEyeOff } from './icons/eye-off.js';
import { IconEye } from './icons/eye.js';
import { IconMenu } from './icons/menu.js';
import { IconPause } from './icons/pause.js';
import { IconPlay } from './icons/play.js';

/** Makes one icon from two: the first shows normally, the second with the `on` setting. Shared shapes stay put. */
export const pairIcons = (off: IconData, on: IconData): IconData => {
	const keys = (nodes: IconNode[]): Set<string> => new Set(nodes.map((node) => JSON.stringify(node)));
	const [first, second] = [keys(off.nodes), keys(on.nodes)];
	return {
		name: `${off.name}-${on.name}`,
		nodes: [
			...off.nodes.map((node): IconNode => (second.has(JSON.stringify(node)) ? node : { ...node, state: 'off' })),
			...on.nodes.filter((node) => !first.has(JSON.stringify(node))).map((node): IconNode => ({ ...node, state: 'on' })),
		],
	};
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
