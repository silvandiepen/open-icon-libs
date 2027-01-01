<script setup lang="ts">
import { useBemm } from "bemm";
import { computed, ref, shallowRef } from "vue";

import LegacyDrawing from "@/components/LegacyDrawing";
import SettingsBar from "@/components/SettingsBar";
import { useIconSettings } from "@/composables/useIconSettings/useIconSettings";
import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import { icons, progress } from "@/library/library";
import type { LegacyDrawing as Drawing } from "../../../plugins/siteData.model";

const bemm = useBemm("progress-view", { includeBaseClass: true });
const { settings } = useIconSettings();

const number = (value: number): string => value.toLocaleString("en");
const percent = ((progress.moved / progress.total) * 100).toFixed(1);

const PAGE = 96;
const pending = shallowRef<Drawing[]>();
const loading = ref(false);
const failed = ref(false);
const filter = ref("");
const count = ref(PAGE);

const matching = computed(() => {
  const words = filter.value.trim().toLowerCase();
  return (pending.value ?? []).filter((drawing) => drawing.source.toLowerCase().includes(words));
});

const load = async (): Promise<void> => {
  loading.value = true;
  failed.value = false;
  try {
    pending.value = (await import("virtual:site-legacy")).default;
  } catch (error) {
    console.error(error);
    failed.value = true;
  } finally {
    loading.value = false;
  }
};

usePageMeta({
  title: "Progress",
  description: `${progress.moved} of ${number(progress.total)} Open Icon source drawings have moved to 2.0. Compare each with its 1.x drawing.`,
  path: "/progress",
});
</script>

<template>
  <div :class="['page', bemm()]">
    <div class="page__intro">
      <h1 class="page__title">{{ progress.moved }} of {{ number(progress.total) }} drawings are in 2.0</h1>
      <progress :class="bemm('bar')" :max="progress.total" :value="progress.moved" aria-label="Drawings moved to 2.0" />
      <p class="page__lead">
        {{ percent }}% of the source drawings. Counted from the repository when this site was built.
      </p>
    </div>

    <section class="page__section">
      <h2 class="page__heading">By source folder</h2>
      <table :class="bemm('table')">
        <thead>
          <tr>
            <th :class="bemm('cell')" scope="col">Folder</th>
            <th :class="bemm('cell', 'number')" scope="col">In 2.0</th>
            <th :class="bemm('cell', 'number')" scope="col">Drawings</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="folder in progress.folders" :key="folder.folder">
            <th :class="bemm('cell')" scope="row">{{ folder.folder }}</th>
            <td :class="bemm('cell', 'number')">{{ folder.moved }}</td>
            <td :class="bemm('cell', 'number')">{{ number(folder.total) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="page__section">
      <h2 class="page__heading">1.x and 2.0 side by side</h2>
      <p class="page__text">Each pair shows the 1.x drawing on the left and the 2.0 icon on the right.</p>
      <SettingsBar :class="bemm('settings')" />
      <ul :class="bemm('pairs')" :style="{ '--progress-view-size': `${settings.size}px` }">
        <li v-for="icon in icons" :key="icon.name" :class="bemm('pair')">
          <RouterLink :class="bemm('pair-link')" :to="`/icons/${icon.name}`">
            <span :class="bemm('drawings')">
              <LegacyDrawing :svg="icon.legacySvg" :size="settings.size" />
              <component :is="icon.component" :size="settings.size" :class="bemm('new')" />
            </span>
            <span :class="bemm('name')">{{ icon.name }}</span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <section class="page__section">
      <h2 class="page__heading">Still only in 1.x</h2>
      <template v-if="pending">
        <label>
          <span class="visually-hidden">Filter the 1.x drawings by file name</span>
          <input v-model="filter" type="search" class="field" placeholder="Filter by file name" @input="count = PAGE" />
        </label>
        <p role="status">{{ number(matching.length) }} drawings</p>
        <ul :class="bemm('pending')">
          <li v-for="drawing in matching.slice(0, count)" :key="drawing.source" :class="bemm('old')">
            <LegacyDrawing :svg="drawing.svg" :size="settings.size" />
            <span :class="bemm('name')">{{ drawing.name }}</span>
          </li>
        </ul>
        <button v-if="matching.length > count" type="button" class="button" @click="count += PAGE">
          Show more ({{ number(matching.length - count) }} left)
        </button>
        <p v-if="!matching.length">No file name matches “{{ filter }}”.</p>
      </template>
      <template v-else>
        <p class="page__text">
          {{ number(progress.total - progress.moved) }} drawings have not moved yet. They are still available in 1.x.
        </p>
        <div class="page__actions">
          <button type="button" class="button" :disabled="loading" @click="load">
            {{ loading ? "Loading" : "Show them" }}
          </button>
          <p v-if="failed" role="alert">The drawings could not be loaded. Check your connection and try again.</p>
        </div>
      </template>
    </section>
  </div>
</template>

<style lang="scss">
.progress-view {
  &__bar {
    width: 100%;
    max-width: 40rem;
    height: 0.75rem;
    accent-color: var(--color-primary);
  }

  &__table {
    width: 100%;
    max-width: 32rem;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }

  &__cell {
    padding: 0.375rem 0;
    border-bottom: 1px solid var(--color-line);
    font-weight: 400;
    text-align: left;

    &--number {
      text-align: right;
    }
  }

  &__settings {
    position: sticky;
    top: 0;
    z-index: 2;
  }

  &__pairs,
  &__pending {
    display: grid;
    gap: 1px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__pairs {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, max(9rem, calc(var(--progress-view-size) * 2 + 2.5rem))), 1fr));
  }

  &__pending {
    grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
  }

  &__pair,
  &__old {
    display: flex;
    flex-direction: column;
    outline: 1px solid var(--color-line);
  }

  &__pair-link,
  &__old {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 1rem 0.5rem 0.625rem;
    color: inherit;
    text-decoration: none;
  }

  &__pair-link {
    &:hover {
      background: var(--color-tint);
    }

    &:focus-visible {
      outline-offset: -3px;
    }
  }

  &__drawings {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    margin: auto 0;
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
