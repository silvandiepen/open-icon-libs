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
        <RouterLink :class="bemm('link')" to="/from-1x">Find a 1.x icon</RouterLink>
        <RouterLink :class="bemm('link')" to="/migrating">Moving from 1.x</RouterLink>
        <RouterLink :class="bemm('link')" to="/support">Support</RouterLink>
        <RouterLink :class="bemm('link')" to="/docs/contributing">Contributing</RouterLink>
        <a :class="bemm('link')" :href="REPOSITORY_URL">GitHub</a>
        <RouterLink :class="bemm('link')" to="/privacy">Privacy</RouterLink>
        <RouterLink :class="bemm('link')" to="/terms">Terms</RouterLink>
        <a :class="bemm('link')" :href="ISSUES_URL">Report a problem</a>
      </nav>
    </div>
  </footer>
</template>

<style lang="scss">
.site-footer {
  margin-top: auto;
  background: var(--color-ink);
  color: #fff;

  &__inner {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.75rem 2rem;
    padding: 3rem var(--page-padding);
  }

  &__text {
    max-width: 32ch;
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
