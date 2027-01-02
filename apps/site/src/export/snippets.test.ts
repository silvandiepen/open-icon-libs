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

  it.each(FRAMEWORKS)("combines the icon with a sign in the %s code", (framework) => {
    const add = { name: "add", exportName: "IconAdd", from: "open-icon/icons/add" };
    const code = snippet(framework, bell, DEFAULTS, add);
    expect(code).toContain('import { combineIcons } from "open-icon/combine";');
    expect(code).toContain('import { IconBell } from "open-icon/icons/bell";');
    expect(code).toContain('import { IconAdd } from "open-icon/icons/add";');
    expect(code).toContain(framework === "wc" ? 'sign="add"' : "combineIcons(IconBell, IconAdd)");
    const off = snippet(framework, bell, DEFAULTS, { name: "off", exportName: "IconOff", from: "open-icon/combine" });
    expect(off).toContain('import { combineIcons, IconOff } from "open-icon/combine";');
  });

  it.each(FRAMEWORKS)("imports an icon that is its own sign once in the %s code", (framework) => {
    const code = snippet(framework, bell, DEFAULTS, { name: "bell", exportName: "IconBell", from: "open-icon/icons/bell" });
    expect(code.match(/import \{ IconBell \}/g)).toHaveLength(1);
    expect(code).toContain(framework === "wc" ? "icons: [IconBell]," : "combineIcons(IconBell, IconBell)");
  });

  it.each(FRAMEWORKS)("adds the movement and its styles to the %s code", (framework) => {
    const code = snippet(framework, bell, DEFAULTS, undefined, "own");
    expect(code).toContain('motion="own"');
    expect(code).toContain(framework === "wc" ? "motion: motionCss" : "open-icon/motion.css");
    expect(snippet(framework, bell, DEFAULTS)).not.toContain("motion");
  });
});
