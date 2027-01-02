<script setup lang="ts">
import { useBemm } from "bemm";
import { onMounted, ref, watch } from "vue";

const props = defineProps<{ svg: string; size: number }>();
const bemm = useBemm("legacy-drawing", { includeBaseClass: true });
const host = ref<HTMLElement>();

// Some source files carry ids and style blocks that would leak into the page and into each other.
// A shadow root keeps them apart; the icon settings are custom properties and still reach in.
const draw = (): void => {
  if (!host.value) return;
  const root = host.value.shadowRoot ?? host.value.attachShadow({ mode: "open" });
  root.innerHTML = `${props.svg}<style>:host > svg { display: block; width: 100%; height: 100%; }</style>`;
};

onMounted(draw);
watch(() => props.svg, draw);
</script>

<template>
  <span ref="host" :class="bemm()" :style="{ '--legacy-drawing-size': `${size}px` }" aria-hidden="true" />
</template>

<style lang="scss">
.legacy-drawing {
  display: block;
  flex-shrink: 0;
  width: var(--legacy-drawing-size);
  height: var(--legacy-drawing-size);
}
</style>
