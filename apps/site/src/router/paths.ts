/** Every page that should be found by a search engine. */
export const sitemapPaths = (icons: string[], docs: string[]): string[] => [
  "/",
  "/icons",
  "/from-1x",
  "/start",
  "/migrating",
  "/docs",
  "/support",
  "/privacy",
  "/terms",
  ...icons.map((name) => `/icons/${name}`),
  ...docs.filter((slug) => slug !== "migrating").map((slug) => `/docs/${slug}`),
];
