import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const statuses = new Set(['pending', 'approved']);
const corners = new Set(['top-left', 'top-right', 'bottom-left', 'bottom-right']);
const directions = new Set(['none', 'up', 'right', 'down', 'left']);
// A name says what is drawn: no numbering, and no size or weight, which are settings.
const numbered = /\d$/;
const sized = /(?:^|-)(?:s|m|l|xl|fat)$/;
export const MAX_CATEGORY_SIZE = 120;
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value) => typeof value === 'string' && value.trim() === value && value.length > 0;

/** Validate editorial metadata without importing icon geometry or a framework. */
export function validateManifest(manifest, { release = false } = {}) {
	const errors = [];
	const fields = (value, allowed, at) => {
		if (!object(value)) { errors.push(`${at}: expected an object`); return false; }
		for (const key of Object.keys(value)) if (!allowed.includes(key)) errors.push(`${at}.${key}: unknown field`);
		return true;
	};
	const strings = (value, at, { slugs = false, nonempty = false } = {}) => {
		if (!Array.isArray(value)) { errors.push(`${at}: expected an array`); return []; }
		if (nonempty && !value.length) errors.push(`${at}: must not be empty`);
		const seen = new Set();
		for (const item of value) {
			if (!text(item) || (slugs && !slug.test(item))) errors.push(`${at}: invalid value ${JSON.stringify(item)}`);
			if (seen.has(item)) errors.push(`${at}: duplicate value ${JSON.stringify(item)}`);
			seen.add(item);
		}
		return value.filter(text);
	};
	// Where a sign goes on this icon. An empty object keeps the standard place; without the field it is worked out.
	const checkSign = (value, at) => {
		if (!fields(value, ['at', 'scale', 'edge', 'level', 'slash', 'omit', 'whole', 'middle', 'middleOmit'], at)) return;
		const within = (number, low, high) => typeof number === 'number' && number >= low && number <= high;
		const selector = (item, where) => {
			if (!fields(item, ['tag', 'stroke', 'over'], where)) return;
			if (!Object.keys(item).length) errors.push(`${where}: must say which shapes`);
		};
		if ('at' in value && !corners.has(value.at)) errors.push(`${at}.at: unknown place`);
		if ('scale' in value && !within(value.scale, 0.5, 1.2)) errors.push(`${at}.scale: expected 0.5 to 1.2`);
		if ('edge' in value && !(Array.isArray(value.edge) && value.edge.length === 2 && value.edge.every((number) => within(number, 0, 72)))) errors.push(`${at}.edge: expected [x, y] on the canvas`);
		if ('level' in value && !within(value.level, 0, 72)) errors.push(`${at}.level: expected a y on the canvas`);
		if ('slash' in value && value.slash !== 'down') errors.push(`${at}.slash: only 'down' can be set`);
		if ('middle' in value && !(Array.isArray(value.middle) && value.middle.length === 3 && value.middle.every((number) => within(number, 0, 72)))) errors.push(`${at}.middle: expected [x, y, half size]`);
		for (const key of ['omit', 'middleOmit'].filter((key) => key in value)) {
			if (!Array.isArray(value[key])) errors.push(`${at}.${key}: expected an array`);
			else value[key].forEach((item) => selector(item, `${at}.${key}`));
		}
		if ('whole' in value) selector(value.whole, `${at}.whole`);
	};
	if (!fields(manifest, ['schemaVersion', 'categories', 'icons'], 'manifest')) return errors;
	if (manifest.schemaVersion !== 2) errors.push('schemaVersion: expected 2');
	const categories = new Set();
	if (!Array.isArray(manifest.categories) || !manifest.categories.length) errors.push('categories: expected a nonempty array');
	for (const category of Array.isArray(manifest.categories) ? manifest.categories : []) {
		if (!fields(category, ['id', 'label', 'description'], 'category')) continue;
		if (!text(category.id) || !slug.test(category.id)) errors.push('category.id: expected a slug');
		if (categories.has(category.id)) errors.push(`category.id: duplicate ${category.id}`);
		categories.add(category.id);
		for (const key of ['label', 'description']) if (!text(category[key])) errors.push(`category.${key}: required text`);
	}
	if (!Array.isArray(manifest.icons) || !manifest.icons.length) errors.push('icons: expected a nonempty array');
	const ids = new Set();
	const sources = new Set();
	const lookup = new Map();
	const claim = (name, id) => {
		if (!text(name)) return;
		if (numbered.test(name)) errors.push(`${id}: name ${name} ends in a number; say what differs`);
		if (sized.test(name)) errors.push(`${id}: name ${name} has a size suffix`);
		if (lookup.has(name)) errors.push(`lookup collision: ${name} (${lookup.get(name)}, ${id})`);
		else lookup.set(name, id);
	};
	for (const icon of Array.isArray(manifest.icons) ? manifest.icons : []) {
		if (!fields(icon, ['id', 'name', 'label', 'description', 'source', 'category', 'tags', 'aliases', 'family', 'state', 'direction', 'quality', 'animations', 'sign'], 'icon')) continue;
		const at = `icon ${icon.id ?? '(missing id)'}`;
		for (const key of ['id', 'name', 'family', 'state']) if (!text(icon[key]) || !slug.test(icon[key])) errors.push(`${at}.${key}: expected a slug`);
		if (ids.has(icon.id)) errors.push(`${at}: duplicate id`);
		ids.add(icon.id);
		for (const key of ['label', 'description']) if (!text(icon[key])) errors.push(`${at}.${key}: required text`);
		if (!categories.has(icon.category)) errors.push(`${at}.category: unknown category`);
		if (!directions.has(icon.direction)) errors.push(`${at}.direction: unknown direction`);
		if (!text(icon.source) || !icon.source.endsWith('.svg') || icon.source.startsWith('/') || /[\\:\x00]/.test(icon.source) || icon.source.split('/').some((part) => !part || part === '.' || part === '..')) errors.push(`${at}.source: expected a relative SVG path inside icons-src`);
		if (sources.has(icon.source)) errors.push(`${at}.source: duplicate source; use an alias instead`);
		sources.add(icon.source);
		strings(icon.tags, `${at}.tags`, { nonempty: true });
		const aliases = strings(icon.aliases, `${at}.aliases`, { slugs: true });
		claim(icon.name, icon.id);
		for (const alias of aliases) claim(alias, icon.id);
		if (icon.sign !== undefined) checkSign(icon.sign, `${at}.sign`);
		if (fields(icon.quality, ['status', 'notes'], `${at}.quality`)) {
			if (!statuses.has(icon.quality.status)) errors.push(`${at}.quality.status: unknown status`);
			strings(icon.quality.notes, `${at}.quality.notes`);
			if (release && icon.quality.status !== 'approved') errors.push(`${at}: visual approval required for release`);
		}
		// The movement for motion="own", when the rules in motion.json give something that doesn't fit.
		// Building the packages checks that it exists.
		if (strings(icon.animations, `${at}.animations`, { slugs: true }).length > 1) errors.push(`${at}.animations: names at most one movement`);
	}
	const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
	for (const category of categories) {
		const size = icons.filter((icon) => icon?.category === category).length;
		if (size > MAX_CATEGORY_SIZE) errors.push(`category ${category}: ${size} icons, more than ${MAX_CATEGORY_SIZE}; split it`);
	}
	return errors;
}

