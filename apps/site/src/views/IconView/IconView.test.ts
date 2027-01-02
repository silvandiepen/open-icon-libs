import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import IconView from "./IconView.vue";

const open = async (name: string, query = "") => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:rest(.*)*", component: { render: () => null } }] });
  await router.push(`/icons/${name}${query}`);
  const wrapper = mount(IconView, { props: { name }, global: { plugins: [router] } });
  await flushPromises();
  const choose = async (legend: string, label: string) => {
    const group = wrapper.findAll("fieldset").find((entry) => entry.find("legend").text() === legend)!;
    await group.findAll("label").find((entry) => entry.text() === label)!.get("input").setValue();
    await flushPromises();
  };
  return { wrapper, router, choose, code: () => wrapper.get("pre").text() };
};

describe("IconView", () => {
  it("opens with the sign and place of the address", async () => {
    const { code } = await open("file", "?sign=add&at=middle");
    expect(code()).toContain('import { IconFileAdd } from "vue-open-icon/combined/file-add";');
  });

  it("writes the chosen place to the address and the code", async () => {
    const page = await open("bell", "?sign=add");
    await page.choose("Where it goes", "Top left");
    expect(page.router.currentRoute.value.query).toEqual({ sign: "add", at: "top-left" });
    expect(page.code()).toContain('combineIcons(IconBell, IconAdd, { at: "top-left" })');
  });

  it("drops a sign or place that does not exist here", async () => {
    const { router } = await open("menu", "?sign=add&at=middle");
    expect(router.currentRoute.value.query).toEqual({ sign: "add" });
    const other = await open("menu", "?sign=dragon&at=top-left");
    expect(other.router.currentRoute.value.query).toEqual({});
  });
});
