/** Every page that should be found by a search engine. */
export const sitemapPaths = (icons: string[], docs: string[]): string[] => [
  "/",
  "/icons",
  "/progress",
  "/start",
  "/migrating",
  "/docs",
  "/support",
  ...icons.map((name) => `/icons/${name}`),
  ...docs.filter((slug) => slug !== "migrating").map((slug) => `/docs/${slug}`),
];
