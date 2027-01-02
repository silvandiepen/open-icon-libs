<script setup lang="ts">
import { useBemm } from "bemm";
import { playMotion, type Motion } from "open-icon/motion";
import { computed, ref, useTemplateRef, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import CodeBlock from "@/components/CodeBlock";
import IconGrid from "@/components/IconGrid";
import MotionPicker from "@/components/MotionPicker";
import SegmentedControl from "@/components/SegmentedControl";
import SignPicker from "@/components/SignPicker";
import StylePanel from "@/components/StylePanel";
import { styleVariables, useIconSettings } from "@/composables/useIconSettings/useIconSettings";
import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import { downloadBlob, svgToPng } from "@/export/download";
import { FRAMEWORKS, snippet } from "@/export/snippets";
import { staticSvg } from "@/export/staticSvg";
import { readyMade } from "@/library/combinations";
import { categories, findIcon, related } from "@/library/library";
import { combined, ownCorner, placesFor, signs, type Place } from "@/library/signs";
import NotFoundView from "@/views/NotFoundView";

const props = defineProps<{ name: string }>();
const bemm = useBemm("icon-view", { includeBaseClass: true });
const { settings } = useIconSettings();

const icon = findIcon(props.name);
const category = categories.find((entry) => entry.id === icon?.category);

const SIZES = [16, 20, 24, 32];
const grid = ref(false);
const framework = ref<(typeof FRAMEWORKS)[number]["id"]>("vue");

// The chosen sign and its place are in the address, so a link opens the same thing.
const route = useRoute();
const router = useRouter();
const places = icon ? placesFor(icon) : [];
const signFrom = (value: unknown): string => signs.find((entry) => entry.name === value)?.name ?? "";
const placeFrom = (value: unknown): Place => places.find((entry) => entry.value === value)?.value ?? "";

const signName = ref(signFrom(route.query.sign));
const chosenPlace = ref<string>(placeFrom(route.query.at));
const sign = computed(() => signs.find((entry) => entry.name === signName.value));
/** The slash runs across the whole icon, so it has no place to choose. */
const placeable = computed(() => Boolean(sign.value) && signName.value !== "off");
const place = computed(() => (placeable.value ? placeFrom(chosenPlace.value) : ""));

watch([signName, place], () => {
  if (route.path !== `/icons/${props.name}`) return;
  void router.replace({ query: { ...(signName.value ? { sign: signName.value } : {}), ...(place.value ? { at: place.value } : {}) } });
  // At once too: a link with a place that does not exist here is put right.
}, { immediate: true });
watch(
  () => route.query,
  (query) => {
    if (route.path !== `/icons/${props.name}`) return;
    signName.value = signFrom(query.sign);
    if (placeable.value) chosenPlace.value = placeFrom(query.at);
  },
);

/** The icon as shown: with the chosen sign, or as it is. */
const shown = computed(() => (icon && sign.value ? combined(icon, sign.value, place.value) : icon));
const ready = computed(() => (icon && sign.value ? readyMade(icon, sign.value, place.value) : undefined));
const fileName = computed(() => {
  if (!icon || !sign.value) return props.name;
  if (ready.value) return ready.value.name;
  const moved = place.value && place.value !== ownCorner(icon) ? `-${place.value}` : "";
  return `${props.name}-${sign.value.name}${moved}`;
});

const motion = ref<"" | "own" | Motion>("");
const stage = useTemplateRef<HTMLElement>("stage");
const play = (): void => {
  if (stage.value) void playMotion(stage.value);
};

const svg = ref("");
watch(
  [settings, shown],
  () => {
    if (!shown.value) return;
    const variables = { "--icon-stroke-width": String(settings.width), ...styleVariables(settings) };
    svg.value = staticSvg(shown.value.data, { size: settings.size, variables });
  },
  { immediate: true },
);

const code = computed(() => {
  if (!icon) return "";
  if (framework.value === "svg") return svg.value;
  const moves = motion.value || undefined;
  if (ready.value) return snippet(framework.value, { ...ready.value, label: icon.label, from: `combined/${ready.value.name}` }, settings, undefined, moves);
  return snippet(framework.value, icon, settings, sign.value, moves, place.value || undefined);
});

const PNG_SIZES = [64, 128, 256, 512, 1024];
const pngSize = ref(512);
const downloadError = ref("");

const downloadSvg = (): void => {
  downloadBlob(new Blob([svg.value], { type: "image/svg+xml" }), `${fileName.value}.svg`);
};

const downloadPng = async (): Promise<void> => {
  downloadError.value = "";
  try {
    downloadBlob(await svgToPng(svg.value, pngSize.value, settings.line || "#000000"), `${fileName.value}-${pngSize.value}.png`);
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
  <div v-else :class="bemm()">
    <div :class="bemm('top')">
      <div ref="stage" :class="bemm('stage', ['', grid ? 'grid' : ''])">
        <component :is="shown!.component" size="100%" :class="bemm('large')" :motion="motion || undefined" motion-on="click" :label="`${icon.label} icon, large`" />
        <label :class="bemm('grid-toggle')"><input v-model="grid" type="checkbox" /> Drawing grid</label>
      </div>

      <div :class="bemm('info')">
        <header :class="bemm('header')">
          <RouterLink :class="bemm('category')" :to="{ path: '/icons', query: { category: icon.category } }">{{ category?.label ?? icon.category }}</RouterLink>
          <h1 :class="bemm('title')">{{ icon.label }}</h1>
          <p :class="bemm('description')">{{ icon.description }}</p>
        </header>

        <section :class="bemm('copy')" aria-labelledby="icon-sign">
          <h2 id="icon-sign" :class="bemm('label')">Add a sign</h2>
          <SignPicker v-model="signName" />
          <SegmentedControl v-if="placeable" v-model="chosenPlace" legend="Where it goes" :options="places" />
        </section>

        <section :class="bemm('copy')" aria-labelledby="icon-motion">
          <h2 id="icon-motion" :class="bemm('label')">Make it move</h2>
          <MotionPicker v-model="motion" :icon="shown!.component" @play="play" />
        </section>

        <section :class="bemm('copy')" aria-label="Use this icon">
          <div :class="bemm('row')" role="group" aria-label="Framework">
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
          <p v-if="framework === 'svg' && motion" :class="bemm('quiet')">The SVG file stands still. Use one of the packages for movement.</p>
          <p v-if="framework !== 'svg'" :class="bemm('quiet')">The 2.0 packages are not on npm yet. The SVG works on its own.</p>
          <div :class="bemm('row')">
            <button type="button" class="button button--primary" @click="downloadSvg">Download SVG</button>
            <button type="button" class="button" @click="downloadPng">Download PNG</button>
            <label>
              <span class="visually-hidden">PNG size</span>
              <select v-model.number="pngSize" :class="['field', bemm('png-size')]">
                <option v-for="size in PNG_SIZES" :key="size" :value="size">{{ size }} px</option>
              </select>
            </label>
          </div>
          <p v-if="downloadError" role="alert">{{ downloadError }}</p>
        </section>
      </div>

      <StylePanel :class="bemm('style')" />
    </div>

    <section :class="bemm('sizes')" aria-label="Small sizes">
      <div v-for="mode in ['light', 'dark']" :key="mode" :class="bemm('mode', mode)" role="group" :aria-label="`On a ${mode} background`">
        <figure v-for="size in SIZES" :key="size" :class="bemm('sample')">
          <component :is="shown!.component" :size="size" />
          <figcaption>{{ size }}</figcaption>
        </figure>
      </div>
    </section>

    <section :class="bemm('facts')">
      <p v-if="icon.aliases.length"><strong>Also found as</strong> {{ [...icon.aliases, ...icon.tags].join(", ") }}</p>
      <p v-if="icon.formerly.length">
        <strong>In 1.x</strong>
        <RouterLink class="page__link" :to="{ path: '/from-1x', query: { q: icon.formerly[0] } }">{{ icon.formerly.join(", ") }}</RouterLink>
      </p>
      <p v-else><strong>New in 2.0</strong></p>
    </section>

    <section :class="bemm('related')">
      <h2 class="page__heading">More like this</h2>
      <IconGrid :icons="related(icon)" />
    </section>
  </div>
</template>

<style lang="scss">
.icon-view {
  display: flex;
  flex-direction: column;
  gap: clamp(2rem, 4vw, 3.5rem);
  padding-bottom: var(--section-gap);

  &__top {
    display: grid;
    gap: 2rem;
  }

  // The same yellow as the header, so the icon stands on one large surface.
  &__stage {
    position: relative;
    display: grid;
    place-items: center;
    padding: clamp(1.5rem, 6vw, 5rem) var(--page-padding) 4rem;
    background-color: var(--color-yellow);
    color: var(--color-ink);
  }

  &__large {
    width: min(100%, 34rem);
    height: auto;
    aspect-ratio: 1;
  }

  // The 72-unit grid the icons are drawn on, one line every 9 units.
  &__stage--grid &__large {
    background-image:
      linear-gradient(to right, rgb(35 31 32 / 25%) 1px, transparent 1px),
      linear-gradient(to bottom, rgb(35 31 32 / 25%) 1px, transparent 1px);
    background-size: 12.5% 12.5%;
    box-shadow: 1px 1px 0 rgb(35 31 32 / 25%);
  }

  &__grid-toggle {
    position: absolute;
    bottom: 0.5rem;
    left: var(--page-padding);
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    accent-color: var(--color-ink);
  }

  &__info,
  &__copy {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-width: 0;
  }

  &__info,
  &__style {
    padding-inline: var(--page-padding);
  }

  &__info {
    gap: 2rem;
  }

  &__header {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  &__category {
    align-self: flex-start;
    color: inherit;
    text-underline-offset: 0.2em;
  }

  &__title {
    font-size: var(--font-size-title);
    letter-spacing: -0.02em;
  }

  &__description {
    max-width: 40ch;
    font-size: 1.25rem;
  }

  &__label {
    font-size: 1.125rem;
  }

  &__quiet {
    color: var(--color-quiet);
    font-size: 0.9375rem;
  }

  &__row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  &__png-size {
    width: auto;
  }

  &__sizes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  }

  &__mode {
    display: flex;
    justify-content: center;
    align-items: flex-end;
    gap: clamp(1.5rem, 5vw, 3.5rem);
    padding: 2.5rem var(--page-padding);

    &--light {
      background: #f1f1f1;
      color: var(--color-ink);
    }

    &--dark {
      background: var(--color-ink);
      color: #fff;
    }
  }

  &__sample {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    margin: 0;
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
  }

  &__facts,
  &__related {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding-inline: var(--page-padding);
  }
}

@media (min-width: 48rem) {
  .icon-view__top {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .icon-view__stage {
    grid-row: 1 / 3;
  }

  .icon-view__info {
    padding-top: 2rem;
  }
}

@media (min-width: 80rem) {
  .icon-view__top {
    grid-template-columns: minmax(0, 5fr) minmax(0, 4fr) 20rem;
    gap: 0;
  }

  .icon-view__stage {
    grid-row: auto;
  }

  .icon-view__style {
    padding-top: 2rem;
    padding-left: 0;
  }
}
</style>
