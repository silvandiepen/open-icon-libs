// The 2.0 icons: facts from the catalog, drawings from the packages people install.
import type { IconData } from "open-icon/render";
import * as data from "open-icon/icons/all";
import { suggestIcons } from "open-icon/lookup";
import type { IconComponent } from "vue-open-icon/create";
import * as components from "vue-open-icon/icons";
import site from "virtual:site-data";

import type { SiteIcon } from "../../plugins/siteData.model";
import { createSearchIndex, searchIcons } from "../../../../scripts/catalog/search.mjs";

export interface LibraryIcon extends SiteIcon {
  component: IconComponent;
  data: IconData;
}

export const icons: LibraryIcon[] = site.icons
  .map((icon) => {
    const component = (components as Record<string, IconComponent>)[icon.exportName];
    const drawing = (data as Record<string, IconData>)[icon.exportName];
    if (!component || !drawing) {
      throw new Error(`The packages have no "${icon.name}". Run "npm run build:vue" in the repository root.`);
    }
    return { ...icon, component, data: drawing };
  })
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

export const categories = site.categories;
export const progress = site.progress;

const byName = new Map(icons.map((icon) => [icon.name, icon]));

export const findIcon = (name: string): LibraryIcon | undefined => byName.get(name);

/** For chrome and pages that need one particular icon. */
export const requireIcon = (name: string): LibraryIcon => {
  const icon = byName.get(name);
  if (!icon) throw new Error(`There is no icon called "${name}".`);
  return icon;
};

const index = createSearchIndex({ icons });

/** Matches on name, synonym and meaning, best first. Without a query: everything, by name. */
export const search = (query: string, category = ""): LibraryIcon[] =>
  searchIcons<LibraryIcon>(index, query.slice(0, 200), { category: category || undefined, limit: 1000 });

/** Icons the writer probably meant when nothing matches. */
export const suggest = (query: string): LibraryIcon[] =>
  suggestIcons(query).flatMap((name) => findIcon(name) ?? []);

/** Others drawn around the same subject, then the rest of the category. */
export const related = (icon: LibraryIcon, limit = 8): LibraryIcon[] => {
  const others = icons.filter((other) => other.name !== icon.name);
  const family = others.filter((other) => other.family === icon.family);
  const category = others.filter((other) => other.category === icon.category && other.family !== icon.family);
  return [...family, ...category].slice(0, limit);
};
