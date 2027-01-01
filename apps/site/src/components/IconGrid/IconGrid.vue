<script setup lang="ts">
import { useBemm } from "bemm";

import { useIconSettings } from "@/composables/useIconSettings/useIconSettings";
import type { LibraryIcon } from "@/library/library";

defineProps<{ icons: LibraryIcon[] }>();
const bemm = useBemm("icon-grid", { includeBaseClass: true });
const { settings } = useIconSettings();
</script>

<template>
  <ul :class="bemm()" :style="{ '--icon-grid-size': `${settings.size}px` }">
    <li v-for="icon in icons" :key="icon.name" :class="bemm('item')">
      <RouterLink :class="bemm('link')" :to="`/icons/${icon.name}`">
        <component :is="icon.component" :size="settings.size" :class="bemm('icon')" />
        <span :class="bemm('name')">{{ icon.name }}</span>
      </RouterLink>
    </li>
  </ul>
</template>

<style lang="scss">
// A specimen sheet: hairlines between the cells, nothing around the icons.
.icon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, max(6.5rem, calc(var(--icon-grid-size) + 2rem))), 1fr));
  margin: 0;
  padding: 1px 0 0 1px;
  list-style: none;

  &__item {
    display: flex;
    margin: -1px 0 0 -1px;
    border: 1px solid var(--color-line);
  }

  &__link {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    min-height: 7.5rem;
    padding: 1.25rem 0.5rem 0.625rem;
    color: inherit;
    text-decoration: none;

    &:hover {
      background: var(--color-tint);
    }

    &:focus-visible {
      outline-offset: -3px;
    }
  }

  &__icon {
    margin: auto 0;
    flex-shrink: 0;
  }

  &__name {
    max-width: 100%;
    color: var(--color-quiet);
    font-size: 0.8125rem;
    overflow-wrap: anywhere;
    text-align: center;
  }
}
</style>
