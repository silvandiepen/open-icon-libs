// The icons that are a sign on a base, ready-made in `open-icon/combined`. They have no drawing of their own.
import list from "../../../../catalog/combined.json";
import { createSearchIndex, searchIcons } from "../../../../scripts/catalog/search.mjs";

import { findIcon, type LibraryIcon } from "./library";
import { combined, ownCorner, signs, type Place, type Sign } from "./signs";

export interface Combination {
  name: string;
  exportName: string;
  base: LibraryIcon;
  sign: Sign;
  /** In the middle, or empty for the base's own corner. */
  place: "" | "middle";
  /** The page of the base with this sign chosen. */
  to: { path: string; query: Record<string, string> };
  /** Made when first shown. */
  readonly component: LibraryIcon["component"];
}

const pascal = (name: string): string => name.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join("");

export const combinations: Combination[] = Object.entries(list as unknown as Record<string, [string, string, "middle"?]>).map(
  ([name, [baseName, signName, middle]]): Combination => {
    const place = middle ?? "";
    const base = findIcon(baseName);
    const sign = signs.find((entry) => entry.name === signName);
    if (!base || !sign) throw new Error(`catalog/combined.json: ${name} needs "${baseName}" and the sign "${signName}".`);
    return {
      name,
      exportName: `Icon${pascal(name)}`,
      base,
      sign,
      place,
      to: { path: `/icons/${base.name}`, query: { sign: sign.name, ...(place ? { at: place } : {}) } },
      get component() {
        return combined(base, sign, place).component;
      },
    };
  },
);

/** The ready-made icon for a choice, if there is one. */
export const readyMade = (base: LibraryIcon, sign: Sign, place: Place): Combination | undefined => {
  const wanted = place === ownCorner(base) ? "" : place;
  return combinations.find((entry) => entry.base === base && entry.sign === sign && entry.place === wanted);
};

/** Found by the ready-made name, and by what the base and the sign are also called. */
const entries = combinations.map((entry) => {
  const sign = findIcon(entry.sign.name);
  return {
    entry,
    name: entry.name,
    label: "",
    description: "",
    category: entry.base.category,
    family: "",
    aliases: [],
    tags: [entry.base.name, ...entry.base.aliases, entry.sign.name, ...(sign?.aliases ?? []), ...(sign?.tags ?? [])],
  };
});
const index = createSearchIndex({ icons: entries });

/** Like the search of the drawn icons. A category holds the combinations of its bases. */
export const searchCombinations = (query: string, category = ""): Combination[] =>
  searchIcons<(typeof entries)[number]>(index, query.slice(0, 200), { category: category || undefined, limit: combinations.length }).map(
    ({ entry }) => entry,
  );
