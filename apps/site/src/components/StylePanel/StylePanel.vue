<script setup lang="ts">
import { useBemm } from "bemm";

import ColorSetting from "@/components/ColorSetting";
import SegmentedControl from "@/components/SegmentedControl";
import { DRAWING_COLORS, LIMITS, useIconSettings } from "@/composables/useIconSettings/useIconSettings";

const bemm = useBemm("style-panel", { includeBaseClass: true });
const { settings, changed, reset } = useIconSettings();

const CAPS = [
  { value: "", label: "As drawn" },
  { value: "butt", label: "Flat" },
  { value: "round", label: "Round" },
] as const;
const JOINS = [
  { value: "", label: "As drawn" },
  { value: "miter", label: "Sharp" },
  { value: "round", label: "Round" },
] as const;
</script>

<template>
  <section :class="bemm()" aria-label="Icon style">
    <label :class="bemm('range')">
      <span>Line width</span><output :class="bemm('value')">{{ settings.width }}</output>
      <input v-model.number="settings.width" type="range" name="width" :class="bemm('input')" v-bind="LIMITS.width" />
    </label>
    <label :class="bemm('range')">
      <span>Size</span><output :class="bemm('value')">{{ settings.size }}</output>
      <input v-model.number="settings.size" type="range" name="size" :class="bemm('input')" v-bind="LIMITS.size" />
    </label>
    <div :class="bemm('colors')">
      <ColorSetting v-model="settings.line" label="Line" />
      <ColorSetting v-model="settings.accent" label="Accent" />
      <ColorSetting v-model="settings.fill" label="Fill" />
      <ColorSetting v-model="settings.fillSecondary" label="Second fill" />
    </div>
    <label v-if="settings.fill" :class="bemm('range')">
      <span>Fill opacity</span><output :class="bemm('value')">{{ Math.round(settings.fillOpacity * 100) }}%</output>
      <input v-model.number="settings.fillOpacity" type="range" name="fill-opacity" :class="bemm('input')" min="0" max="1" step="0.05" />
    </label>
    <SegmentedControl v-model="settings.cap" legend="Line ends" :options="CAPS" />
    <SegmentedControl v-model="settings.join" legend="Corners" :options="JOINS" />
    <div :class="bemm('actions')">
      <button type="button" class="button" @click="Object.assign(settings, DRAWING_COLORS)">Original colours</button>
      <button type="button" class="button" :disabled="!changed" @click="reset">Reset</button>
    </div>
  </section>
</template>

<style lang="scss">
.style-panel {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;

  &__range {
    display: grid;
    grid-template-columns: 1fr auto;
    font-weight: 500;
  }

  &__value {
    font-variant-numeric: tabular-nums;
  }

  &__input {
    grid-column: 1 / -1;
    width: 100%;
    height: 2rem;
    margin: 0;
    accent-color: var(--color-foreground);
  }

  &__colors {
    display: grid;
    grid-template-columns: 1fr 1fr;
    font-weight: 500;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
}
</style>
