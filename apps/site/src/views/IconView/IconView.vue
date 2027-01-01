<script setup lang="ts">
import { useBemm } from "bemm";
import { computed, ref, watch } from "vue";

import CodeBlock from "@/components/CodeBlock";
import IconGrid from "@/components/IconGrid";
import LegacyDrawing from "@/components/LegacyDrawing";
import SettingsBar from "@/components/SettingsBar";
import { styleVariables, useIconSettings } from "@/composables/useIconSettings/useIconSettings";
import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import { downloadBlob, svgToPng } from "@/export/download";
import { FRAMEWORKS, snippet } from "@/export/snippets";
import { staticSvg } from "@/export/staticSvg";
import { categories, findIcon, related } from "@/library/library";
import NotFoundView from "@/views/NotFoundView";

const props = defineProps<{ name: string }>();
const bemm = useBemm("icon-view", { includeBaseClass: true });
const { settings } = useIconSettings();

const icon = findIcon(props.name);
const category = categories.find((entry) => entry.id === icon?.category);

const SIZES = [16, 20, 24, 32];
const grid = ref(true);
const framework = ref<(typeof FRAMEWORKS)[number]["id"]>("vue");

const svg = ref("");
watch(
  settings,
  () => {
    if (!icon) return;
    const variables = { "--icon-stroke-width": String(settings.width), ...styleVariables(settings) };
    svg.value = staticSvg(icon.data, { size: settings.size, variables });
  },
  { immediate: true },
);

const code = computed(() => {
  if (!icon) return "";
  return framework.value === "svg" ? svg.value : snippet(framework.value, icon, settings);
});

const PNG_SIZES = [64, 128, 256, 512, 1024];
const pngSize = ref(512);
const downloadError = ref("");

const downloadSvg = (): void => {
  downloadBlob(new Blob([svg.value], { type: "image/svg+xml" }), `${props.name}.svg`);
};

const downloadPng = async (): Promise<void> => {
  downloadError.value = "";
  try {
    downloadBlob(await svgToPng(svg.value, pngSize.value, settings.line || "#000000"), `${props.name}-${pngSize.value}.png`);
  } catch (error) {
    console.error(error);
    downloadError.value = "The PNG could not be made in this browser. Download the SVG instead.";
  }
};

if (icon) {
  usePageMeta({ title: `${icon.label} icon`, description: icon.description, path: `/icons/${icon.name}` });
}
</script>

