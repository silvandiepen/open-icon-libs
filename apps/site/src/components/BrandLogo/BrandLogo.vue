<script setup lang="ts">
import { useBemm } from "bemm";
import { onBeforeUnmount, onMounted, ref } from "vue";

const props = defineProps<{ watching?: boolean }>();
const bemm = useBemm("brand-logo", { includeBaseClass: true });
const svg = ref<SVGSVGElement>();

/** The eyes: where the pupil rests, and how far it can go inside the letter. */
const EYES = [
  { x: 13.5, y: 18, reach: 4.5 },
  { x: 58.5, y: 54, reach: 4.5 },
];
const pupils = ref(EYES.map(() => ({ x: 0, y: -4.5 })));

const look = (event: PointerEvent): void => {
  const box = svg.value?.getBoundingClientRect();
  if (!box) return;
  const unit = box.width / 108;
  pupils.value = EYES.map(({ x, y, reach }) => {
    const dx = event.clientX - box.left - x * unit;
    const dy = event.clientY - box.top - y * unit;
    const distance = Math.hypot(dx, dy) || 1;
    const pull = Math.min(1, distance / (12 * unit));
    // The letter is taller than wide, so the pupil has more room up and down.
    return { x: (dx / distance) * pull * 1.2, y: (dy / distance) * pull * reach };
  });
};

const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
onMounted(() => props.watching && !still && window.addEventListener("pointermove", look, { passive: true }));
onBeforeUnmount(() => window.removeEventListener("pointermove", look));
</script>

<template>
  <svg ref="svg" :class="bemm()" viewBox="0 0 108 72" role="img" aria-label="Open Icon">
    <g :class="bemm('eyes')">
      <rect x="4.5" y="4.5" width="18" height="27" rx="9" />
      <rect x="49.5" y="40.5" width="18" height="27" rx="9" />
    </g>
    <g :class="bemm('line')">
      <path d="M31.5,40.5V4.5M40.5,4.5c-4.97,0-9,4.03-9,9v9c0,4.97,4.03,9,9,9s9-4.03,9-9v-9c0-4.97-4.03-9-9-9Z" />
      <path :class="bemm('e')" d="M58.5,22.5l18-4.5v-4.5c0-4.97-4.03-9-9-9s-9,4.03-9,9v9c0,4.97,4.03,9,9,9s9-4.03,9-9" />
      <path d="M85.5,31.5V4.5M103.5,31.5v-18c0-4.97-4.03-9-9-9s-9,4.03-9,9" />
      <path d="M4.5,40.5H9v27M4.5,67.5h9" />
      <path d="M40.5,49.5c0-4.97-4.03-9-9-9s-9,4.03-9,9v9c0,4.97,4.03,9,9,9s9-4.03,9-9" />
      <path d="M76.5,67.5v-27M94.5,67.5v-18c0-4.97-4.03-9-9-9s-9,4.03-9,9" />
    </g>
    <circle
      v-for="(eye, index) in EYES"
      :key="index"
      :class="bemm('pupil')"
      :cx="eye.x"
      :cy="eye.y"
      r="3"
      :style="{ transform: `translate(${pupils[index].x}px, ${pupils[index].y}px)` }"
    />
  </svg>
</template>

<style lang="scss">
.brand-logo {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;

  &__eyes {
    fill: var(--brand-logo-eye, #fff);
    stroke: currentColor;
    stroke-width: var(--icon-stroke-width, 5);
  }

  &__line {
    fill: none;
    stroke: currentColor;
    stroke-width: var(--icon-stroke-width, 5);
    stroke-linecap: square;
  }

  // Its crossbar ends inside the letter; a square end would stick out.
  &__e {
    stroke-linecap: butt;
  }

  &__pupil {
    fill: currentColor;
    transition: transform 150ms ease;
  }
}
</style>
