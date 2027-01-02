// Signs that can be put on an icon, and the icons made that way.
import { combineIcons, IconExclamation, IconOff, SIGN_NAMES, type SignPlace } from "open-icon/combine";
import type { IconData } from "open-icon/render";
import { createIcon, type IconComponent } from "vue-open-icon/create";

import { findIcon, type LibraryIcon } from "./library";

export interface Sign {
  name: string;
  exportName: string;
  /** Module the sign is imported from. */
  from: string;
  data: IconData;
  component: IconComponent;
}

export interface CombinedIcon {
  data: IconData;
  component: IconComponent;
}

const own: Record<string, [string, IconData]> = { off: ["IconOff", IconOff], exclamation: ["IconExclamation", IconExclamation] };

export const signs: Sign[] = SIGN_NAMES.flatMap((name) => {
  const icon = findIcon(name);
  if (!own[name] && !icon) return [];
  const [exportName, data] = own[name] ?? [icon!.exportName, icon!.data];
  const from = own[name] ? "open-icon/combine" : `open-icon/icons/${name}`;
  return [{ name, exportName, from, data, component: createIcon(data) }];
});

const made = new Map<string, CombinedIcon>();

/** Where a sign can be put: empty is the icon's own place. */
export type Place = "" | SignPlace;

const PLACES: { value: Place; label: string }[] = [
  { value: "", label: "Default" },
  { value: "top-left", label: "Top left" },
  { value: "top-right", label: "Top right" },
  { value: "bottom-left", label: "Bottom left" },
  { value: "bottom-right", label: "Bottom right" },
  { value: "middle", label: "Middle" },
];

/** The places an icon offers: the middle only where it has an open area. */
export const placesFor = (icon: LibraryIcon): typeof PLACES => PLACES.filter(({ value }) => value !== "middle" || icon.data.sign?.middle);

/** The corner a sign takes when none is chosen. */
export const ownCorner = (icon: LibraryIcon): string => icon.data.sign?.at ?? "bottom-right";

/** Made once per combination, so the component stays the same between renders. */
export const combined = (icon: LibraryIcon, sign: Sign, at: Place = ""): CombinedIcon => {
  const key = `${icon.name} ${sign.name} ${at}`;
  let result = made.get(key);
  if (!result) {
    const data = combineIcons(icon.data, sign.data, { at: at || undefined });
    result = { data, component: createIcon(data) };
    made.set(key, result);
  }
  return result;
};
