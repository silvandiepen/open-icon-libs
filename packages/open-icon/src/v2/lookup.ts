import { ICON_ALIASES, ICON_LOADERS, ICON_NAMES, type IconName } from './generated/names.js';
import type { IconData } from './icon.model.js';

export { ICON_NAMES, type IconName } from './generated/names.js';

/** "AlarmBell", "alarm_bell" and "Alarm bell" are all "alarm-bell". */
const normalize = (value: string): string =>
	value.trim().replace(/([a-z\d])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLowerCase();

/** Finds the icon with this name or alias. */
export const resolveIcon = (value: string): IconName | undefined => {
	const name = normalize(value);
	if (Object.hasOwn(ICON_LOADERS, name)) return name as IconName;
	return Object.hasOwn(ICON_ALIASES, name) ? ICON_ALIASES[name] : undefined;
};

/** Number of typing mistakes between two words; two swapped letters count as one. */
const distance = (left: string, right: string): number => {
	const rows = Array.from({ length: left.length + 1 }, (_, row) =>
		Array.from({ length: right.length + 1 }, (_, column) => (row === 0 ? column : column === 0 ? row : 0))
	);
	for (let i = 1; i <= left.length; i++) {
		for (let j = 1; j <= right.length; j++) {
			const same = left[i - 1] === right[j - 1];
			rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (same ? 0 : 1));
			if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) {
				rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
			}
		}
	}
	return rows[left.length][right.length];
};

/** Icons the writer probably meant, best first. */
export const suggestIcons = (value: string, limit = 3): IconName[] => {
	const name = normalize(value).slice(0, 64);
	const words = name.split('-').filter((word) => word.length > 2);
	const allowed = Math.max(1, Math.floor(name.length / 4));
	const best = new Map<IconName, number>();
	const consider = (candidate: string, icon: IconName): void => {
		const typos = distance(name, candidate);
		const shared = candidate.split('-').some((word) => words.includes(word));
		// A name that only lacks its ending comes before others with as many mistakes, and a typed word
		// that is an icon itself ("folder" in "folder-new") comes before the other icons sharing it.
		const score = typos <= allowed ? typos - (candidate.startsWith(name) ? 0.5 : 0) : shared ? 10 + (words.includes(candidate) ? 0 : typos) : undefined;
		if (score !== undefined && score < (best.get(icon) ?? Infinity)) best.set(icon, score);
	};
	for (const icon of ICON_NAMES) consider(icon, icon);
	for (const [alias, icon] of Object.entries(ICON_ALIASES)) consider(alias, icon);
	return [...best].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([icon]) => icon);
};

/** Loads one icon by name, for names that are only known while the app runs. */
export const loadIcon = async (value: string): Promise<IconData> => {
	const name = resolveIcon(value);
	if (name) return ICON_LOADERS[name]();
	const suggestions = suggestIcons(value).map((icon) => `"${icon}"`).join(', ');
	throw new Error(`There is no icon called "${value}".${suggestions ? ` Did you mean ${suggestions}?` : ''}`);
};
