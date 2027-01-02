<script setup lang="ts">
import { useBemm } from "bemm";
import { useRouter } from "vue-router";

/** HTML rendered at build time from Markdown in this repository. */
defineProps<{ html: string }>();
const bemm = useBemm("prose", { includeBaseClass: true });
const router = useRouter();

// Links within the site go through the router instead of reloading.
const follow = (event: MouseEvent): void => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const href = (event.target as Element).closest("a")?.getAttribute("href");
  if (!href?.startsWith("/")) return;
  event.preventDefault();
  void router.push(href);
};
</script>

<template>
  <div :class="bemm()" @click="follow" v-html="html" />
</template>

<style lang="scss">
.prose {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
  overflow-wrap: break-word;

  &__h1 {
    font-size: var(--font-size-title);
  }

  &__h2 {
    margin-top: 1.5rem;
    font-size: var(--font-size-heading);
  }

  &__h3,
  &__h4 {
    margin-top: 0.5rem;
    font-size: 1.125rem;
  }

  &__p,
  &__ul,
  &__ol,
  &__blockquote {
    max-width: 70ch;
    margin: 0;
  }

  &__ul,
  &__ol {
    padding-left: 1.25rem;
  }

  &__a {
    color: var(--color-accent);
    text-underline-offset: 0.2em;
  }

  &__code {
    font-family: var(--font-family-code);
    font-size: 0.875em;
  }

  &__pre {
    margin: 0;
    padding: 1rem;
    overflow: auto;
    border-radius: var(--border-radius);
    background: var(--color-tint);
    line-height: 1.6;
  }

  &__table {
    display: block;
    max-width: 100%;
    overflow-x: auto;
    border-collapse: collapse;
  }

  &__th,
  &__td {
    min-width: 9rem;
    padding: 0.5rem 1rem 0.5rem 0;
    border-bottom: 1px solid var(--color-line);
    text-align: left;
    vertical-align: top;
  }
}
</style>
