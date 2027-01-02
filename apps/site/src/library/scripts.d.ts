// Types for the repository scripts the site reuses.
declare module "*/scripts/catalog/search.mjs" {
  type Entry = { name: string; label: string; description: string; category: string; family: string; tags: string[]; aliases: string[] };
  export function createSearchIndex<T extends Entry>(manifest: { icons: T[] }): unknown;
  export function searchIcons<T extends Entry>(index: unknown, query: string, options?: { category?: string; limit?: number }): T[];
}
declare module "*/scripts/catalog/manifest.mjs" {
  type Icon = { name: string; label: string; description: string; category: string; family: string; tags: string[]; aliases: string[]; source: string };
  export function readManifest(path: string): Promise<{ categories: { id: string; label: string; description: string }[]; icons: Icon[] }>;
}
declare module "*/scripts/records/generate.mjs" {
  export function exportName(name: string): string;
}
