<script setup lang="ts">
import { useBemm } from "bemm";

import { LIMITS, useIconSettings } from "@/composables/useIconSettings/useIconSettings";

const bemm = useBemm("width-slider", { includeBaseClass: true });
const { settings } = useIconSettings();
</script>

<template>
  <label :class="bemm()">
    <span :class="bemm('label')">Line width</span>
    <span :class="bemm('control')">
      <svg :class="bemm('wedge')" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,3.4L100,0V8L0,4.6Z" />
      </svg>
      <input v-model.number="settings.width" type="range" name="width" :class="bemm('input')" v-bind="LIMITS.width" />
    </span>
    <output :class="bemm('value')">{{ settings.width }}</output>
  </label>
</template>

<style lang="scss">
.width-slider {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) 2.5ch;
  align-items: center;
  gap: 1.25rem;
  font-size: 1.125rem;
  font-weight: 600;

  &__control {
    position: relative;
    display: flex;
    align-items: center;
    height: 3.5rem;
  }

  &__wedge {
    position: absolute;
    inset: 50% 0 auto;
    width: 100%;
    height: 1rem;
    fill: currentColor;
    transform: translateY(-50%);
  }

  &__input {
    position: relative;
    width: 100%;
    height: 100%;
    margin: 0;
    appearance: none;
    background: transparent;
    cursor: grab;

    &:active {
      cursor: grabbing;
    }

    @mixin thumb {
      width: 2.75rem;
      height: 2.75rem;
      border: 5px solid var(--color-ink);
      border-radius: 50%;
      background: #fff;
    }

    &::-webkit-slider-thumb {
      appearance: none;
      @include thumb;
    }

    &::-moz-range-thumb {
      box-sizing: border-box;
      @include thumb;
    }

    &:focus-visible {
      border-radius: var(--border-radius);
      outline-color: currentColor;
    }
  }

  &__value {
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
}

@media (max-width: 40rem) {
  .width-slider {
    grid-template-columns: 1fr auto;
    gap: 0 1rem;

    &__control {
      grid-row: 2;
      grid-column: 1 / -1;
    }
  }
}
</style>
