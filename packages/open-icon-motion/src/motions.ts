/** The movements that work on any element. `draw` needs an SVG. */
export const MOTIONS = [
	'draw',
	'pulse',
	'pop',
	'shrink',
	'beat',
	'bounce',
	'float',
	'shake',
	'wiggle',
	'swing',
	'sway',
	'spin',
	'spin-back',
	'flip',
	'fade',
	'blink',
	'nudge-up',
	'nudge-right',
	'nudge-down',
	'nudge-left',
	'nudge-up-right',
	'nudge-down-right',
	'nudge-down-left',
	'nudge-up-left',
] as const;

export type Motion = (typeof MOTIONS)[number];

/** The value of `data-motion-on`. Without it, an element moves on load. */
export type MotionTrigger = 'load' | 'hover' | 'loop' | 'click';
