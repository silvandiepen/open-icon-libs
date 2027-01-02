import { describe, expect, it } from "vitest";

import { combinations, readyMade, searchCombinations } from "./combinations";
import { findIcon, icons, requireIcon } from "./library";
import { combined, ownCorner, placesFor, signs } from "./signs";

const sign = (name: string) => signs.find((entry) => entry.name === name)!;
const names = (query: string, category = "") => searchCombinations(query, category).map(({ name }) => name);

describe("combinations", () => {
  it("holds the ready-made icons apart from the drawn ones", () => {
    expect(combinations).toHaveLength(141);
    expect(combinations.filter(({ name }) => findIcon(name))).toEqual([]);
    expect(icons).toHaveLength(1168);
  });

  it("finds them by name and by the words for the sign", () => {
    expect(names("folder add")).toEqual(expect.arrayContaining(["folder-add", "folder-add-corner"]));
    expect(names("file heart")[0]).toMatch(/^file-heart/);
    expect(names("package out")[0]).toBe("package-out");
    expect(names("message star")).toContain("message-star");
    expect(names("folder plus")).toContain("folder-add");
    expect(names("folder add", "files").length).toBeGreaterThan(0);
    expect(names("folder add", "commerce")).toEqual([]);
    expect(names("submarine")).toEqual([]);
  });

  it("opens each on its base, with the sign and the place filled in", () => {
    expect(searchCombinations("file-add")[0].to).toEqual({ path: "/icons/file", query: { sign: "add", at: "middle" } });
    expect(searchCombinations("file-add-corner")[0].to).toEqual({ path: "/icons/file", query: { sign: "add" } });
    expect(searchCombinations("package-in")[0].to).toEqual({ path: "/icons/package", query: { sign: "arrow-down" } });
  });

  it("knows which choice is ready-made", () => {
    const file = requireIcon("file");
    expect(readyMade(file, sign("add"), "middle")?.name).toBe("file-add");
    expect(readyMade(file, sign("add"), "")?.name).toBe("file-add-corner");
    expect(readyMade(file, sign("add"), ownCorner(file) as "bottom-right")?.name).toBe("file-add-corner");
    expect(readyMade(file, sign("add"), "top-left")).toBeUndefined();
    expect(readyMade(requireIcon("bell"), sign("add"), "")).toBeUndefined();
  });

  it("offers the middle only where there is room for it", () => {
    const places = (name: string) => placesFor(requireIcon(name)).map(({ value }) => value);
    expect(places("folder")).toContain("middle");
    expect(places("menu")).not.toContain("middle");
    const folder = requireIcon("folder");
    expect(combined(folder, sign("add"), "middle").data.nodes.every(({ cut }) => !cut)).toBe(true);
    expect(combined(folder, sign("add")).data.nodes.some(({ cut }) => cut)).toBe(true);
  });
});
