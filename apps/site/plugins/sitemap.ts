import type { Plugin } from "vite";

import { SITE_URL } from "../src/config/site.ts";
import { sitemapPaths } from "../src/router/paths.ts";
import { docFiles } from "./docs.ts";
import { loadSiteData } from "./siteData.ts";
import { fileURLToPath } from "node:url";

/** Writes `sitemap.xml` from the same lists the router uses. */
export const sitemap = (): Plugin => ({
  name: "open-icon-sitemap",
  apply: "build",
  async generateBundle() {
    const { icons } = await loadSiteData();
    const docs = await docFiles(fileURLToPath(new URL("../../../", import.meta.url)));
    const today = new Date().toISOString().slice(0, 10);
    const urls = sitemapPaths(icons.map((icon) => icon.name), Object.keys(docs))
      .map((path) => `  <url><loc>${SITE_URL}${path}</loc><lastmod>${today}</lastmod></url>`)
      .join("\n");

    this.emitFile({
      type: "asset",
      fileName: "sitemap.xml",
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    });
  },
});
