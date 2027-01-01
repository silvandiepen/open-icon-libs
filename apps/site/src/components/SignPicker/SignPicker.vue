<script setup lang="ts">
import { useBemm } from "bemm";
import { useId } from "vue";

import { signs } from "@/library/signs";

const bemm = useBemm("sign-picker", { includeBaseClass: true });
const model = defineModel<string>({ required: true });
const name = useId();
const LABELS: Record<string, string> = { off: "Off", help: "Question mark" };
const label = (sign: string): string => LABELS[sign] ?? (sign[0].toUpperCase() + sign.slice(1)).replace("-", " ");
</script>

<template>
  <fieldset :class="bemm()">
    <legend class="visually-hidden">Sign</legend>
    <label :class="bemm('option')" title="No sign">
      <input v-model="model" type="radio" :name="name" value="" class="visually-hidden" />
      <span :class="bemm('face')">None</span>
    </label>
    <label v-for="sign in signs" :key="sign.name" :class="bemm('option')" :title="label(sign.name)">
      <input v-model="model" type="radio" :name="name" :value="sign.name" class="visually-hidden" :aria-label="label(sign.name)" />
      <span :class="bemm('face')"><component :is="sign.component" :size="32" /></span>
    </label>
  </fieldset>
</template>

<style lang="scss">
.sign-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin: 0;
  padding: 0;
  border: 0;

  &__face {
    display: grid;
    place-items: center;
    min-width: 3rem;
    height: 3rem;
    padding: 0 0.5rem;
    border-radius: var(--border-radius);
    background: var(--sign-picker-face, var(--color-tint));
    cursor: pointer;
  }

  &__option:hover input:not(:checked) + &__face {
    background: var(--color-line);
  }

  &__option input:checked + &__face {
    background: var(--sign-picker-chosen, var(--color-yellow));
    color: var(--sign-picker-chosen-text, var(--color-ink));
  }

  &__option input:focus-visible + &__face {
    outline: 3px solid currentColor;
    outline-offset: 2px;
  }
}
</style>
