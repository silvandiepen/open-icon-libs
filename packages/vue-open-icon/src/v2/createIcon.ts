import { nodeAttributes, nodeStyle, rootAttributes, rootStyle, type IconData, type IconSettings } from 'open-icon/render';
import { h, type FunctionalComponent, type SVGAttributes } from 'vue';

export type IconProps = IconSettings;
export type IconComponent = FunctionalComponent<IconProps & Omit<SVGAttributes, 'width'>>;

/** Makes a Vue component from icon data, the library's or your own. */
export const createIcon = (icon: IconData): IconComponent => {
	const component: IconComponent = ({ width, ...settings }) =>
		h(
			'svg',
			{ ...rootAttributes(settings), style: rootStyle({ width }) },
			icon.nodes.map((node) => h(node.tag, { ...nodeAttributes(node, settings), style: nodeStyle(node) }))
		);
	component.props = ['size', 'width', 'label', 'motion', 'motionOn'];
	component.displayName = `Icon(${icon.name})`;
	return component;
};
