import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withoutParts } from '../../packages/open-icon-svg/scripts/generate-package-icons.mjs';
import { transformOpenIconSvg } from '../../packages/open-icon-transform/dist/index.js';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const sheetPath = path.join(root, 'docs/2.0/baselines/v1.html');
export const boundsPath = path.join(root, 'docs/2.0/baselines/bounds.json');

const unique = (values) => [...new Set(values)];

/** Reads one style property from every stroked shape of a source SVG. */
const strokeValues = (source, property, fallback) =>
	unique(
		[...source.matchAll(/style="([^"]*)"/g)]
			.map(([, style]) => style)
			.filter((style) => /(?<![\w-])stroke:\s*(?!none)/.test(style))
			.map((style) => style.match(new RegExp(`(?<![\\w-])${property}:\\s*([^;]+)`))?.[1].trim() ?? fallback)
	);

/** Measures the drawing conventions of a source SVG; SVG defaults stand in for absent properties. */
export const describeSource = (source) => ({
	viewBox: source.match(/viewBox="([^"]+)"/)?.[1] ?? null,
	widths: strokeValues(source, 'stroke-width', '1'),
	caps: strokeValues(source, 'stroke-linecap', 'butt'),
	joins: strokeValues(source, 'stroke-linejoin', 'miter'),
});

/** Loads the manifest with each reference's source, v1 output and measured conventions. */
export const loadReferences = async () => {
	const manifest = JSON.parse(await readFile(new URL('./references.json', import.meta.url), 'utf8'));
	const references = await Promise.all(
		manifest.references.map(async (reference) => {
			const source = await readFile(path.join(root, 'icons-src', reference.source), 'utf8');
			return {
				...reference,
				name: path.basename(reference.source, '.svg').replace(/^icon_/, ''),
				svg: transformOpenIconSvg(withoutParts(source), reference.source),
				...describeSource(source),
			};
		})
	);
	return { ...manifest, references };
};

const cell = (svg, size, weight) =>
	`<span class="icon" style="width:${size}px;height:${size}px;--icon-stroke-width:${weight}">${svg}</span>`;

/** Renders the comparison sheet. The same manifest and sources always give the same bytes. */
export const renderSheet = ({ references, sizes, weights, deviations }) => {
	const theme = (name) => {
		const head = weights.map(({ id, value }) => `<th colspan="${sizes.length}">${id} (${value})</th>`).join('');
		const columns = weights.map(() => sizes.map((size) => `<th>${size}</th>`).join('')).join('');
		const rows = references
			.map(({ name, svg }) => {
				const cells = weights
					.map(({ value }) => sizes.map((size) => `<td>${cell(svg, size, value)}</td>`).join(''))
					.join('');
				return `<tr><th>${name}</th>${cells}</tr>`;
			})
			.join('\n');
		return `<table class="${name}"><thead><tr><th>${name}</th>${head}</tr><tr><th>CSS px</th>${columns}</tr></thead>\n<tbody>${rows}</tbody></table>`;
	};
	const deviationText = deviations.length
		? `<ul>${deviations.map(({ source, note }) => `<li>${source}: ${note}</li>`).join('')}</ul>`
		: '<p>None approved.</p>';
	return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Open Icon v1 baselines</title>
<style>
body{margin:16px;font:12px/1.3 system-ui,sans-serif;color:#111;background:#fff}
main{display:flex;gap:16px;align-items:flex-start}
table{border-collapse:collapse}
th,td{padding:6px 8px;text-align:center;font-weight:400}
tbody th{text-align:left}
.light{background:#fff;color:#111}.dark{background:#111;color:#fff}
.icon{display:inline-block;vertical-align:middle}.icon svg{display:block;width:100%;height:100%}
</style></head><body>
<h1>Open Icon v1 baselines</h1>
<main>
${theme('light')}
${theme('dark')}
</main>
<h2>Approved deviations</h2>
${deviationText}
</body></html>
`;
};
