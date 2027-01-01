<script setup lang="ts">
import { useBemm } from "bemm";

import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import { REPOSITORY_URL } from "@/config/site";

const bemm = useBemm("terms-view", { includeBaseClass: true });

usePageMeta({ title: "Terms", description: "The terms for using Open Icon and this website.", path: "/terms" });
</script>

<template>
  <div :class="['page', bemm()]">
    <div class="page__intro">
      <h1 class="page__title">Terms</h1>
      <p class="page__lead">The icons are free to use, also in commercial work.</p>
      <p>Updated 1 January 2027</p>
    </div>
    <section class="page__section">
      <h2 class="page__heading">The icons</h2>
      <p class="page__text">
        Open Icon is published under the <a class="page__link" :href="`${REPOSITORY_URL}/blob/master/LICENSE`">MIT licence</a>. You may use, change and share the icons. Keep the licence text with copies of the library; an app or design that uses icons needs no credit on screen.
      </p>
      <p class="page__text">
        Some icons show things that belong to others, such as a product shape. The licence does not give you rights to someone else’s brand.
      </p>
    </section>
    <section class="page__section">
      <h2 class="page__heading">This website</h2>
      <p class="page__text">
        You may link to it and use what you make with it. Please don’t present the site itself or the Open Icon logo as your own.
      </p>
    </section>
    <section class="page__section">
      <h2 class="page__heading">No warranty</h2>
      <p class="page__text">
        The icons and the site are provided as they are. Nothing here limits rights the law gives you that can’t be limited.
      </p>
    </section>
  </div>
</template>

<style lang="scss">
.page.terms-view {
  gap: 2rem;
  max-width: 54rem;
}
</style>
