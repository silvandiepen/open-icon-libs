<script setup lang="ts">
import { useBemm } from "bemm";
import type { RouteLocationRaw } from "vue-router";

import { useIconSettings } from "@/composables/useIconSettings/useIconSettings";
import type { IconComponent } from "vue-open-icon/create";

/** A drawn icon goes to its own page; a combination says where it opens and what it is made of. */
defineProps<{ icons: readonly { name: string; component: IconComponent; to?: RouteLocationRaw; title?: string }[] }>();
const bemm = useBemm("icon-grid", { includeBaseClass: true });
const { settings } = useIconSettings();
</script>

<template>
  <ul :class="bemm()" :style="{ '--icon-grid-size': `${settings.size}px` }">
    <li v-for="icon in icons" :key="icon.name" :class="bemm('item')">
      <RouterLink :class="bemm('link')" :to="icon.to ?? `/icons/${icon.name}`" :title="icon.title">
        <component :is="icon.component" :size="settings.size" :class="bemm('icon')" />
        <span :class="bemm('name')">{{ icon.name }}</span>
      </RouterLink>
    </li>
  </ul>
</template>

<style lang="scss">
.icon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, max(6.5rem, calc(var(--icon-grid-size) + 2.5rem))), 1fr));
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  list-style: none;

  &__item {
    display: flex;
    // Long lists only draw what is near the screen.
    content-visibility: auto;
    contain-intrinsic-size: auto 8.5rem;
  }

  &__link {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    min-width: 0;
    min-height: 8.5rem;
    padding: 1.5rem 0.5rem 0.75rem;
    border-radius: 1rem;
    color: inherit;
    text-decoration: none;

    &:hover {
      background: var(--color-yellow);
      color: var(--color-ink);
    }

    &:focus-visible {
      outline-offset: -3px;
    }

    &:hover .icon-grid__name {
      color: inherit;
    }
  }

  &__icon {
    flex-shrink: 0;
    margin: auto 0;
  }

  &__name {
    max-width: 100%;
    color: var(--color-quiet);
    font-size: 0.875rem;
    line-height: 1.3;
    overflow-wrap: anywhere;
    text-align: center;
  }
}
</style>
