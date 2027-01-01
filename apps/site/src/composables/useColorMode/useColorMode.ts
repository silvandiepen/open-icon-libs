import { ref, watchEffect } from "vue";

export type ColorMode = "auto" | "light" | "dark";

const STORAGE_KEY = "open-icon-color-mode";

const read = (): ColorMode => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "auto";
  } catch (error) {
    console.warn("Could not read the saved colour mode.", error);
    return "auto";
  }
};

const mode = ref<ColorMode>(read());

watchEffect(() => {
  const root = document.documentElement;
  for (const attribute of ["data-theme", "data-color-mode"]) {
    if (mode.value === "auto") root.removeAttribute(attribute);
    else root.setAttribute(attribute, mode.value);
  }
  try {
    localStorage.setItem(STORAGE_KEY, mode.value);
  } catch (error) {
    console.warn("Could not save the colour mode.", error);
  }
});

export const useColorMode = () => ({
  mode,
  next: () => {
    mode.value = mode.value === "auto" ? "light" : mode.value === "light" ? "dark" : "auto";
  },
});
