<script setup lang="ts">
import { useBemm } from "bemm";
import { playMotion, type Motion } from "open-icon/motion";
import { IconEyeEyeOff, IconMenuClose, IconPlayPause } from "open-icon/pairs";
import { computed, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { createIcon } from "vue-open-icon/create";

import BrandLogo from "@/components/BrandLogo";
import CodeBlock from "@/components/CodeBlock";
import SignPicker from "@/components/SignPicker";
import WidthSlider from "@/components/WidthSlider";
import { useIconSettings } from "@/composables/useIconSettings/useIconSettings";
import { usePageMeta } from "@/composables/usePageMeta/usePageMeta";
import { FRAMEWORKS, snippet } from "@/export/snippets";
import { categories, icons, requireIcon } from "@/library/library";
import { combined, signs } from "@/library/signs";

const bemm = useBemm("home-view", { includeBaseClass: true });
const router = useRouter();
const { settings } = useIconSettings();
const query = ref("");

/** The headline gets heavier together with the icons. */
const weight = computed(() => Math.round(200 + ((settings.width - 2) / 6) * 700));

/** One screen that shows how wide the library is. */
const wall = [
  "home", "search", "bell", "heart", "camera", "gear", "user", "mail",
  "calendar", "folder", "lock", "star", "shopping-cart", "edit", "trash", "cloud-sun",
  "rocket", "coffee-cup", "cat", "butterfly", "headphones", "map-marker", "light-bulb", "airplane",
  "bicycle", "fingerprint", "brain", "gamepad", "git-branch", "chart-growth", "color-palette", "cactus",
  "parasol", "turtle", "robot", "film-strip", "key", "anchor", "burger", "moka-pot",
].map(requireIcon);

const submit = (): void => {
  void router.push({ path: "/icons", query: query.value ? { q: query.value } : {} });
};

const MOVES = [
  { icon: "bell", motion: "own", label: "Ring" },
  { icon: "mail", motion: "own", label: "Open" },
  { icon: "rocket", motion: "own", label: "Lift off" },
  { icon: "eye", motion: "own", label: "Blink" },
  { icon: "sliders", motion: "own", label: "Slide" },
  { icon: "cloud-rain", motion: "own", label: "Rain" },
  { icon: "heart", motion: "beat", label: "Beat" },
  { icon: "gear", motion: "spin", label: "Spin" },
].map((move) => ({ ...move, component: requireIcon(move.icon).component })) as {
  icon: string;
  motion: "own" | Motion;
  label: string;
  component: ReturnType<typeof createIcon>;
}[];
const play = (event: MouseEvent | PointerEvent): void => void playMotion(event.currentTarget as Element);

const switches = reactive([
  { component: createIcon(IconPlayPause), on: false, off: "Play", label: "Pause" },
  { component: createIcon(IconMenuClose), on: false, off: "Menu", label: "Close" },
  { component: createIcon(IconEyeEyeOff), on: false, off: "Show", label: "Hide" },
]);

const BASES = ["folder", "file", "bell", "user", "home", "camera", "mail", "shopping-cart"].map(requireIcon);
const base = ref(BASES[0]);
const signName = ref("add");
const withSign = computed(() => {
  const sign = signs.find((entry) => entry.name === signName.value);
  return sign ? combined(base.value, sign).component : base.value.component;
});

const COLORS = [
  { name: "Drawing", style: { "--icon-stroke-color-secondary": "#ed2024", "--icon-fill": "#ed2024", "--icon-fill-opacity": "0.5" } },
  { name: "Yellow", style: { "--icon-fill": "#ffd447" } },
  { name: "Ink", style: { "--icon-stroke-color-secondary": "#ed2024", "--icon-fill": "#fff" } },
  { name: "White", style: { "--icon-fill": "#231f20", "--icon-fill-opacity": "0.25" } },
];
const PAINTED = ["camera", "calendar", "wallet", "home"].map((name) => requireIcon(name).component);

const framework = ref<"vue" | "react" | "angular" | "wc">("vue");
const code = computed(() => snippet(framework.value, requireIcon("bell"), { ...settings, size: 24 }));

// Measured with esbuild on the icons of the wall above, minified, without Vue itself.
const SIZES = [
  { icons: "1 icon", size: "2.8 kB" },
  { icons: "10 icons", size: "11 kB" },
  { icons: "50 icons", size: "48 kB" },
];

usePageMeta({
  title: "Open Icon: open source icons with a line width you set",
  description: "Open source icons with one setting for line width, in your colours and ready to move. For Vue, React, Angular, web components and SVG.",
  path: "/",
});
</script>

<template>
  <div :class="bemm()">
    <section :class="bemm('hero')">
      <div :class="bemm('hero-top')">
        <BrandLogo watching :class="bemm('logo')" />
        <div :class="bemm('pitch')">
          <h1 :class="bemm('headline')" :style="{ fontWeight: weight }">Open source icons, as thin or heavy as you like</h1>
          <form :class="bemm('search')" role="search" @submit.prevent="submit">
            <label :class="bemm('search-label')">
              <span class="visually-hidden">Search icons</span>
              <input v-model="query" type="search" :class="bemm('search-input')" :placeholder="`Search ${icons.length.toLocaleString('en')} icons`" />
            </label>
            <button type="submit" :class="['button', bemm('search-button')]">Search</button>
          </form>
        </div>
      </div>
      <WidthSlider :class="bemm('width')" />
      <ul :class="bemm('wall')" aria-label="Some of the icons">
        <li v-for="icon in wall" :key="icon.name">
          <RouterLink :class="bemm('wall-link')" :to="`/icons/${icon.name}`" :aria-label="icon.label">
            <component :is="icon.component" size="100%" />
          </RouterLink>
        </li>
      </ul>
    </section>

    <section :class="bemm('band', 'ink')">
      <div :class="bemm('inner')">
        <div :class="bemm('copy')">
          <h2 :class="bemm('title')">They move</h2>
          <p :class="bemm('lead')">Every icon has a movement that fits it, and can use 24 general ones. Most of those work on your buttons and pictures too.</p>
        </div>
        <div :class="bemm('moves')">
          <button v-for="move in MOVES" :key="move.icon" type="button" :class="bemm('move')" @click="play" @pointerenter="play">
            <component :is="move.component" size="100%" :motion="move.motion" motion-on="click" />
            <span>{{ move.label }}</span>
          </button>
        </div>
      </div>
    </section>

    <section :class="bemm('band')">
      <div :class="bemm('inner', 'reverse')">
        <div :class="bemm('copy')">
          <h2 :class="bemm('title')">Two icons in one button</h2>
          <p :class="bemm('lead')">Play becomes pause, without a jump. Make a pair from any two icons.</p>
        </div>
        <div :class="bemm('switches')">
          <button v-for="entry in switches" :key="entry.off" type="button" :class="bemm('switch')" :aria-pressed="entry.on" @click="entry.on = !entry.on">
            <component :is="entry.component" size="100%" :on="entry.on" />
            <span>{{ entry.on ? entry.label : entry.off }}</span>
          </button>
        </div>
      </div>
    </section>

    <section :class="bemm('band', 'yellow')">
      <div :class="bemm('inner')">
        <div :class="bemm('result')">
          <component :is="withSign" size="100%" :label="`${base.label}${signName ? ` with ${signName}` : ''}`" />
        </div>
        <div :class="bemm('copy')">
          <h2 :class="bemm('title')">Put a sign on it</h2>
          <p :class="bemm('lead')">Combine an icon with a sign. The gap follows the line width, and the result is a normal icon.</p>
          <div :class="bemm('bases')" role="group" aria-label="Icon">
            <button
              v-for="entry in BASES"
              :key="entry.name"
              type="button"
              :class="bemm('base')"
              :aria-pressed="base === entry"
              :aria-label="entry.label"
              :title="entry.label"
              @click="base = entry"
            >
              <component :is="entry.component" :size="40" />
            </button>
          </div>
          <SignPicker v-model="signName" />
        </div>
      </div>
    </section>

    <section :class="bemm('colors')" aria-labelledby="home-colors">
      <h2 id="home-colors" class="visually-hidden">Colours</h2>
      <div v-for="color in COLORS" :key="color.name" :class="bemm('color')" :style="color.style">
        <component :is="icon" v-for="(icon, index) in PAINTED" :key="index" size="100%" />
      </div>
    </section>

    <section :class="bemm('band')">
      <div :class="bemm('inner')">
        <div :class="bemm('copy')">
          <h2 :class="bemm('title')">You ship only what you use</h2>
          <p :class="bemm('lead')">Every icon is its own import, so the rest of the library stays out of your app.</p>
          <dl :class="bemm('sizes')">
            <div v-for="entry in SIZES" :key="entry.icons" :class="bemm('size')">
              <dt>{{ entry.icons }}</dt>
              <dd>{{ entry.size }}</dd>
            </div>
          </dl>
          <p :class="bemm('note')">Vue, minified. The 2.0 packages are not on npm yet.</p>
        </div>
        <div :class="bemm('code')">
          <div :class="bemm('tabs')" role="group" aria-label="Framework">
            <template v-for="entry in FRAMEWORKS" :key="entry.id">
              <button
                v-if="entry.id !== 'svg'"
                type="button"
                :class="['button', framework === entry.id ? 'button--selected' : '']"
                :aria-pressed="framework === entry.id"
                @click="framework = entry.id"
              >
                {{ entry.label }}
              </button>
            </template>
          </div>
          <CodeBlock :code="code" label="example code" />
        </div>
      </div>
    </section>

    <section :class="bemm('band', 'categories')">
      <h2 :class="bemm('title')">Find yours</h2>
      <ul :class="bemm('categories')">
        <li v-for="category in categories" :key="category.id">
          <RouterLink :class="bemm('category')" :to="{ path: '/icons', query: { category: category.id } }">{{ category.label }}</RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<style lang="scss">
.home-view {
  &__hero {
    display: flex;
    flex-direction: column;
    gap: clamp(1.5rem, 3vw, 2.5rem);
    padding: clamp(1rem, 3vw, 2.5rem) var(--page-padding) 0;
    background: var(--color-yellow);
    color: var(--color-ink);
    // Always yellow, so its form controls stay light in dark mode too.
    color-scheme: light;
    --color-foreground: var(--color-ink);
    --color-background: #fff;
  }

  &__hero-top {
    display: grid;
    gap: clamp(2rem, 5vw, 5rem);
    align-items: center;
  }

  &__logo {
    max-width: 20rem;
  }

  &__pitch {
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
  }

  &__headline {
    // Reserves the height of the heaviest weight, so nothing below it moves.
    display: flex;
    align-items: center;
    min-height: 4.2em;
    font-size: var(--font-size-display);
    line-height: 1.05;
    letter-spacing: -0.02em;
  }

  &__search {
    display: flex;
    gap: 0.5rem;
    max-width: 34rem;
  }

  &__search-label {
    flex: 1;
    min-width: 0;
  }

  &__search-input {
    width: 100%;
    min-height: 3.5rem;
    padding: 0 1.25rem;
    border: 0;
    border-radius: var(--border-radius);
    background: #fff;
    color: var(--color-ink);
    font: inherit;
    font-size: 1.125rem;

    &::placeholder {
      color: rgb(35 31 32 / 70%);
      opacity: 1;
    }

    &:focus-visible {
      outline-color: var(--color-ink);
    }
  }

  &__search-button,
  &__search-button:hover {
    min-height: 3.5rem;
    padding-inline: 1.5rem;
    background: var(--color-ink);
    color: #fff;
  }

  // Full bleed: the last row runs off the bottom edge of the yellow.
  &__wall {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: clamp(1rem, 2.6vw, 2.75rem);
    margin: 0;
    padding: clamp(0.5rem, 2vw, 1.5rem) 0 clamp(2rem, 5vw, 4rem);
    list-style: none;
  }

  &__wall-link {
    display: block;
    color: inherit;
    line-height: 0;

    &:focus-visible {
      outline-color: var(--color-ink);
      outline-offset: 6px;
    }
  }

  &__band {
    padding: var(--section-gap) var(--page-padding);

    &--ink {
      background: var(--color-ink);
      color: #fff;
    }

    &--yellow {
      --color-foreground: var(--color-ink);
      --sign-picker-face: rgb(35 31 32 / 8%);
      --sign-picker-chosen: var(--color-ink);
      --sign-picker-chosen-text: #fff;
      background: var(--color-yellow);
      color: var(--color-ink);
    }

    &--categories {
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }
  }

  &__inner {
    display: grid;
    gap: clamp(2rem, 6vw, 6rem);
    align-items: center;
  }

  &__copy {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  &__title {
    font-size: var(--font-size-title);
    line-height: 1.05;
    letter-spacing: -0.02em;
  }

  &__lead {
    max-width: 36ch;
    font-size: 1.25rem;
    line-height: 1.45;
  }

  &__note {
    color: var(--color-quiet);
  }

  &__moves {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: clamp(1rem, 3vw, 2.5rem);
  }

  &__move,
  &__switch {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    padding: 0;
    border: 0;
    border-radius: var(--border-radius);
    background: none;
    color: inherit;
    font: inherit;
    font-size: 1.0625rem;
    cursor: pointer;
  }

  &__move:focus-visible {
    outline-color: var(--color-yellow);
  }

  &__result {
    width: min(100%, 30rem);
    margin: 0 auto;
    line-height: 0;
  }

  &__bases {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  &__base {
    display: grid;
    place-items: center;
    width: 3.75rem;
    height: 3.75rem;
    padding: 0;
    border: 0;
    border-radius: var(--border-radius);
    background: rgb(35 31 32 / 8%);
    color: inherit;
    cursor: pointer;

    &[aria-pressed="true"] {
      background: var(--color-ink);
      color: #fff;
    }
  }

  &__switches {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(0.75rem, 2vw, 1.5rem);
  }

  &__switch {
    padding: clamp(0.75rem, 2.5vw, 2rem);
    border-radius: 1.5rem;
    background: var(--color-yellow);
    color: var(--color-ink);
    transition: background-color 200ms ease;

    &[aria-pressed="true"] {
      background: var(--color-tint);
      color: var(--color-foreground);
    }
  }

  &__colors {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  &__color {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8%;
    padding: 14%;
    background: #fff;
    color: var(--color-ink);

    &:nth-child(3) {
      background: var(--color-ink);
      color: #fff;
    }

    &:nth-child(4) {
      background: var(--color-yellow);
    }

    &:nth-child(5) {
      background: var(--color-red);
      color: #fff;
    }
  }

  &__sizes {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    max-width: 22rem;
    margin: 1rem 0 0;
  }

  &__size {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 1.25rem;

    dd {
      margin: 0;
      font-size: 2rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
  }

  &__code {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-width: 0;
  }

  &__tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  &__categories {
    font-family: var(--font-family-heading);
    display: flex;
    flex-wrap: wrap;
    gap: 0.25em 0.9em;
    margin: 0;
    padding: 0;
    font-size: clamp(1.5rem, 3.4vw, 2.75rem);
    font-weight: 500;
    letter-spacing: -0.01em;
    list-style: none;
  }

  &__category {
    color: inherit;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
      text-decoration-thickness: 0.1em;
      text-decoration-color: var(--color-red);
      text-underline-offset: 0.15em;
    }
  }
}

@media (min-width: 60rem) {
  .home-view {
    &__hero-top {
      grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    }

    &__logo {
      max-width: none;
    }

    &__inner {
      grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);

      &--reverse {
        grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);

        > :first-child {
          order: 2;
        }
      }
    }
  }
}

@media (max-width: 40rem) {
  .home-view {
    &__wall {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }

    &__colors {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
}
</style>
