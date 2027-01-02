// @vitest-environment node
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { renderDocs, renderMarkdown } from "./docs.ts";
import { loadLegacyDrawings, loadSiteData } from "./siteData.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));

describe("site data", () => {
  it("says what became of every 1.x icon", async () => {
    const { icons } = await loadSiteData();
    const legacy = await loadLegacyDrawings();
    const names = new Set(icons.map(({ name }) => name));
    for (const { name, status, replacement, base, note, svg } of legacy) {
      const known = status === "combined" ? names.has(base ?? "") : names.has(replacement ?? "");
      expect(status === "gone" ? Boolean(note) : known, name).toBe(true);
      expect(svg, name).toContain("<svg");
    }
    expect(legacy.find(({ name }) => name === "ui/search-fat")?.svg).toContain("--icon-stroke-width");
    expect(icons.flatMap(({ formerly }) => formerly)).toHaveLength(legacy.filter(({ status }) => status === "same" || status === "similar").length);
  });

  it("knows which drawing each icon comes from", async () => {
    const { icons } = await loadSiteData();
    for (const icon of icons) expect(existsSync(`${root}icons-src/${icon.source}`)).toBe(true);
    expect(icons.find(({ name }) => name === "menu")?.formerly).toEqual([]);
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
