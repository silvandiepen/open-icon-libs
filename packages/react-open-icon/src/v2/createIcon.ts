import { nodeAttributes, nodeStyle, rootAttributes, rootStyle, type IconData, type IconSettings } from 'open-icon/render';
import { createElement, forwardRef, type ForwardRefExoticComponent, type RefAttributes, type SVGProps } from 'react';

export type IconProps = IconSettings & Omit<SVGProps<SVGSVGElement>, 'width' | 'ref'>;
export type IconComponent = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>;

/** Makes a React component from icon data, the library's or your own. */
export const createIcon = (icon: IconData): IconComponent => {
	const component = forwardRef<SVGSVGElement, IconProps>(({ size, width, label, motion, motionOn, style, ...props }, ref) =>
		createElement(
			'svg',
			{ ...rootAttributes({ size, label, motion, motionOn }), ...props, ref, style: { ...rootStyle({ width }), ...style } },
			...icon.nodes.map((node) =>
				createElement(node.tag, { ...nodeAttributes(node, { motion }), style: nodeStyle(node) })
			)
		)
	);
	component.displayName = `Icon(${icon.name})`;
	return component;
};
