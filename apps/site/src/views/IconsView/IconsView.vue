<script setup lang="ts">
import { useBemm } from "bemm";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import IconGrid from "@/components/IconGrid";
import SettingsBar from "@/components/SettingsBar";
import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import { categories, icons, search, suggest } from "@/library/library";

const bemm = useBemm("icons-view", { includeBaseClass: true });
const route = useRoute();
const router = useRouter();

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const query = ref(text(route.query.q));
const category = ref(text(route.query.category));
const input = ref<HTMLInputElement>();

const results = computed(() => search(query.value, category.value));
const suggestions = computed(() => (results.value.length ? [] : suggest(query.value)));
const inOtherCategories = computed(() => (!results.value.length && category.value ? search(query.value).length : 0));

// The address keeps the search, so it can be shared and the back button returns to it.
watch([query, category], () => {
  const next = { ...(query.value ? { q: query.value } : {}), ...(category.value ? { category: category.value } : {}) };
  void router.replace({ path: "/icons", query: next });
});
watch(
  () => route.query,
  (value) => {
    if (route.path !== "/icons") return;
    query.value = text(value.q);
    category.value = text(value.category);
  },
);

const openFirst = (): void => {
  const first = results.value[0];
  if (query.value && first) void router.push(`/icons/${first.name}`);
};

const slash = (event: KeyboardEvent): void => {
  const typing = (event.target as Element).closest("input, textarea, select");
  if (event.key !== "/" || typing || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();
  input.value?.focus();
};
onMounted(() => window.addEventListener("keydown", slash));
onBeforeUnmount(() => window.removeEventListener("keydown", slash));

usePageMeta({
  title: "Icons",
  description: `Search all ${icons.length} Open Icon 2.0 icons by name, synonym or meaning, and set their width, size and colours.`,
  path: "/icons",
});
</script>

<template>
  <div :class="['page', bemm()]">
    <h1 class="page__title">Icons</h1>

    <div :class="bemm('filters')">
      <form role="search" @submit.prevent="openFirst">
        <label>
          <span class="visually-hidden">Search icons</span>
          <input
            ref="input"
            v-model="query"
            type="search"
            name="q"
            class="field"
            maxlength="200"
            autocomplete="off"
            placeholder="Search by name or meaning"
            @keydown.esc="query = ''"
          />
        </label>
      </form>
      <div :class="bemm('categories')" role="group" aria-label="Category">
        <button
          type="button"
          :class="['button', bemm('category'), category ? '' : 'button--selected']"
          :aria-pressed="!category"
          @click="category = ''"
        >
          All
        </button>
        <button
          v-for="entry in categories"
          :key="entry.id"
          type="button"
          :class="['button', bemm('category'), category === entry.id ? 'button--selected' : '']"
          :aria-pressed="category === entry.id"
          @click="category = entry.id"
        >
          {{ entry.label }}
        </button>
      </div>
    </div>

    <div :class="bemm('sheet')">
      <SettingsBar :class="bemm('settings')" />
      <p :class="bemm('count')" role="status">
        {{ results.length === icons.length ? `${icons.length} icons` : `${results.length} of ${icons.length} icons` }}
      </p>
      <IconGrid v-if="results.length" :icons="results" />
      <div v-else :class="bemm('empty')">
        <h2 class="page__heading">No icon matches “{{ query }}”</h2>
        <p v-if="inOtherCategories">
          Other categories have {{ inOtherCategories }}.
          <button type="button" class="button" @click="category = ''">Search all categories</button>
        </p>
        <p v-else>Try another word for what it means. 2.0 doesn't have every 1.x icon yet.</p>
        <template v-if="suggestions.length">
          <p>Did you mean one of these?</p>
          <IconGrid :icons="suggestions" />
        </template>
        <p><RouterLink class="page__link" to="/progress">See which drawings are still in 1.x</RouterLink></p>
      </div>
    </div>
  </div>
</template>

<style lang="scss">
.icons-view {
  gap: 1.25rem;

  &__filters,
  &__sheet,
  &__empty {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  &__categories {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  &__category {
    min-height: 2.5rem;
    padding: 0.25rem 0.75rem;
  }

  &__settings {
    position: sticky;
    top: 0;
    z-index: 2;
  }

  &__count {
    color: var(--color-quiet);
  }
}
</style>
