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
	/** Left out when a sign sits on this icon, set by the catalogue for `open-icon/combine`. */
	drop?: boolean;
	/** Left out when a sign sits in the middle of this icon. */
	inner?: boolean;
	/** Never cut by a sign: the sign stays clear of it. */
	whole?: boolean;
	/** CSS `clip-path` that keeps this shape clear of a sign, set by `open-icon/combine`. */
	cut?: string;
	/** In a pair of icons: only shown while `on` is off, or only while it is on. */
	state?: 'off' | 'on';
	/** CSS transform while `on` is on, around the middle of the icon. */
	turn?: string;
	/** CSS transform of a clock hand, which starts at its pivot: puts it at `--icon-hour` and `--icon-minute`. */
	hand?: string;
	/** A lamp of a traffic light: `--icon-light-stop`, `-wait` or `-go` colours it, the accent colour without. */
	light?: 'stop' | 'wait' | 'go';
	/** Name of the moving or replaceable part this shape belongs to. */
	part?: string;
}

/** A place a sign can sit on an icon. */
export type SignCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/** A corner, or inside the icon's open area without cutting it. */
export type SignPlace = SignCorner | 'middle';

/** Where `open-icon/combine` puts a sign on this icon. */
export interface SignPlacement {
	/** Defaults to `bottom-right`. */
	at?: SignCorner;
	/** Factor of the sign's usual size. */
	scale?: number;
	/** The sign's outer corner, instead of 6 units from the edges. */
	edge?: [number, number];
	/** A level line of the icon that no sign reaches. The cut stops short of it. */
	level?: number;
	/** The slash of `off` runs from the top left. */
	slash?: 'down';
	/** The open area for a sign in the middle, as `[x, y, half its size]`. */
	middle?: [number, number, number];
}

/** Everything needed to draw one icon. */
export interface IconData {
	name: string;
	/** The general movement for `motion="own"`, when no part moves and it is not `pulse`. */
	own?: Motion;
	sign?: SignPlacement;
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
