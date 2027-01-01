import { describe, expect, it } from "vitest";

import { toHex } from "./staticSvg";

describe("toHex", () => {
  it("writes computed colours the way design tools read them", () => {
    expect(toHex("rgb(237, 32, 36)")).toBe("#ed2024");
    expect(toHex("rgba(0, 0, 0, 0)")).toBe("none");
    expect(toHex("rgba(0, 0, 0, 0.5)")).toBe("rgba(0, 0, 0, 0.5)");
    expect(toHex("none")).toBe("none");
  });
});
