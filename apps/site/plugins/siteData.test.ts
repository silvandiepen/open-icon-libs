// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { renderDocs, renderMarkdown } from "./docs.ts";
import { loadLegacyDrawings, loadSiteData } from "./siteData.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));

describe("site data", () => {
  it("counts the drawings from the repository", async () => {
    const { icons, progress } = await loadSiteData();
    const manifest = JSON.parse(readFileSync(`${root}catalog/manifest.json`, "utf8"));
    const files = readdirSync(`${root}icons-src`, { recursive: true }).filter((file) => String(file).endsWith(".svg"));

    expect(icons).toHaveLength(manifest.icons.length);
    expect(progress.total).toBe(files.length);
    expect(progress.folders.reduce((sum, folder) => sum + folder.total, 0)).toBe(progress.total);
    expect(progress.folders.reduce((sum, folder) => sum + folder.moved, 0)).toBe(progress.moved);
    expect((await loadLegacyDrawings()).length).toBe(progress.total - progress.moved);
  });

  it("gives each icon its 1.x drawing with settable width", async () => {
    const { icons } = await loadSiteData();
    for (const icon of icons) {
      expect(existsSync(`${root}icons-src/${icon.source}`)).toBe(true);
      expect(icon.legacySvg).toContain("<svg");
    }
    expect(icons.find((icon) => icon.name === "search")?.legacySvg).toContain("--icon-stroke-width");
  });
});

describe("docs", () => {
  it("renders every document", async () => {
    const docs = await renderDocs(root);
    for (const doc of Object.values(docs)) expect(doc.html).toContain("prose__");
    expect(docs.migrating.title).toBe("Moving from 1.x to 2.0");
  });

  it("shows raw HTML as text and keeps links working", () => {
    const { html } = renderMarkdown("# T\n\n<img src=x onerror=alert(1)>\n\n[Plan](PLAN.md)", "docs/2.0/MIGRATING.md");
    expect(html).not.toContain("<img");
    expect(html).toContain("/blob/2.0/docs/2.0/PLAN.md");
  });

  it("keeps the links between the 1.x pages on the site", () => {
    const about = renderMarkdown("# A\n\n[P](./philosophy/) [K](/packages/)", "apps/open-icon-org/about/README.md");
    expect(about.html).toContain('href="/docs/philosophy"');
    expect(about.html).toContain('href="/docs"');
  });
});
