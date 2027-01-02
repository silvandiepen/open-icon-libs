// Pages written as Markdown elsewhere in the repository, rendered with the site's classes.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Marked } from "marked";

import type { SiteDoc } from "./siteData.model.ts";

const ORG = "apps/open-icon-org";
const REPOSITORY = "https://github.com/silvandiepen/open-icon-libs/blob/2.0";

const STYLED = /<(h[1-4]|p|ul|ol|li|table|th|td|pre|code|a|blockquote)(?=[\s>])/g;

const escape = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Where a link in a repository document should lead on the site. */
export const rewriteLink = (href: string, file: string): string => {
  if (/^(https?:|mailto:|#)/.test(href)) return href;
  if (href.startsWith("/")) return href;
  const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), href));
  return `${REPOSITORY}/${target}`;
};

/** Pages of the 1.x site that have a page here. */
const SITE_LINKS: Record<string, string> = {
  "/about/": "/docs/about",
  "/about/philosophy/": "/docs/philosophy",
  "/about/authoring/": "/docs/authoring",
  "/about/release-notes/": "/docs/release-notes",
  "/api/": "/docs/api",
  "/packages/": "/docs",
  "/icons/": "/icons",
};

const siteLink = (href: string, file: string): string | undefined => {
  if (!file.startsWith(`${ORG}/`)) return SITE_LINKS[href];
  // The 1.x pages link to each other by address, so resolve the link from the page's own address.
  const page = `/${file.slice(ORG.length + 1).replace(/(README)?\.md$/, "")}`;
  const target = new URL(href, `https://site.invalid${page.endsWith("/") ? page : `${page}/`}`);
  if (target.host !== "site.invalid") return undefined;
  const name = /^\/packages\/([\w-]+)\/$/.exec(target.pathname)?.[1];
  return name ? `/docs/${name}` : SITE_LINKS[target.pathname];
};

export const renderMarkdown = (markdown: string, file: string): SiteDoc => {
  const body = markdown.replace(/^---\n[\s\S]*?\n---\n/, "").replace(/<open-icon-[^>]*><\/open-icon-[^>]*>/g, "");
  const title = /^#\s+(.+)$/m.exec(body)?.[1] ?? path.basename(file, ".md");
  const marked = new Marked({
    walkTokens: (token) => {
      if (token.type !== "link") return;
      token.href = (/^(#|mailto:)/.test(token.href) ? undefined : siteLink(token.href, file)) ?? rewriteLink(token.href, file);
    },
    renderer: {
      // Raw HTML in a document is shown as text: the pages only need Markdown.
      html: ({ text }) => escape(text),
    },
  });
  const html = (marked.parse(body) as string).replace(STYLED, '<$1 class="prose__$1"');
  return { title, html };
};

/** Slug to file. The 1.x pages stay readable here while the old site exists. */
export const docFiles = async (root: string): Promise<Record<string, string[]>> => {
  const releases = (await readdir(path.join(root, ORG, "release-notes")))
    .filter((file) => /^v[\d-]+\.md$/.test(file))
    .sort((a, b) => b.localeCompare(a, "en", { numeric: true }));
  const packages = (await readdir(path.join(root, "packages"))).sort();
  return {
    migrating: ["docs/2.0/MIGRATING.md"],
    about: [`${ORG}/about/README.md`],
    philosophy: [`${ORG}/about/philosophy.md`],
    authoring: [`${ORG}/about/authoring.md`],
    api: [`${ORG}/api/README.md`],
    "release-notes": releases.map((file) => `${ORG}/release-notes/${file}`),
    contributing: ["CONTRIBUTING.md"],
    ...Object.fromEntries(packages.map((name) => [name, [`packages/${name}/README.md`]])),
  };
};

export const renderDocs = async (root: string): Promise<Record<string, SiteDoc>> => {
  const entries = await Promise.all(
    Object.entries(await docFiles(root)).map(async ([slug, files]) => {
      const docs = await Promise.all(
        files.map(async (file) => renderMarkdown(await readFile(path.join(root, file), "utf8"), file)),
      );
      return [slug, { title: docs[0].title, html: docs.map((doc) => doc.html).join("\n") }];
    }),
  );
  return Object.fromEntries(entries);
};
