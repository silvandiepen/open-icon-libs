// Everything the site shows about the library is read from the repository when it is built, so
// counts and drawings can't drift from the source.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transformOpenIconSvg } from "open-icon-transform";
import type { Plugin } from "vite";

import { exportName } from "../../../scripts/records/generate.mjs";
import { renderDocs } from "./docs.ts";
import type { LegacyDrawing, SiteData } from "./siteData.model.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const SOURCES = path.join(ROOT, "icons-src");
const MANIFEST = path.join(ROOT, "catalog/manifest.json");

const listSources = async (): Promise<string[]> =>
  (await readdir(SOURCES, { recursive: true }))
    .filter((file) => file.endsWith(".svg"))
    .map((file) => file.split(path.sep).join("/"))
    .sort();

/** The 1.x drawing of one source file. */
export const legacyDrawing = async (source: string): Promise<string> => {
  const file = path.join(SOURCES, source);
  return transformOpenIconSvg(await readFile(file, "utf8"), file);
};

const readManifest = async () => JSON.parse(await readFile(MANIFEST, "utf8"));

export const loadSiteData = async (): Promise<SiteData> => {
  const manifest = await readManifest();
  const sources = await listSources();
  const used = new Set<string>(manifest.icons.map((icon: { source: string }) => icon.source));
  const folders = new Map<string, { folder: string; total: number; moved: number }>();

  for (const source of sources) {
    const folder = source.split("/")[0];
    const entry = folders.get(folder) ?? { folder, total: 0, moved: 0 };
    entry.total += 1;
    if (used.has(source)) entry.moved += 1;
    folders.set(folder, entry);
  }

  const icons = await Promise.all(
    manifest.icons.map(async (icon: SiteData["icons"][number]) => ({
      name: icon.name,
      exportName: exportName(icon.name),
      label: icon.label,
      description: icon.description,
      category: icon.category,
      family: icon.family,
      tags: icon.tags,
      aliases: icon.aliases,
      source: icon.source,
      legacySvg: await legacyDrawing(icon.source),
    })),
  );

  return {
    icons,
    categories: manifest.categories,
    progress: {
      total: sources.length,
      moved: sources.filter((source) => used.has(source)).length,
      folders: [...folders.values()],
    },
  };
};

/** Drawings of the source files no 2.0 icon uses yet. */
export const loadLegacyDrawings = async (): Promise<LegacyDrawing[]> => {
  const manifest = await readManifest();
  const used = new Set<string>(manifest.icons.map((icon: { source: string }) => icon.source));
  const pending = (await listSources()).filter((source) => !used.has(source));
  return Promise.all(
    pending.map(async (source) => ({
      source,
      folder: source.split("/")[0],
      name: path.basename(source, ".svg").replace(/^icon_/, ""),
      svg: await legacyDrawing(source),
    })),
  );
};

const MODULES: Record<string, () => Promise<unknown>> = {
  "virtual:site-data": loadSiteData,
  "virtual:site-legacy": loadLegacyDrawings,
  "virtual:site-docs": () => renderDocs(ROOT),
};

export const siteData = (): Plugin => ({
  name: "open-icon-site-data",
  resolveId: (id) => (id in MODULES ? `\0${id}` : undefined),
  async load(id) {
    const load = id.startsWith("\0") ? MODULES[id.slice(1)] : undefined;
    if (!load) return;
    this.addWatchFile(MANIFEST);
    return `export default JSON.parse(${JSON.stringify(JSON.stringify(await load()))});`;
  },
});
