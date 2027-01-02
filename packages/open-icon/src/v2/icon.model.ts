import type { Motion, MotionTrigger } from 'open-icon-motion';

/** One drawn shape. The colour and width come from the settings; the node only says which role it has. */
export interface IconNode {
	tag: 'path' | 'line' | 'polyline' | 'polygon' | 'circle' | 'ellipse' | 'rect';
	geometry: Record<string, string>;
	/** `line` is the main colour, `area` the accent fill, `second` the alternate fill. */
	fill?: 'line' | 'area' | 'second';
	stroke?: 'line' | 'accent';
	/** Factor of the chosen width. Absent means 1. */
	width?: number;
	/** Absent means `butt`. */
	cap?: 'round' | 'square';
	/** Absent means `miter`. */
	join?: 'round' | 'bevel';
	/** A zero-length line. Only its cap shows, so the cap setting leaves it alone. */
	dot?: boolean;
	/** Dash and gap lengths on the 72-unit grid. The cap shapes the dashes, so the cap setting leaves it alone. */
	dash?: string;
	/** Chosen width at which this line stops growing, so small openings stay open. */
	max?: number;
	/** Shown from this chosen width. */
	from?: number;
	/** Shown below this chosen width. */
	until?: number;
	/** CSS `clip-path` that keeps this shape clear of a sign, set by `open-icon/combine`. */
	cut?: string;
	/** In a pair of icons: only shown while `on` is off, or only while it is on. */
	state?: 'off' | 'on';
	/** CSS transform while `on` is on, around the middle of the icon. */
	turn?: string;
	/** CSS transform of a clock hand, which starts at its pivot: puts it at `--icon-hour` and `--icon-minute`. */
	hand?: string;
	/** Name of the moving or replaceable part this shape belongs to. */
	part?: string;
}

/** Everything needed to draw one icon. */
export interface IconData {
	name: string;
	/** The general movement for `motion="own"`, when no part moves and it is not `pulse`. */
	own?: Motion;
	nodes: IconNode[];
}

/** Settings every framework component accepts. */
export interface IconSettings {
	/** CSS length, or a number of pixels. Defaults to `1em`. */
	size?: number | string;
	/** Line width on the 72-unit grid. Defaults to 5. */
	width?: number | string;
	/** Needs `open-icon/motion.css`. `own` is the movement that fits this icon: its moving parts, or the one the catalogue suggests. */
	motion?: Motion | 'own';
	/** When it moves. Defaults to `load`. `hover` also works on the button or link around the icon. `click` needs `playMotion`. */
	motionOn?: MotionTrigger;
	/** Shows the second icon of a pair, such as `IconPlayPause`. */
	on?: boolean;
	/** What the icon means, for people who can't see it. Leave it out when nearby text says it. */
	label?: string;
}
