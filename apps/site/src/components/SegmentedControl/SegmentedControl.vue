<script setup lang="ts">
import { useBemm } from "bemm";
import { useId } from "vue";

const bemm = useBemm("segmented-control", { includeBaseClass: true });
const model = defineModel<string>({ required: true });
defineProps<{ legend: string; options: readonly { value: string; label: string }[] }>();
const name = useId();
</script>

<template>
  <fieldset :class="bemm()">
    <legend :class="bemm('legend')">{{ legend }}</legend>
    <label v-for="option in options" :key="option.value" :class="bemm('option')">
      <input v-model="model" type="radio" :name="name" :value="option.value" class="visually-hidden" /><span>{{ option.label }}</span>
    </label>
  </fieldset>
</template>

<style lang="scss">
.segmented-control {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.25rem;
  margin: 0;
  padding: 0.25rem;
  border: 0;
  border-radius: var(--border-radius);
  background: var(--color-tint);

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
}
</style>
