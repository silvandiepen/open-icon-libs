<script setup lang="ts">
import { useBemm } from "bemm";

import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";

const bemm = useBemm("not-found-view", { includeBaseClass: true });

usePageMeta({ title: "Page not found", description: "This page does not exist.", path: "/", noindex: true });
</script>

<template>
  <div :class="['page', bemm()]">
    <div class="page__intro">
      <h1 class="page__title">There is no page here</h1>
      <p class="page__lead">
        Check the address, or <RouterLink class="page__link" to="/icons">search the icons</RouterLink>.
      </p>
    </div>
  </div>
</template>
