<script setup lang="ts">
import { useBemm } from "bemm";
import docs from "virtual:site-docs";

import ProseDoc from "@/components/ProseDoc";
import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import NotFoundView from "@/views/NotFoundView";

const props = defineProps<{ slug: string }>();
const bemm = useBemm("doc-view", { includeBaseClass: true });
const doc = Object.hasOwn(docs, props.slug) ? docs[props.slug] : undefined;

if (doc) {
  usePageMeta({
    title: doc.title,
    description: `${doc.title}: Open Icon documentation.`,
    path: props.slug === "migrating" ? "/migrating" : `/docs/${props.slug}`,
  });
}
</script>

<template>
  <NotFoundView v-if="!doc" />
  <div v-else :class="['page', bemm()]">
    <p v-if="slug !== 'migrating'"><RouterLink class="page__link" to="/docs">All docs</RouterLink></p>
    <ProseDoc :html="doc.html" />
  </div>
</template>

<style lang="scss">
.doc-view {
  gap: 1rem;
  max-width: 54rem;
}
</style>
