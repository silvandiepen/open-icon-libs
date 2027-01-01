// Captures the sheet at 1x and 2x and measures each icon's painted bounds, with a local Chrome.
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { boundsPath, loadReferences, sheetPath } from './sheet.mjs';

const run = promisify(execFile);
const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const work = await mkdtemp(path.join(tmpdir(), 'open-icon-baselines-'));

const launch = (name, args) =>
	run(
		chrome,
		['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${path.join(work, name)}`, ...args],
		{ timeout: 60_000, maxBuffer: 16 * 1024 * 1024 }
	);

/** Runs in the page: draws each SVG at 8 pixels per unit and reads the extent of its visible ink. */
const measureInPage = async (items) => {
	const scale = 8;
	const side = 72 * scale;
	const results = {};
	for (const { key, svg, weight } of items) {
		const image = new Image();
		image.src = `data:image/svg+xml,${encodeURIComponent(
			svg.replace('<svg ', `<svg width="${side}" height="${side}" style="--icon-stroke-width:${weight}" `)
		)}`;
		await image.decode();
		const canvas = new OffscreenCanvas(side, side);
		const context = canvas.getContext('2d');
		context.drawImage(image, 0, 0);
		const { data } = context.getImageData(0, 0, side, side);
		let [left, top, right, bottom] = [side, side, 0, 0];
		for (let index = 3; index < data.length; index += 4) {
			if (data[index] < 128) continue;
			const pixel = (index - 3) / 4;
			const x = pixel % side;
			const y = Math.floor(pixel / side);
			left = Math.min(left, x);
			right = Math.max(right, x + 1);
			top = Math.min(top, y);
			bottom = Math.max(bottom, y + 1);
		}
		const round = (value) => Math.round((value / scale) * 10) / 10;
		results[key] = { left: round(left), top: round(top), right: round(side - right), bottom: round(side - bottom) };
	}
	document.body.textContent = `BOUNDS${JSON.stringify(results)}END`;
};

try {
	const { references, weights } = await loadReferences();
	const items = references.flatMap(({ source, svg }) =>
		weights.map(({ id, value }) => ({ key: `${source}#${id}`, svg, weight: value }))
	);
	const page = path.join(work, 'measure.html');
	const script = `(${measureInPage})(${JSON.stringify(items)})`.replaceAll('</', '<\\/');
	await writeFile(page, `<!doctype html><meta charset="utf-8"><body><script>${script}</script>`);

	const shot = (density) =>
		launch(`shot-${density}`, [
			`--force-device-scale-factor=${density}`,
			'--window-size=960,700',
			`--screenshot=${sheetPath.replace('.html', `@${density}x.png`)}`,
			pathToFileURL(sheetPath).href,
		]);
	const [{ stdout }] = await Promise.all([
		launch('measure', ['--virtual-time-budget=20000', '--dump-dom', pathToFileURL(page).href]),
		shot(1),
		shot(2),
	]);
	const json = stdout.match(/BOUNDS(\{.*\})END/)?.[1];
	if (!json) throw new Error('Chrome returned no measurements.');
	const bounds = JSON.parse(json);
	await writeFile(boundsPath, `${JSON.stringify(bounds, null, 2)}\n`);
	console.log(`Measured ${Object.keys(bounds).length} renderings and captured the sheet at 1x and 2x.`);
} finally {
	await rm(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
