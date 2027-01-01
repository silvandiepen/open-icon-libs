<script setup lang="ts">
import { useBemm } from "bemm";
import { useId } from "vue";

import ColorSetting from "@/components/ColorSetting";
import { DRAWING_COLORS, LIMITS, useIconSettings } from "@/composables/useIconSettings/useIconSettings";

const bemm = useBemm("settings-bar", { includeBaseClass: true });
const { settings, changed, reset } = useIconSettings();
const panel = useId();

const drawingColors = (): void => {
  Object.assign(settings, DRAWING_COLORS);
};
</script>

<script lang="ts">
import { ref } from "vue";

// Shared by every page, so the panel stays as you left it. Open where there is room for it.
const open = ref(window.matchMedia("(min-width: 52rem)").matches);
</script>

<template>
  <section :class="bemm('', ['', open ? 'open' : ''])" aria-label="Icon settings">
    <div :class="bemm('row')">
      <label :class="bemm('range', 'width')">
        <span :class="bemm('range-label')">Width</span>
        <input v-model.number="settings.width" type="range" name="width" :class="bemm('input')" v-bind="LIMITS.width" />
        <output :class="bemm('value')">{{ settings.width }}</output>
      </label>
      <button
        type="button"
        :class="['button', bemm('toggle'), open ? 'button--selected' : '']"
        :aria-expanded="open"
        :aria-controls="panel"
        @click="open = !open"
      >
        Settings
      </button>
    </div>

    <div :id="panel" :class="bemm('panel')">
      <label :class="bemm('range')">
        <span :class="bemm('range-label')">Size</span>
        <input v-model.number="settings.size" type="range" name="size" :class="bemm('input')" v-bind="LIMITS.size" />
        <output :class="bemm('value')">{{ settings.size }}px</output>
      </label>
      <div :class="bemm('group')">
        <ColorSetting v-model="settings.line" label="Line" />
        <ColorSetting v-model="settings.accent" label="Accent" />
        <ColorSetting v-model="settings.fill" label="Fill" />
        <ColorSetting v-model="settings.fillSecondary" label="Second fill" />
      </div>
      <label :class="bemm('range')">
        <span :class="bemm('range-label')">Fill opacity</span>
        <input
          v-model.number="settings.fillOpacity"
          type="range"
          name="fill-opacity"
          :class="bemm('input')"
          min="0"
          max="1"
          step="0.05"
          :disabled="!settings.fill"
        />
        <output :class="bemm('value')">{{ Math.round(settings.fillOpacity * 100) }}%</output>
      </label>
      <label :class="bemm('select')">
        <span>Line ends</span>
        <select v-model="settings.cap" name="cap" class="field">
          <option value="">As drawn</option>
          <option value="butt">Flat</option>
          <option value="round">Round</option>
          <option value="square">Square</option>
        </select>
      </label>
      <label :class="bemm('select')">
        <span>Corners</span>
        <select v-model="settings.join" name="join" class="field">
          <option value="">As drawn</option>
          <option value="miter">Sharp</option>
          <option value="round">Round</option>
          <option value="bevel">Bevelled</option>
        </select>
      </label>
      <div :class="bemm('group')">
        <button type="button" class="button" @click="drawingColors">Drawing colours</button>
        <button type="button" class="button" :disabled="!changed" @click="reset">Reset</button>
      </div>
    </div>
  </section>
</template>

<style lang="scss">
.settings-bar {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.5rem 0;
  border-block: 1px solid var(--color-line);
  background: var(--color-background);

  &__row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  &__range {
    display: flex;
    flex: 1 1 14rem;
    align-items: center;
    min-width: 0;
    gap: 0.75rem;
    min-height: 2.75rem;

    &--width {
      font-weight: 600;
    }
  }

  &__range-label {
    flex-shrink: 0;
    min-width: 2.75rem;
  }

  &__input {
    flex: 1;
    min-width: 0;
    accent-color: var(--color-primary);
  }

  &__value {
    min-width: 3.25rem;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  &__panel {
    display: none;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1.5rem;
    // Stays reachable when the panel is taller than the screen.
    max-height: 55vh;
    overflow-y: auto;
    padding: 0.25rem;
  }

  &__group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
  }

  &__select {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    white-space: nowrap;
  }

  &--open &__panel {
    display: flex;
  }
}
</style>
