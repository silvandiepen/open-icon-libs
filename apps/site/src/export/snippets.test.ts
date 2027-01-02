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

  it.each(FRAMEWORKS)("keeps the names apart for an exclamation mark on the exclamation icon in the %s code", (framework) => {
    const icon = { name: "exclamation", exportName: "IconExclamation", label: "Exclamation" };
    const code = snippet(framework, icon, DEFAULTS, { name: "exclamation", exportName: "IconExclamation", from: "open-icon/combine" });
    const imported = [...code.matchAll(/import \{ ([^}]+) \}/g)].flatMap(([, names]) => names.split(", ").map((name) => name.split(" as ").at(-1)));
    expect(new Set(imported).size).toBe(imported.length);
    expect(code).toContain(framework === "wc" ? 'sign="exclamation"' : "combineIcons(IconExclamation, IconExclamationSign)");
  });

  it.each(FRAMEWORKS)("imports a ready-made combination in one line in the %s code", (framework) => {
    const ready = { name: "file-add", exportName: "IconFileAdd", label: "File", from: "combined/file-add" };
    const code = snippet(framework, ready, DEFAULTS);
    const library = { vue: "vue-open-icon", react: "react-open-icon", angular: "open-icon", wc: "open-icon" }[framework];
    expect(code).toContain(`import { IconFileAdd } from "${library}/combined/file-add";`);
    expect(code).not.toContain("combineIcons");
    if (framework === "wc") expect(code).toContain('name="file-add"');
  });

  it.each(FRAMEWORKS)("puts the chosen place in the %s code", (framework) => {
    const add = { name: "add", exportName: "IconAdd", from: "open-icon/icons/add" };
    const code = snippet(framework, bell, DEFAULTS, add, undefined, "top-left");
    expect(code).toContain(framework === "wc" ? 'sign-at="top-left"' : 'combineIcons(IconBell, IconAdd, { at: "top-left" })');
    expect(snippet(framework, bell, DEFAULTS, add)).not.toContain("at:");
  });

  it.each(FRAMEWORKS)("adds the movement and its styles to the %s code", (framework) => {
    const code = snippet(framework, bell, DEFAULTS, undefined, "own");
    expect(code).toContain('motion="own"');
    expect(code).toContain(framework === "wc" ? "motion: motionCss" : "open-icon/motion.css");
    expect(snippet(framework, bell, DEFAULTS)).not.toContain("motion");
  });
});
