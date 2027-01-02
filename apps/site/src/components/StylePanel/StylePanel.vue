<script setup lang="ts">
import { useBemm } from "bemm";

import ColorSetting from "@/components/ColorSetting";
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
    <fieldset :class="bemm('choice')">
      <legend :class="bemm('legend')">Line ends</legend>
      <label v-for="cap in CAPS" :key="cap.value" :class="bemm('option')">
        <input v-model="settings.cap" type="radio" name="cap" :value="cap.value" class="visually-hidden" /><span>{{ cap.label }}</span>
      </label>
    </fieldset>
    <fieldset :class="bemm('choice')">
      <legend :class="bemm('legend')">Corners</legend>
      <label v-for="join in JOINS" :key="join.value" :class="bemm('option')">
        <input v-model="settings.join" type="radio" name="join" :value="join.value" class="visually-hidden" /><span>{{ join.label }}</span>
      </label>
    </fieldset>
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

  &__choice {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.25rem;
    margin: 0;
    padding: 0.25rem;
    border: 0;
    border-radius: var(--border-radius);
    background: var(--color-tint);
  }

  &__legend {
    float: left;
    grid-column: 1 / -1;
    padding: 0.25rem 0.5rem;
    font-weight: 500;
  }

  &__option span {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 2.5rem;
    border-radius: 0.5rem;
    font-size: 0.9375rem;
    white-space: nowrap;
    cursor: pointer;
  }

  &__option input:checked + span {
    background: var(--color-yellow);
    color: var(--color-ink);
  }

  &__option input:focus-visible + span {
    outline: 3px solid var(--color-foreground);
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
}
</style>