/**
 * Reads the categories and, unless the file lists its icons itself, the records in `icons/<category>.json`
 * next to it. Both give the same shape.
 */
export async function readManifest(manifestPath) {
	const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
	if (manifest.icons) return manifest;
	const folder = path.join(path.dirname(manifestPath), 'icons');
	const order = manifest.categories.map(({ id }) => `${id}.json`);
	const files = (await readdir(folder)).filter((file) => file.endsWith('.json'));
	const stray = files.find((file) => !order.includes(file));
	if (stray) throw new Error(`catalog/icons/${stray} has no category with that name`);
	const icons = [];
	for (const file of order.filter((name) => files.includes(name))) {
		const records = JSON.parse(await readFile(path.join(folder, file), 'utf8'));
		const misfiled = records.find((icon) => `${icon?.category}.json` !== file);
		if (misfiled) throw new Error(`catalog/icons/${file}: ${misfiled?.id} belongs in ${misfiled?.category}.json`);
		icons.push(...records);
	}
	return { ...manifest, icons };
}

/** Resolve sources physically, rejecting missing files and symlinks outside the source root. */
export async function loadManifest(manifestPath, sourceRoot, options) {
	const manifest = await readManifest(manifestPath);
	const errors = validateManifest(manifest, options);
	if (errors.length) throw new Error(`Invalid Open Icon manifest:\n${errors.join('\n')}`);
	const root = await realpath(sourceRoot);
	for (const icon of manifest.icons) {
		let target;
		try { target = await realpath(path.join(root, icon.source)); }
		catch (cause) { throw new Error(`${icon.id}: source not found: ${icon.source}`, { cause }); }
		const relative = path.relative(root, target);
		if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error(`${icon.id}: source escapes icons-src`);
		if (!(await stat(target)).isFile()) throw new Error(`${icon.id}: source is not a file`);
	}
	return manifest;
}
