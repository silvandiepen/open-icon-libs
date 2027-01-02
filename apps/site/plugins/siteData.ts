// Everything the site shows about the library is read from the repository when it is built, so
// counts and drawings can't drift from the source.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transformOpenIconSvg } from "open-icon-transform";
import type { Plugin } from "vite";

import { readManifest } from "../../../scripts/catalog/manifest.mjs";
import { exportName } from "../../../scripts/records/generate.mjs";
import { renderDocs } from "./docs.ts";
import type { LegacyDrawing, SiteData } from "./siteData.model.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const SOURCES = path.join(ROOT, "icons-src");
const MANIFEST = path.join(ROOT, "catalog/manifest.json");
const RENAMED = path.join(ROOT, "catalog/renamed.json");
const COMBINED = path.join(ROOT, "catalog/combined.json");

/** The 1.x drawing of one source file. */
export const legacyDrawing = async (source: string): Promise<string> => {
  const file = path.join(SOURCES, source);
  return transformOpenIconSvg(await readFile(file, "utf8"), file);
};

interface Renamed {
  source: string;
  status: LegacyDrawing["status"];
  name?: string;
  note?: string;
}

const readRenamed = async (): Promise<[string, Renamed][]> => Object.entries(JSON.parse(await readFile(RENAMED, "utf8")));

export const loadSiteData = async (): Promise<SiteData> => {
  const { icons, categories } = await readManifest(MANIFEST);
  const renamed = await readRenamed();
  const formerly = new Map<string, string[]>();
  for (const [old, { name }] of renamed) if (name) formerly.set(name, [...(formerly.get(name) ?? []), old]);

  return {
    categories,
    icons: icons.map(({ name, label, description, category, family, tags, aliases, source }) => ({
      name,
      exportName: exportName(name),
      label,
      description,
      category,
      family,
      tags,
      aliases,
      source,
      formerly: formerly.get(name) ?? [],
    })),
  };
};

/** Every 1.x icon with its drawing and what to use instead. */
export const loadLegacyDrawings = async (): Promise<LegacyDrawing[]> => {
  const combined: Record<string, [string, string, string?]> = JSON.parse(await readFile(COMBINED, "utf8"));
  return Promise.all(
    (await readRenamed()).map(async ([old, { source, status, name, note }]) => ({
      name: old,
      status,
      replacement: name,
      ...(status === "combined" ? { base: combined[name ?? ""]?.[0] } : {}),
      note,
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
