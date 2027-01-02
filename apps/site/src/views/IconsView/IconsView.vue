<script setup lang="ts">
import { useBemm } from "bemm";
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import IconGrid from "@/components/IconGrid";
import StylePanel from "@/components/StylePanel";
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
// The icons with a sign come after the drawn ones, so the first view does not wait for them.
const combinations = shallowRef<typeof import("@/library/combinations")>();
void import("@/library/combinations").then((loaded) => (combinations.value = loaded));
const withSign = (text: string, within = "") => combinations.value?.searchCombinations(text, within) ?? [];

const made = computed(() =>
  withSign(query.value, category.value).map((entry) => ({
    name: entry.name,
    to: entry.to,
    title: `${entry.base.name} + ${entry.sign.name}${entry.place ? ", in the middle" : ""}`,
    get component() {
      return entry.component;
    },
  })),
);
const found = computed(() => results.value.length + made.value.length);
const suggestions = computed(() => (found.value ? [] : suggest(query.value)));
const inOtherCategories = computed(() => (!found.value && category.value ? search(query.value).length + withSign(query.value).length : 0));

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
  const drawn = results.value[0];
  const first = drawn ? `/icons/${drawn.name}` : made.value[0]?.to;
  if (query.value && first) void router.push(first);
};

const slash = (event: KeyboardEvent): void => {
  const typing = (event.target as Element).closest("input, textarea, select");
  if (event.key !== "/" || typing || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();
  input.value?.focus();
};
onMounted(() => window.addEventListener("keydown", slash));
onBeforeUnmount(() => window.removeEventListener("keydown", slash));

const counts = new Map<string, number>();
for (const icon of icons) counts.set(icon.category, (counts.get(icon.category) ?? 0) + 1);
const current = computed(() => categories.find((entry) => entry.id === category.value));
const styleOpen = ref(false);

/** Everything at once is easier to look through per category. */
const groups = categories.map((entry) => ({ ...entry, icons: search("", entry.id) }));

usePageMeta({
  title: "Icons",
  description: `Search all ${icons.length} Open Icon 2.0 icons by name, synonym or meaning, and set their width, size and colours.`,
  path: "/icons",
});
</script>

<template>
  <div :class="bemm()">
    <aside :class="bemm('side')">
      <nav aria-label="Category">
        <ul :class="bemm('categories')">
          <li>
            <button type="button" :class="bemm('category', ['', category ? '' : 'current'])" :aria-pressed="!category" @click="category = ''">
              <span>All icons</span><span :class="bemm('number')">{{ icons.length }}</span>
            </button>
          </li>
          <li v-for="entry in categories" :key="entry.id">
            <button
              type="button"
              :class="bemm('category', ['', category === entry.id ? 'current' : ''])"
              :aria-pressed="category === entry.id"
              @click="category = entry.id"
            >
              <span>{{ entry.label }}</span><span :class="bemm('number')">{{ counts.get(entry.id) ?? 0 }}</span>
            </button>
          </li>
        </ul>
      </nav>
    </aside>

    <div :class="bemm('main')">
      <form role="search" :class="bemm('search')" @submit.prevent="openFirst">
        <label :class="bemm('search-label')">
          <span class="visually-hidden">Search icons</span>
          <input
            ref="input"
            v-model="query"
            type="search"
            name="q"
            :class="bemm('search-input')"
            maxlength="200"
            autocomplete="off"
            placeholder="Search"
            @keydown.esc="query = ''"
          />
        </label>
        <button type="button" :class="['button', bemm('style-button')]" :aria-expanded="styleOpen" @click="styleOpen = !styleOpen">Style</button>
      </form>
      <label :class="bemm('pick')">
        <span class="visually-hidden">Category</span>
        <select v-model="category" class="field">
          <option value="">All icons ({{ icons.length }})</option>
          <option v-for="entry in categories" :key="entry.id" :value="entry.id">{{ entry.label }} ({{ counts.get(entry.id) ?? 0 }})</option>
        </select>
      </label>

      <div :class="bemm('heading')">
        <h1 :class="bemm('title')">{{ current?.label ?? "All icons" }}</h1>
        <p :class="bemm('count')" role="status">{{ results.length }} {{ results.length === 1 ? "icon" : "icons" }}<template v-if="made.length">, {{ made.length }} with a sign</template></p>
      </div>

      <template v-if="!query && !category">
        <section v-for="group in groups" :key="group.id" :class="bemm('group')" :aria-labelledby="`category-${group.id}`">
          <h2 :id="`category-${group.id}`" :class="bemm('group-title')">{{ group.label }}</h2>
          <IconGrid :icons="group.icons" />
        </section>
      </template>
      <IconGrid v-else-if="results.length" :icons="results" />
      <section v-if="made.length" :class="bemm('group', 'made')" aria-labelledby="with-a-sign">
        <h2 id="with-a-sign" :class="bemm('group-title')">Icons with a sign</h2>
        <p :class="bemm('note')">Each is made from two icons, a base and a sign. They come ready-made and are not counted with the drawn ones.</p>
        <IconGrid :icons="made" />
      </section>
      <div v-if="combinations && !found" :class="bemm('empty')">
        <h2 class="page__heading">No icon matches “{{ query }}”</h2>
        <p v-if="inOtherCategories">
          Other categories have {{ inOtherCategories }}.
          <button type="button" class="button" @click="category = ''">Search all categories</button>
        </p>
        <p v-else>Try another word for what it means.</p>
        <template v-if="suggestions.length">
          <p>Did you mean one of these?</p>
          <IconGrid :icons="suggestions" />
        </template>
        <p><RouterLink class="page__link" to="/from-1x">Look up a 1.x name</RouterLink></p>
      </div>
    </div>

    <aside :class="bemm('style', ['', styleOpen ? 'open' : ''])">
      <StylePanel />
    </aside>
  </div>
</template>

<style lang="scss">
.icons-view {
  display: grid;
  gap: 1rem;
  padding: 1rem var(--page-padding) var(--section-gap);

  &__side {
    display: none;
  }

  &__main {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-width: 0;
  }

  &__search {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    gap: 0.5rem;
    padding-block: 0.5rem;
    background: var(--color-background);
  }

  &__search-label {
    flex: 1;
    min-width: 0;
  }

  &__search-input {
    width: 100%;
    min-height: 3.5rem;
    padding: 0 1.25rem;
    border: 0;
    border-radius: var(--border-radius);
    background: var(--color-tint);
    color: inherit;
    font: inherit;
    font-size: 1.25rem;
  }

  &__style-button {
    min-height: 3.5rem;
  }

  &__heading {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
  }

  &__title {
    font-size: 1.75rem;
  }

  &__count,
  &__number {
    color: var(--color-quiet);
    font-variant-numeric: tabular-nums;
  }

  &__categories {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__category {
    display: flex;
    justify-content: space-between;
    width: 100%;
    min-height: 2.5rem;
    align-items: center;
    padding: 0 0.75rem;
    border: 0;
    border-radius: 0.5rem;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;

    &:hover {
      background: var(--color-tint);
    }

    &--current,
    &--current:hover {
      background: var(--color-yellow);
      color: var(--color-ink);
    }

    &--current .icons-view__number {
      color: inherit;
    }
  }

  &__style {
    display: none;

    // On a phone it sits at the bottom, so the icons stay in view while they change.
    &--open {
      position: fixed;
      inset: auto 0 0;
      z-index: 3;
      display: block;
      max-height: 55vh;
      overflow-y: auto;
      padding: 1.25rem var(--page-padding) 1.5rem;
      border-radius: 1.25rem 1.25rem 0 0;
      background: var(--color-background);
      box-shadow: 0 0 2rem rgb(0 0 0 / 25%);
    }
  }

  &__group + &__group {
    margin-top: 2.5rem;
  }

  // Below search results, which are not a group of their own.
  .icon-grid + &__group--made {
    margin-top: 1.5rem;
  }

  &__note {
    margin: -0.25rem 0 0.75rem;
    color: var(--color-quiet);
  }

  &__group-title {
    margin: 0 0 0.75rem;
    font-size: 1.25rem;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
}

@media (min-width: 64rem) {
  .icons-view {
    grid-template-columns: 14rem minmax(0, 1fr) 17rem;
    gap: 2.5rem;

    &__side,
    &__style,
    &__style--open {
      position: sticky;
      inset: 1.5rem auto auto;
      display: block;
      align-self: start;
      max-height: calc(100vh - 3rem);
      overflow-y: auto;
      padding: 0;
      border-radius: 0;
      background: none;
      box-shadow: none;
    }

    &__style {
      padding-top: 0.5rem;
    }

    &__style-button,
    &__pick {
      display: none;
    }
  }
}
</style>
