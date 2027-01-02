import { computed, reactive, watch } from "vue";

import type { IconDisplaySettings } from "./useIconSettings.model";

export const LIMITS = {
  width: { min: 2, max: 8, step: 0.5 },
  size: { min: 16, max: 128, step: 4 },
} as const;

export const DEFAULTS: IconDisplaySettings = {
  width: 5,
  size: 48,
  line: "",
  accent: "",
  fill: "",
  fillSecondary: "",
  fillOpacity: 1,
  cap: "",
  join: "",
};

/** The colours of the source drawings: a red accent and fill area. */
export const DRAWING_COLORS = { accent: "#ed2024", fill: "#ed2024", fillOpacity: 0.5 } as const;

const STORAGE_KEY = "open-icon-settings";
const COLOR = /^#[0-9a-f]{6}$/i;

const clamp = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const color = (value: unknown): string => (typeof value === "string" && COLOR.test(value) ? value : "");
const oneOf = <T extends string>(value: unknown, options: readonly T[]): T | "" =>
  options.includes(value as T) ? (value as T) : "";

/** Stored values are checked: they end up in styles and in copied code. */
export const normalizeSettings = (value: unknown): IconDisplaySettings => {
  const stored = (value && typeof value === "object" ? value : {}) as Partial<IconDisplaySettings>;
  return {
    width: clamp(stored.width, LIMITS.width.min, LIMITS.width.max, DEFAULTS.width),
    size: clamp(stored.size, LIMITS.size.min, LIMITS.size.max, DEFAULTS.size),
    line: color(stored.line),
    accent: color(stored.accent),
    fill: color(stored.fill),
    fillSecondary: color(stored.fillSecondary),
    fillOpacity: clamp(stored.fillOpacity, 0, 1, DEFAULTS.fillOpacity),
    cap: oneOf(stored.cap, ["butt", "round", "square"] as const),
    join: oneOf(stored.join, ["miter", "round", "bevel"] as const),
  };
};

/** The custom properties that differ from the library's defaults, without the width. */
export const styleVariables = (settings: IconDisplaySettings): Record<string, string> => {
  const entries: [string, string][] = [
    ["--icon-stroke-color", settings.line],
    ["--icon-stroke-color-secondary", settings.accent],
    ["--icon-fill", settings.fill],
    ["--icon-fill-secondary", settings.fillSecondary],
    ["--icon-fill-opacity", settings.fill && settings.fillOpacity < 1 ? String(settings.fillOpacity) : ""],
    ["--icon-stroke-linecap", settings.cap],
    ["--icon-stroke-linejoin", settings.join],
  ];
  return Object.fromEntries(entries.filter(([, value]) => value !== ""));
};

const read = (): IconDisplaySettings => {
  try {
    return normalizeSettings(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"));
  } catch (error) {
    // Storage can be blocked, and an old value can be unreadable. Neither should stop the site.
    console.warn("Could not read the saved icon settings.", error);
    return { ...DEFAULTS };
  }
};

const settings = reactive<IconDisplaySettings>(read());

watch(settings, (value) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch (error) {
    console.warn("Could not save the icon settings.", error);
  }
});

export const useIconSettings = () => ({
  settings,
  /** Set on the app root, so every icon on the page follows. */
  rootStyle: computed(() => ({
    "--icon-stroke-width": String(settings.width),
    ...styleVariables(settings),
  })),
  changed: computed(() => JSON.stringify(settings) !== JSON.stringify(DEFAULTS)),
  reset: () => Object.assign(settings, DEFAULTS),
});
