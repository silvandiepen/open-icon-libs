import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import IconsView from "./IconsView.vue";

const open = async (path: string) => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:rest(.*)*", component: { render: () => null } }] });
  await router.push(path);
  const wrapper = mount(IconsView, { global: { plugins: [router] } });
  await vi.waitFor(() => expect(wrapper.find("#with-a-sign").exists()).toBe(true), { timeout: 10_000 });
  await flushPromises();
  return { wrapper, router };
};

describe("IconsView", () => {
  it("shows the icons with a sign as their own group, linking to the base", async () => {
    const { wrapper } = await open("/icons?q=folder%20add");
    expect(wrapper.get("[role=status]").text()).toBe("0 icons, 2 with a sign");
    expect(wrapper.get("#with-a-sign").text()).toBe("Icons with a sign");
    expect(wrapper.findAll(".icons-view__group--made a").map((link) => link.attributes("href"))).toEqual([
      "/icons/folder?sign=add&at=middle",
      "/icons/folder?sign=add",
    ]);
    expect(wrapper.text()).not.toContain("No icon matches");
  });

  it("opens the first of them with Enter when no drawn icon matches", async () => {
    const { wrapper, router } = await open("/icons?q=package%20out");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/icons/package?sign=arrow-up");
  });
});
