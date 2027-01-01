import { describe, expect, it } from "vitest";

import { categories, icons, search } from "./library";

describe("library", () => {
  it("shows every icon without a query, and every icon of a category", () => {
    expect(search("")).toHaveLength(icons.length);
    const perCategory = categories.map(({ id }) => search("", id).length);
    expect(perCategory.reduce((sum, count) => sum + count, 0)).toBe(icons.length);
    expect(Math.min(...perCategory)).toBeGreaterThan(0);
  });
});
