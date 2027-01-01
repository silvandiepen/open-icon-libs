<script setup lang="ts">
import { useBemm } from "bemm";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";

import IconGrid from "@/components/IconGrid";
import SettingsBar from "@/components/SettingsBar";
import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import { icons, progress } from "@/library/library";

const bemm = useBemm("home-view", { includeBaseClass: true });
const router = useRouter();
const query = ref("");
const SHOWN = 60;
const shown = computed(() => icons.slice(0, SHOWN));

const submit = (): void => {
  void router.push({ path: "/icons", query: query.value ? { q: query.value } : {} });
};

usePageMeta({
  title: "Open Icon: open source icons with a width you can set",
  description: "Open source icons drawn on a 72-unit grid. Set line width, size and colours, then copy for Vue, React, Angular, web components or SVG.",
  path: "/",
});
</script>

<template>
  <div :class="['page', bemm()]">
    <div class="page__intro">
      <h1 class="page__display">Icons you can make thin, heavy or anything between</h1>
      <p class="page__lead">
        Open Icon is an open source set drawn on a 72-unit grid. Move the width slider: every icon
        below is the real component, as 2.0 ships it.
      </p>
      <form :class="bemm('search')" role="search" @submit.prevent="submit">
        <label :class="bemm('search-label')">
          <span class="visually-hidden">Search icons</span>
          <input v-model="query" type="search" class="field" placeholder="Search by name or meaning" />
        </label>
        <button type="submit" class="button button--primary">Search</button>
      </form>
    </div>

    <div :class="bemm('sheet')">
      <SettingsBar :class="bemm('settings')" />
      <IconGrid :icons="shown" />
      <p v-if="icons.length > SHOWN">
        <RouterLink class="page__link" to="/icons">See all {{ icons.length }} icons</RouterLink>
      </p>
    </div>

    <section class="page__section">
      <h2 class="page__heading">2.0 is being built now</h2>
      <p class="page__text">
        {{ progress.moved }} of {{ progress.total.toLocaleString("en") }} source drawings are in 2.0 so far. The
        packages are not on npm yet; 1.x is.
      </p>
      <div class="page__actions">
        <RouterLink class="button" to="/progress">Follow the progress</RouterLink>
        <RouterLink class="button" to="/start">Get started</RouterLink>
        <RouterLink class="page__link" to="/migrating">Moving from 1.x</RouterLink>
      </div>
    </section>
  </div>
</template>

<style lang="scss">
.home-view {
  &__search {
    display: flex;
    gap: 0.5rem;
    max-width: 32rem;
    margin-top: 0.75rem;
  }

  &__search-label {
    flex: 1;
  }

  &__sheet {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  &__settings {
    position: sticky;
    top: 0;
    z-index: 2;
  }
}
</style>
