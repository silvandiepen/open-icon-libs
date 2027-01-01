<script setup lang="ts">
import { useBemm } from "bemm";

import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import { REPOSITORY_URL } from "@/config/site";

const bemm = useBemm("privacy-view", { includeBaseClass: true });

usePageMeta({ title: "Privacy", description: "What open-icon.org stores and sends: nothing about you.", path: "/privacy" });
</script>

<template>
  <div :class="['page', bemm()]">
    <div class="page__intro">
      <h1 class="page__title">Privacy</h1>
      <p class="page__lead">Open Icon collects nothing about you.</p>
      <p>Updated 1 January 2027</p>
    </div>
    <section class="page__section">
      <h2 class="page__heading">This website</h2>
      <p class="page__text">
        No account, no cookies, no analytics, no advertising.
      </p>
      <p class="page__text">
        Your choices for the icons, such as line width and colours, and for light or dark are kept in your own browser. They are not sent anywhere. Clear the site data in your browser to remove them.
      </p>
      <p class="page__text">
        The site is hosted by Cloudflare. Like any host it handles technical data, such as your IP address and the page you ask for, to deliver and protect the site.
      </p>
    </section>
    <section class="page__section">
      <h2 class="page__heading">The packages</h2>
      <p class="page__text">
        The icons are part of your own app. They send nothing and load nothing from us.
      </p>
    </section>
    <section class="page__section">
      <h2 class="page__heading">GitHub</h2>
      <p class="page__text">
        If you open an issue or a pull request on <a class="page__link" :href="REPOSITORY_URL">GitHub</a>, it is public, and the privacy policy of GitHub applies.
      </p>
    </section>
    <section class="page__section">
      <h2 class="page__heading">Changes</h2>
      <p class="page__text">
        If this changes, this page and its date change first.
      </p>
    </section>
  </div>
</template>

<style lang="scss">
.page.privacy-view {
  gap: 2rem;
  max-width: 54rem;
}
</style>
