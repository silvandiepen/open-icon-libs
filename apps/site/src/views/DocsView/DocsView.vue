<script setup lang="ts">
import { useBemm } from "bemm";
import docs from "virtual:site-docs";

import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";

const bemm = useBemm("docs-view", { includeBaseClass: true });
const GUIDES = ["about", "philosophy", "authoring", "api", "release-notes", "contributing"];
const groups = [
  { title: "Guides", slugs: GUIDES },
  { title: "Packages", slugs: Object.keys(docs).filter((slug) => slug !== "migrating" && !GUIDES.includes(slug)) },
];

usePageMeta({
  title: "Docs",
  description: "Open Icon guides, the API, release notes and a page for each package.",
  path: "/docs",
});
</script>

<template>
  <div :class="['page', bemm()]">
    <div class="page__intro">
      <h1 class="page__title">Docs</h1>
      <p class="page__lead">
        These pages come from the repository and mostly describe 1.x. For 2.0, see
        <RouterLink class="page__link" to="/start">Get started</RouterLink> and
        <RouterLink class="page__link" to="/migrating">Moving from 1.x</RouterLink>.
      </p>
    </div>
    <section v-for="group in groups" :key="group.title" class="page__section">
      <h2 class="page__heading">{{ group.title }}</h2>
      <ul :class="bemm('list')">
        <li v-for="slug in group.slugs" :key="slug">
          <RouterLink class="page__link" :to="`/docs/${slug}`">{{ docs[slug].title }}</RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<style lang="scss">
.docs-view {
  max-width: 54rem;

  &__list {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
}
</style>
