<script setup lang="ts">
import { useBemm } from "bemm";
import { nextTick, ref, watch } from "vue";
import { useRoute } from "vue-router";

import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { useIconSettings } from "@/composables/useIconSettings/useIconSettings";

const bemm = useBemm("app", { includeBaseClass: true });
const { rootStyle } = useIconSettings();
const route = useRoute();
const main = ref<HTMLElement>();

// After moving to another page, reading starts at its content instead of at the old link.
watch(
  () => route.path,
  async (_path, previous) => {
    // The first navigation comes from "/" with no view yet; leave focus alone then.
    if (previous === undefined || !document.activeElement || document.activeElement === document.body) return;
    await nextTick();
    main.value?.focus({ preventScroll: true });
  },
);

const skip = (): void => main.value?.focus();
</script>

<template>
  <div :class="bemm()" :style="rootStyle">
    <button type="button" :class="['button', bemm('skip')]" @click="skip">Skip to content</button>
    <SiteHeader />
    <main ref="main" :class="bemm('main')" tabindex="-1">
      <RouterView :key="route.path" />
    </main>
    <SiteFooter />
  </div>
</template>

<style lang="scss">
.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;

  &__skip {
    position: absolute;
    top: 0.5rem;
    left: 0.5rem;
    z-index: 3;
    background: var(--color-background);
    transform: translateY(-200%);

    &:focus-visible {
      transform: none;
    }
  }

  &__main:focus {
    outline: none;
  }
}
</style>
