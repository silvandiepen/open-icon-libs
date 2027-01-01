<script setup lang="ts">
import { useBemm } from "bemm";
import { computed } from "vue";
import { useRoute } from "vue-router";

import { useColorMode } from "@/composables/useColorMode/useColorMode";
import BrandLogo from "@/components/BrandLogo";

const route = useRoute();
const bemm = useBemm("site-header", { includeBaseClass: true });
const { mode, next } = useColorMode();
const label = computed(() => ({ auto: "Auto", light: "Light", dark: "Dark" })[mode.value]);

const links = [
  { to: "/icons", label: "Icons" },
  { to: "/start", label: "Get started" },
  { to: "/docs", label: "Docs" },
];
</script>

<template>
  <header :class="bemm()">
    <div :class="bemm('inner')">
      <!-- The home page opens with the large logo. -->
      <RouterLink v-if="route.path !== '/'" :class="bemm('brand')" to="/" aria-label="Open Icon, home">
        <BrandLogo :class="bemm('logo')" />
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
  background: var(--color-yellow);
  color: var(--color-ink);

  &__inner {
    display: flex;
    align-items: center;
    gap: clamp(0.5rem, 3vw, 1.5rem);
    min-height: 4rem;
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

  &__mode.button {
    padding-inline: 0.75rem;
  }

  // The logo has its own line width, so it stays the same when the icons change.
  &__logo {
    --icon-stroke-width: 5;
    width: 4.25rem;
  }

  &__mode,
  &__mode:hover {
    background: transparent;
  }

  &__mode {
    order: 2;
    margin-left: auto;
  }

  &__nav {
    display: flex;
    gap: 0.125rem;
    flex-wrap: nowrap;
  }

  &__link {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    min-height: 2.5rem;
    padding: 0 clamp(0.375rem, 2vw, 0.75rem);
    white-space: nowrap;
    border-radius: var(--border-radius);
    color: inherit;
    font-weight: 500;
    text-decoration: none;

    &:hover {
      background: rgb(35 31 32 / 8%);
    }

    &--current {
      background: var(--color-ink);
      color: #fff;
    }
  }
}
</style>
