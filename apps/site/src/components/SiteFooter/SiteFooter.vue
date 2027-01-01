<script setup lang="ts">
import { useBemm } from "bemm";

import { ISSUES_URL, REPOSITORY_URL } from "@/config/site";

const bemm = useBemm("site-footer", { includeBaseClass: true });
</script>

<template>
  <footer :class="bemm()">
    <div :class="bemm('inner')">
      <p :class="bemm('text')">Open Icon is free and open source, under the MIT licence.</p>
      <nav :class="bemm('nav')" aria-label="Footer">
        <RouterLink :class="bemm('link')" to="/support">Support</RouterLink>
        <RouterLink :class="bemm('link')" to="/docs/contributing">Contributing</RouterLink>
        <a :class="bemm('link')" :href="REPOSITORY_URL">GitHub</a>
        <a :class="bemm('link')" :href="ISSUES_URL">Report a problem</a>
      </nav>
    </div>
  </footer>
</template>

<style lang="scss">
.site-footer {
  margin-top: auto;
  border-top: 1px solid var(--color-line);

  &__inner {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.75rem 2rem;
    max-width: var(--page-width);
    margin: 0 auto;
    padding: 1.5rem var(--page-padding) 2rem;
  }

  &__text {
    color: var(--color-quiet);
  }

  &__nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.25rem;
  }

  &__link {
    color: inherit;
    text-underline-offset: 0.2em;
  }
}
</style>
