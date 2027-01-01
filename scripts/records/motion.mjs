// Which movement each icon gets with motion="own", and the stylesheet that says so.
import { readFile } from 'node:fs/promises';

const FIELDS = ['name', 'family', 'category', 'direction'];

/** The general movements by name, with their CSS declarations, read from the movement stylesheet. */
export const readMovements = (css) =>
	new Map([...css.matchAll(/\[data-motion='([a-z-]+)'\] \{ (--_name: motion-[^}]*?) \}/g)].map(([, name, declarations]) => [name, declarations]));

/**
 * The first rule whose conditions all hold. `name`, `family`, `category` and `direction` are patterns
 * for the whole value; `motion` may use what the name pattern caught, as $1.
 */
const ruled = (icon, { rules, default: fallback }) => {
	for (const { motion, ...conditions } of rules) {
		const unknown = Object.keys(conditions).find((key) => !FIELDS.includes(key));
		if (unknown) throw new Error(`catalog/motion.json: unknown condition "${unknown}"`);
		const matches = Object.entries(conditions).map(([key, pattern]) => icon[key].match(new RegExp(`^(?:${pattern})$`)));
		if (matches.every(Boolean)) {
			const name = matches[Object.keys(conditions).indexOf('name')];
			return motion.replace('$1', name?.[1]);
		}
	}
	return fallback;
};

/** Null for an icon with moving parts. Otherwise the record's own choice, or what the rules give. */
export const suggestMotion = (icon, rules, movements) => {
	const chosen = icon.animations[0];
	if (icon.nodes.some(({ part }) => part)) {
		if (chosen) throw new Error(`${icon.name}: has moving parts, so its record cannot name a movement`);
		return null;
	}
	const motion = chosen ?? ruled(icon, rules);
	if (!movements.has(motion)) throw new Error(`${icon.name}: there is no movement "${motion}"`);
	return motion;
};

export const readRules = async () => JSON.parse(await readFile(new URL('../../catalog/motion.json', import.meta.url), 'utf8'));

/** One rule per movement, naming the icons that get it. The default needs none. */
export const ownCss = (icons, rules, movements) => {
	const groups = new Map();
	for (const icon of icons) {
		const motion = suggestMotion(icon, rules, movements);
		if (motion === null || motion === rules.default) continue;
		groups.set(motion, [...(groups.get(motion) ?? []), icon.name]);
	}
	const blocks = [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([motion, names]) =>
		`\tsvg[data-motion='own']:is(${names.sort().map((name) => `[data-icon='${name}']`).join(',')}) { ${movements.get(motion)} }`
	);
	return `@media (prefers-reduced-motion: no-preference) {\n${blocks.join('\n')}\n}\n`;
};
