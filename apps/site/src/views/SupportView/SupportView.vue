<script setup lang="ts">
import { useBemm } from "bemm";

import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import { ISSUES_URL } from "@/config/site";

const bemm = useBemm("support-view", { includeBaseClass: true });

usePageMeta({ title: "Support", description: "Get help with Open Icon, report a problem or ask for an icon.", path: "/support" });
</script>

<template>
  <div :class="['page', bemm()]">
    <div class="page__intro">
      <h1 class="page__title">Support</h1>
      <p class="page__lead">Questions, problems and icon requests go to the project's issues on GitHub.</p>
    </div>
    <section class="page__section">
      <h2 class="page__heading">What helps</h2>
      <p class="page__text">
        Name the package and version, the framework you use, and the icon. For a drawing problem, add the size and
        line width you saw it at.
      </p>
      <div class="page__actions">
        <a class="button button--primary" :href="ISSUES_URL">Open GitHub issues</a>
      </div>
    </section>
  </div>
</template>

<style lang="scss">
.support-view {
  max-width: 54rem;
}
</style>
