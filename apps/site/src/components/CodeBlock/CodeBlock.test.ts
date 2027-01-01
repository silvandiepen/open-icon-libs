import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import CodeBlock from "./CodeBlock.vue";

describe("CodeBlock", () => {
  afterEach(() => vi.restoreAllMocks());

  it("copies the code and says so", async () => {
    const wrapper = mount(CodeBlock, { props: { code: "<IconBell />", label: "Vue code" } });
    await wrapper.get("button").trigger("click");
    await vi.waitFor(() => expect(wrapper.get("button").text()).toBe("Copied"));
    expect(await navigator.clipboard.readText()).toBe("<IconBell />");
  });

  it("says what to do when the browser refuses", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    const wrapper = mount(CodeBlock, { props: { code: "x", label: "code" } });
    await wrapper.get("button").trigger("click");
    await vi.waitFor(() => expect(wrapper.text()).toContain("Select the code and copy it"));
  });
});