<template>
  <NotFoundView v-if="!icon" />
  <div v-else :class="['page', bemm()]">
    <div class="page__intro">
      <RouterLink class="page__link" to="/icons">All icons</RouterLink>
      <h1 class="page__title">{{ icon.label }}</h1>
      <p class="page__mono">{{ icon.name }}</p>
    </div>

    <SettingsBar :class="bemm('settings')" />

    <div :class="bemm('top')">
      <div :class="bemm('preview')">
        <div :class="bemm('canvas', ['', grid ? 'grid' : ''])">
          <component :is="icon.component" size="100%" :label="`${icon.label} icon, large`" />
        </div>
        <label :class="bemm('check')">
          <input v-model="grid" type="checkbox" />
          Show the drawing grid
        </label>
      </div>

      <div :class="bemm('facts')">
        <section class="page__section">
          <h2 class="page__heading">When to use it</h2>
          <p class="page__text">{{ icon.description }}</p>
        </section>
        <dl :class="bemm('list')">
          <dt :class="bemm('term')">Category</dt>
          <dd :class="bemm('detail')">
            <RouterLink class="page__link" :to="{ path: '/icons', query: { category: icon.category } }">
              {{ category?.label ?? icon.category }}
            </RouterLink>
          </dd>
          <dt :class="bemm('term')">Also called</dt>
          <dd :class="bemm('detail')">{{ icon.aliases.join(", ") }}</dd>
          <dt :class="bemm('term')">Search words</dt>
          <dd :class="bemm('detail')">{{ icon.tags.join(", ") }}</dd>
          <dt :class="bemm('term')">1.x drawing</dt>
          <dd :class="bemm('detail', 'legacy')">
            <LegacyDrawing :svg="icon.legacySvg" :size="40" />
            <span class="page__mono">{{ icon.source }}</span>
          </dd>
        </dl>
      </div>
    </div>

    <section class="page__section">
      <h2 class="page__heading">Small sizes, light and dark</h2>
      <div :class="bemm('modes')">
        <div v-for="mode in ['light', 'dark']" :key="mode" :class="bemm('mode', mode)" role="group" :aria-label="`On a ${mode} background`">
          <figure v-for="size in SIZES" :key="size" :class="bemm('sample')">
            <component :is="icon.component" :size="size" />
            <figcaption :class="bemm('caption')">{{ size }}</figcaption>
          </figure>
          <figure v-if="!SIZES.includes(settings.size)" :class="bemm('sample')">
            <component :is="icon.component" :size="settings.size" />
            <figcaption :class="bemm('caption')">{{ settings.size }}</figcaption>
          </figure>
        </div>
      </div>
    </section>

    <section class="page__section">
      <h2 class="page__heading">Copy</h2>
      <div class="page__actions" role="group" aria-label="Framework">
        <button
          v-for="entry in FRAMEWORKS"
          :key="entry.id"
          type="button"
          :class="['button', framework === entry.id ? 'button--selected' : '']"
          :aria-pressed="framework === entry.id"
          @click="framework = entry.id"
        >
          {{ entry.label }}
        </button>
      </div>
      <CodeBlock :code="code" :label="`${FRAMEWORKS.find((entry) => entry.id === framework)?.label} code`" />
      <p class="page__text">
        The code uses the 2.0 packages, which are not on npm yet. The SVG works on its own.
      </p>
    </section>

    <section class="page__section">
      <h2 class="page__heading">Download</h2>
      <div class="page__actions">
        <button type="button" class="button button--primary" @click="downloadSvg">Download SVG</button>
        <button type="button" class="button" @click="downloadPng">Download PNG</button>
        <label :class="bemm('check')">
          PNG size
          <select v-model.number="pngSize" :class="['field', bemm('png-size')]">
            <option v-for="size in PNG_SIZES" :key="size" :value="size">{{ size }}px</option>
          </select>
        </label>
      </div>
      <p class="page__text">
        A PNG has no text colour to follow, so its lines are black unless you pick a line colour.
      </p>
      <p v-if="downloadError" role="alert">{{ downloadError }}</p>
    </section>

    <section class="page__section">
      <h2 class="page__heading">Related icons</h2>
      <IconGrid :icons="related(icon)" />
    </section>
  </div>
</template>

<style lang="scss">
.icon-view {
  &__settings {
    position: sticky;
    top: 0;
    z-index: 2;
  }

  &__top {
    display: grid;
    gap: 2rem;
  }

  &__preview {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }

  &__canvas {
    width: 100%;
    max-width: 26rem;
    aspect-ratio: 1;
    border: 1px solid var(--color-line);

    // The 72-unit grid the icons are drawn on, one line every 9 units.
    &--grid {
      background-image:
        linear-gradient(to right, var(--color-line) 1px, transparent 1px),
        linear-gradient(to bottom, var(--color-line) 1px, transparent 1px);
      background-size: 12.5% 12.5%;
    }
  }

  &__check {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
  }

  &__png-size {
    width: auto;
  }

  &__facts {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  &__list {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.75rem 1.5rem;
    margin: 0;
  }

  &__term {
    color: var(--color-quiet);
  }

  &__detail {
    margin: 0;
    overflow-wrap: anywhere;

    &--legacy {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
    }
  }

  &__modes {
    display: grid;
    gap: 0.75rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  }

  &__mode {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 1.75rem;
    padding: 1.25rem 1.5rem;
    border: 1px solid var(--color-line);
    border-radius: var(--border-radius);

    &--light {
      background: var(--color-light);
      color: var(--color-dark);
    }

    &--dark {
      background: var(--color-dark);
      color: var(--color-light);
    }
  }

  &__sample {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
  }

  &__caption {
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
  }
}

@media (min-width: 52rem) {
  .icon-view__top {
    grid-template-columns: minmax(0, 26rem) minmax(0, 1fr);
  }
}
</style>
