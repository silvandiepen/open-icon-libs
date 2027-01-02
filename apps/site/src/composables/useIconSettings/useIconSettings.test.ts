import { describe, expect, it } from "vitest";

import { DEFAULTS, normalizeSettings, styleVariables } from "./useIconSettings";

describe("icon settings", () => {
  it("keeps the width between 2 and 8", () => {
    expect(normalizeSettings({ width: 1 }).width).toBe(2);
    expect(normalizeSettings({ width: 40 }).width).toBe(8);
    expect(normalizeSettings({}).width).toBe(5);
  });

  it("drops stored values that are not colours or known line ends", () => {
    const settings = normalizeSettings({ line: 'red" onload="x', accent: "#00ff00", cap: "pointy", size: "big" });
    expect(settings.line).toBe("");
    expect(settings.accent).toBe("#00ff00");
    expect(settings.cap).toBe("");
    expect(settings.size).toBe(DEFAULTS.size);
  });

  it("writes only the properties that differ from the defaults", () => {
    expect(styleVariables(DEFAULTS)).toEqual({});
    expect(styleVariables({ ...DEFAULTS, fill: "#ff0000", fillOpacity: 0.5 })).toEqual({
      "--icon-fill": "#ff0000",
      "--icon-fill-opacity": "0.5",
    });
    expect(styleVariables({ ...DEFAULTS, fillOpacity: 0.5 })).toEqual({});
  });
});
