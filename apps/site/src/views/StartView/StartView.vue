<script setup lang="ts">
import { useBemm } from "bemm";

import CodeBlock from "@/components/CodeBlock";
import { DEFAULTS } from "@/composables/useIconSettings/useIconSettings";
import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import { REPOSITORY_URL } from "@/config/site";
import { snippet, FRAMEWORKS, type Framework } from "@/export/snippets";
import { requireIcon } from "@/library/library";

const bemm = useBemm("start-view", { includeBaseClass: true });
const bell = requireIcon("bell");
const examples = FRAMEWORKS.filter((entry) => entry.id !== "svg").map((entry) => ({
  ...entry,
  code: snippet(entry.id as Framework, bell, { ...DEFAULTS, size: 24, width: 6 }),
}));

const build = `git clone --branch 2.0 ${REPOSITORY_URL}.git
cd open-icon-libs
npm install
npm run build:vue
npm run build:react
npm run build:wc
npm run build:ng`;

const lookup = `import { loadIcon } from "open-icon/lookup";

const icon = await loadIcon("notification"); // the bell`;

const css = `:root {
  --icon-stroke-width: 6;
  --icon-stroke-color: #141518;
  --icon-stroke-color-secondary: #ed2024;
  --icon-fill: #ed2024;
  --icon-fill-opacity: 0.5;
  --icon-stroke-linecap: round;
  --icon-stroke-linejoin: round;
}`;

usePageMeta({
  title: "Get started",
  description: "Build the Open Icon 2.0 packages and use them in Vue, React, Angular, web components or plain SVG.",
  path: "/start",
});
</script>

<template>
  <div :class="['page', bemm()]">
    <div class="page__intro">
      <h1 class="page__title">Get started</h1>
      <p class="page__lead">One component per icon. Only the icons you import end up in your app.</p>
    </div>

    <section class="page__section">
      <h2 class="page__heading">Build 2.0 from the repository</h2>
      <p class="page__text">
        2.0 is not on npm yet. Until its beta is published, build it from the <code class="page__mono">2.0</code>
        branch. The published packages are 1.x.
      </p>
      <CodeBlock :code="build" label="build commands" />
    </section>

    <section v-for="example in examples" :key="example.id" class="page__section">
      <h2 class="page__heading">{{ example.label }}</h2>
      <CodeBlock :code="example.code" :label="`${example.label} example`" />
    </section>

    <section class="page__section">
      <h2 class="page__heading">Plain SVG</h2>
      <p class="page__text">
        Every <RouterLink class="page__link" to="/icons">icon page</RouterLink> gives you a file with your width
        and colours in it, ready for a design tool or a static page.
      </p>
    </section>

    <section class="page__section">
      <h2 class="page__heading">A name you only know while the app runs</h2>
      <CodeBlock :code="lookup" label="lookup example" />
    </section>

    <section class="page__section">
      <h2 class="page__heading">Set defaults with CSS</h2>
      <p class="page__text">
        The line width runs on the 72-unit grid; {{ DEFAULTS.width }} is the default. Lines follow the text colour
        until you set one. Write the width as a number, without a unit.
      </p>
      <CodeBlock :code="css" label="CSS variables" />
    </section>
  </div>
</template>

<style lang="scss">
.start-view {
  max-width: 54rem;
}
</style>
