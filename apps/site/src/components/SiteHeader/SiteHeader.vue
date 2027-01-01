<script setup lang="ts">
import { useBemm } from "bemm";
import { computed } from "vue";

import { useColorMode } from "@/composables/useColorMode/useColorMode";
import { requireIcon } from "@/library/library";

const bemm = useBemm("site-header", { includeBaseClass: true });
const { mode, next } = useColorMode();
const label = computed(() => ({ auto: "Auto", light: "Light", dark: "Dark" })[mode.value]);
const mark = requireIcon("star").component;

const links = [
  { to: "/icons", label: "Icons" },
  { to: "/progress", label: "Progress" },
  { to: "/start", label: "Get started" },
  { to: "/migrating", label: "Moving from 1.x" },
  { to: "/docs", label: "Docs" },
];
</script>

<template>
  <header :class="bemm()">
    <div :class="bemm('inner')">
      <RouterLink :class="bemm('brand')" to="/">
        <component :is="mark" :size="26" />
        <span>Open Icon</span>
      </RouterLink>
      <button type="button" :class="['button', bemm('mode')]" @click="next">
        <span class="visually-hidden">Colour mode: </span>{{ label }}
      </button>
      <nav :class="bemm('nav')" aria-label="Pages">
        <RouterLink v-for="link in links" :key="link.to" :class="bemm('link')" :to="link.to" active-class="site-header__link--current">
          {{ link.label }}
        </RouterLink>
      </nav>
    </div>
  </header>
</template>

<style lang="scss">
.site-header {
  border-bottom: 1px solid var(--color-line);

  &__inner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 1.5rem;
    max-width: var(--page-width);
    margin: 0 auto;
    padding: 0.5rem var(--page-padding);
  }

  &__brand {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    color: inherit;
    font-size: 1.125rem;
    font-weight: 600;
    text-decoration: none;
  }

  &__mode {
    order: 2;
    margin-left: auto;
    min-width: 5rem;
  }

  &__nav {
    display: flex;
    gap: 0.25rem;
    order: 3;
    width: 100%;
    overflow-x: auto;
    // Room for the focus ring inside the scrolling box.
    padding: 0.25rem;
  }

  &__link {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    min-height: 2.5rem;
    padding: 0 0.625rem;
    border-radius: var(--border-radius);
    color: var(--color-quiet);
    text-decoration: none;

    &:hover {
      color: var(--color-foreground);
    }

    &--current {
      background: var(--color-tint);
      color: var(--color-foreground);
    }
  }
}

@media (min-width: 52rem) {
  .site-header {
    &__nav {
      order: 1;
      width: auto;
    }
  }
}
</style>
