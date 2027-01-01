import { nodeAttributes, nodeStyle, rootAttributes, rootStyle, type IconData, type IconSettings } from 'open-icon/render';
import { h, type FunctionalComponent, type SVGAttributes } from 'vue';

export type IconProps = IconSettings;
export type IconComponent = FunctionalComponent<IconProps & Omit<SVGAttributes, 'width'>>;

/** Makes a Vue component from icon data, the library's or your own. */
export const createIcon = (icon: IconData): IconComponent => {
	const component: IconComponent = ({ width, ...settings }) =>
		h(
			'svg',
			{ ...rootAttributes(settings, icon.name), style: rootStyle({ width }) },
			icon.nodes.map((node) => h(node.tag, { ...nodeAttributes(node, settings), style: nodeStyle(node, settings) }))
		);
	// `default: undefined` keeps a missing `on` apart from `false`; Boolean makes a bare `on` count as true.
	component.props = { size: null, width: null, label: null, motion: null, motionOn: null, on: { type: Boolean, default: undefined } };
	component.displayName = `Icon(${icon.name})`;
	return component;
};
