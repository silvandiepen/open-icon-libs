<script setup lang="ts">
import { useBemm } from "bemm";

defineProps<{ label: string }>();
/** Empty means the library default. */
const model = defineModel<string>({ required: true });
const bemm = useBemm("color-setting", { includeBaseClass: true });
</script>

<template>
  <div :class="bemm()">
    <label :class="bemm('pick')">
      <span :class="bemm('swatch', ['', model ? '' : 'default'])" :style="{ '--color-setting-value': model }" />
      <span>{{ label }}</span>
      <input
        type="color"
        :class="bemm('input')"
        :value="model || '#000000'"
        :aria-description="model ? model : 'Default'"
        @input="model = ($event.target as HTMLInputElement).value"
      />
    </label>
    <button v-if="model" type="button" :class="bemm('clear')" :aria-label="`Default ${label.toLowerCase()}`" @click="model = ''">
      ×
    </button>
  </div>
</template>

<style lang="scss">
.color-setting {
  display: inline-flex;
  align-items: center;

  &__pick {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding: 0 0.25rem;
    border-radius: var(--border-radius);
    cursor: pointer;

    &:focus-within {
      outline: 2px solid var(--color-primary);
    }
  }

  &__swatch {
    width: 1.5rem;
    height: 1.5rem;
    border: 1px solid var(--color-quiet);
    border-radius: 50%;
    background: var(--color-setting-value);

    &--default {
      // Half text colour, half page: "follows the text".
      background: linear-gradient(135deg, var(--color-foreground) 50%, transparent 50%);
    }
  }

  &__input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }

  &__clear {
    width: 2rem;
    height: 2.75rem;
    border: 0;
    border-radius: var(--border-radius);
    background: transparent;
    color: var(--color-quiet);
    font: inherit;
    font-size: 1.25rem;
    cursor: pointer;
  }
}
</style>
