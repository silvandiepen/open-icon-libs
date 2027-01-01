import { nodeStyle, rootAttributes, rootStyle, type IconData, type IconSettings } from 'open-icon/render';
import { h, type FunctionalComponent, type SVGAttributes } from 'vue';

export type IconProps = IconSettings;
export type IconComponent = FunctionalComponent<IconProps & Omit<SVGAttributes, 'width'>>;

/** Makes a Vue component from icon data, the library's or your own. */
export const createIcon = (icon: IconData): IconComponent => {
	const component: IconComponent = ({ size, width, label }) =>
		h(
			'svg',
			{ ...rootAttributes({ size, label }), style: rootStyle({ width }) },
			icon.nodes.map((node) => h(node.tag, { ...node.geometry, 'data-part': node.part, style: nodeStyle(node) }))
		);
	component.props = ['size', 'width', 'label'];
	component.displayName = `Icon(${icon.name})`;
	return component;
};
