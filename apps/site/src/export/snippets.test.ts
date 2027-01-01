import { describe, expect, it } from "vitest";

import { DEFAULTS } from "@/composables/useIconSettings/useIconSettings";

import { snippet, type Framework } from "./snippets";

const bell = { name: "bell", exportName: "IconBell", label: "Notifications" };
const FRAMEWORKS: Framework[] = ["vue", "react", "angular", "wc"];
const chosen = { ...DEFAULTS, size: 24, width: 6.5, accent: "#ed2024" };

describe("snippet", () => {
  it.each(FRAMEWORKS)("puts the chosen settings in the %s code", (framework) => {
    const code = snippet(framework, bell, chosen);
    expect(code).toContain("6.5");
    expect(code).toContain("24");
    expect(code).toContain("--icon-stroke-color-secondary");
    expect(code).toContain("Notifications");
  });

  it.each(FRAMEWORKS)("leaves default settings out of the %s code", (framework) => {
    const code = snippet(framework, bell, DEFAULTS);
    expect(code).not.toContain("width");
    expect(code).not.toContain("--icon");
  });

  it("imports one icon", () => {
    expect(snippet("vue", bell, DEFAULTS)).toContain('import { IconBell } from "vue-open-icon/icons";');
    expect(snippet("angular", bell, DEFAULTS)).toContain('from "open-icon/icons/bell";');
  });
});
