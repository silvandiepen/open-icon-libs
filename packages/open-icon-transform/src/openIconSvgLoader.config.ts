import type { OpenIconSvgLoaderSettings } from './openIconSvgLoader.model.js';

/**
 * Default settings mirrored from the existing open-icon build config.
 */
export const openIconSvgLoaderDefaults: OpenIconSvgLoaderSettings = {
	query: 'open-icon',
	replaceName: 'icon_',
	removeData: [
		'/<\\?xml.*?\\?>/',
		'/<!--.*?-->/',
	],
	replaceData: [
		[['fill: black;'], 'fill: var(--icon-line-color, currentColor);'],
		['id="Layer_1"', 'id="{{componentName}}"'],
		['data-name="Layer_1"', 'data-name="{{componentName}}"'],
		[
			['fill:white;', 'fill: white;'],
			'fill: var(--icon-fill-secondary, white);'
		],
		[
			[
				'opacity:0.5;fill:red;',
				'fill: red; opacity: .5;',
				'fill: red; stroke-width: 0px; opacity: .5;'
			],
			'fill: var(--icon-fill, {{default.iconFill}}); opacity: var(--icon-fill-opacity, {{default.iconFillOpacity}});'
		],
		[
			['stroke:red;', 'stroke: red;', 'fill:none;stroke:red;'],
			'stroke: var(--icon-stroke-color-secondary, var(--icon-stroke-color, currentColor));'
		],
		[
			['stroke:black;', 'stroke: black;'],
			'stroke: var(--icon-stroke-color, currentColor);'
		],
		[['fill:red;', 'fill: red;'], 'fill: var(--icon-fill, {{default.iconFill}});'],
		[['stroke: teal;', 'stroke:teal;'], 'stroke: var(--icon-stroke-invisible, transparent);'],
		[
			['stroke-width:1;', 'stroke-width: 1px;'],
			'stroke-width:var(--icon-stroke-width-xs, calc(var(--icon-stroke-width, {{default.iconStrokeWidth}}) * 0.25px));'
		],
		[
			['stroke-width:2;', 'stroke-width: 2px;'],
			'stroke-width:var(--icon-stroke-width-s, calc(var(--icon-stroke-width, {{default.iconStrokeWidth}}) * 0.5px));'
		],
		[
			['stroke-width:4;', 'stroke-width: 4px;', 'stroke-width: 5px;'],
			'stroke-width:var(--icon-stroke-width-m, var(--icon-stroke-width, {{default.iconStrokeWidth}}));'
		],
		[
			['stroke-width:6;', 'stroke-width: 6px;'],
			'stroke-width:var(--icon-stroke-width-l,  calc(var(--icon-stroke-width, {{default.iconStrokeWidth}}) * 1.5px));'
		],
		[
			['stroke-width:8;', 'stroke-width: 8px;'],
			'stroke-width:var(--icon-stroke-width-fat, calc(var(--icon-stroke-width, {{default.iconStrokeWidth}}) * 1.6px));'
		],
		[
			['stroke-width:12;', 'stroke-width: 12px;'],
			'stroke-width:var(--icon-stroke-width-xl, calc(var(--icon-stroke-width, {{default.iconStrokeWidth}}) * 3px));'
		],
		[
			'stroke: purple;',
			'transform: rotate(calc((360 / 12 * var(--hours-handle)) * 1deg));'
		],
		[
			'stroke: orange;',
			'transform: rotate(calc((360 / 60 * var(--minutes-handle)) * 1deg));'
		],
		[
			'stroke: gray;',
			'transform: rotate(calc((360 / 60 * var(--seconds-handle)) * 1deg));'
		],
		[
			'stroke: brown;',
			'transform: rotate(calc((360 / 60 * var(--handle)) * 1deg));'
		],
		[
			'stroke-linecap:round;',
			'stroke-linecap: var(--icon-stroke-linecap, round);'
		],
		[
			'stroke-linecap:square;',
			'stroke-linecap: var(--icon-stroke-linecap, square);'
		],
		[
			'stroke-linejoin:round;',
			'stroke-linejoin: var(--icon-stroke-linejoin, round);'
		],
		[
			'stroke-linejoin:square;',
			'stroke-linejoin: var(--icon-stroke-linejoin, square);'
		],
		[
			'stroke-linejoin:bevel;',
			'stroke-linejoin: var(--icon-stroke-linejoin, bevel);'
		],
	],
	default: {
		iconFill: 'rgba(0, 0, 0, 0)',
		iconFillOpacity: '1',
		iconStrokeWidth: '5',
		iconStrokeLinecap: 'round',
		iconStrokeLinejoin: 'round',
	},
	removeTags: [],
	removeAttributes: [],
	simplifyColors: true,
	configData: {},
};
