import type { IconData, IconSettings } from './icon.model.js';
import { nodeAttributes, nodeStyle, styleText } from './render.js';

/** Switches an icon that is already on the page, so it can move. Everything but `on` has to be the same. */
export const switchSvg = (svg: Element, icon: IconData, settings: IconSettings): void => {
	svg.setAttribute('data-on', String(settings.on ?? false));
	icon.nodes.forEach((node, index) => {
		const shape = svg.children[index];
		shape.toggleAttribute('data-hidden', 'data-hidden' in nodeAttributes(node, settings));
		shape.setAttribute('style', styleText(nodeStyle(node, settings)));
	});
};
