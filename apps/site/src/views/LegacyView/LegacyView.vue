<script setup lang="ts">
import { useBemm } from "bemm";
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import drawings from "virtual:site-legacy";
import * as ready from "vue-open-icon/combined";

import LegacyDrawing from "@/components/LegacyDrawing";
import WidthSlider from "@/components/WidthSlider";
import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import { findIcon } from "@/library/library";

const bemm = useBemm("legacy-view", { includeBaseClass: true });
const route = useRoute();
const router = useRouter();

const PAGE = 120;
const SIZE = 48;
const total = drawings.length.toLocaleString("en");

const query = ref(typeof route.query.q === "string" ? route.query.q : "");
const count = ref(PAGE);
watch(query, (value) => {
  count.value = PAGE;
  void router.replace({ query: value ? { q: value } : {} });
});

/** File names and component names differ only in these. */
const plain = (value: string): string => value.toLowerCase().replace(/^icon[-_ ]?/, "").replace(/[-_ ]/g, "");
/** A retired drawing is replaced by a ready-made combination, which is shown on the page of its base. */
const combination = (name: string, base: string) => ({
  name,
  component: ready[`Icon${name.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join("")}` as keyof typeof ready],
  page: base,
});
const replacement = (name: string) => {
  const icon = findIcon(name);
  return icon && { name: icon.name, component: icon.component, page: icon.name };
};
const rows = drawings.map((drawing) => ({
  ...drawing,
  icon: drawing.base ? combination(drawing.replacement ?? "", drawing.base) : drawing.replacement ? replacement(drawing.replacement) : undefined,
  searched: plain(`${drawing.name} ${drawing.replacement ?? ""}`),
}));
const matching = computed(() => {
  const words = plain(query.value.trim());
  return rows.filter(({ searched }) => searched.includes(words));
});

usePageMeta({
  title: "Find a 1.x icon",
  description: `Look up any of the ${total} Open Icon 1.x names and see which 2.0 icon to use.`,
  path: "/from-1x",
});
</script>

<template>
  <div :class="['page', bemm()]">
    <div class="page__intro">
      <h1 class="page__title">Find a 1.x icon</h1>
      <p class="page__lead">
        Look up an old name to see the new one. <RouterLink class="page__link" to="/migrating">What else changes in 2.0</RouterLink>
      </p>
    </div>

    <div :class="bemm('tools')">
      <label :class="bemm('search')">
        <span>Old or new name</span>
        <input v-model="query" type="search" class="field" autocomplete="off" maxlength="200" placeholder="ui/folder-add" />
      </label>
      <WidthSlider />
    </div>

    <p role="status">{{ matching.length.toLocaleString("en") }} of {{ total }} names</p>
    <ul :class="bemm('list')">
      <li v-for="row in matching.slice(0, count)" :key="row.name" :class="bemm('row')">
        <span :class="bemm('side')">
          <LegacyDrawing :svg="row.svg" :size="SIZE" />
          <span class="page__mono">{{ row.name }}</span>
        </span>
        <RouterLink v-if="row.icon" :class="bemm('side', 'new')" :to="`/icons/${row.icon.page}`">
          <component :is="row.icon.component" :size="SIZE" />
          <span>
            <span class="page__mono">{{ row.icon.name }}</span>
            <small v-if="row.status === 'similar'" :class="bemm('note')">Replaced by a similar drawing</small>
            <small v-if="row.status === 'combined'" :class="bemm('note')">Ready-made in <code>vue-open-icon/combined</code></small>
          </span>
        </RouterLink>
        <span v-else :class="bemm('side')">
          <span><strong>Not in 2.0</strong><small :class="bemm('note')">{{ row.note }}</small></span>
        </span>
      </li>
    </ul>
    <button v-if="matching.length > count" type="button" class="button" @click="count += PAGE">
      Show more ({{ (matching.length - count).toLocaleString("en") }} left)
    </button>
    <p v-if="!matching.length">No name matches “{{ query }}”.</p>
  </div>
</template>

<style lang="scss">
.page.legacy-view {
  gap: 1.5rem;
}

.legacy-view {
  &__tools {
    display: grid;
    gap: 1.5rem;
    max-width: 40rem;
  }

  &__search {
    display: grid;
    gap: 0.375rem;
  }

  &__list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 30rem), 1fr));
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    border-radius: var(--border-radius);
    background: var(--color-tint);
    content-visibility: auto;
    contain-intrinsic-size: auto 5rem;
  }

  &__side {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-width: 0;
    padding: 1rem;
    border-radius: var(--border-radius);
    color: inherit;
    overflow-wrap: anywhere;
    text-decoration: none;

    > svg {
      flex-shrink: 0;
    }

    &--new:hover {
      background: var(--color-yellow);
      color: var(--color-ink);
    }
  }

  &__note {
    display: block;
    font-size: 0.8125rem;
  }
}
</style>
