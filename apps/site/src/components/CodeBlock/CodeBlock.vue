<script setup lang="ts">
import { useBemm } from "bemm";
import { ref, watch } from "vue";

const props = defineProps<{ code: string; label: string }>();
const bemm = useBemm("code-block", { includeBaseClass: true });
const status = ref<"" | "copied" | "failed">("");
let timer: ReturnType<typeof setTimeout>;

watch(
  () => props.code,
  () => (status.value = ""),
);

const copy = async (): Promise<void> => {
  clearTimeout(timer);
  try {
    await navigator.clipboard.writeText(props.code);
    status.value = "copied";
    timer = setTimeout(() => (status.value = ""), 2500);
  } catch (error) {
    console.error(error);
    status.value = "failed";
  }
};
</script>

<template>
  <div :class="bemm()">
    <pre :class="bemm('pre')" tabindex="0" :aria-label="label"><code :class="bemm('code')">{{ code }}</code></pre>
    <div :class="bemm('bar')">
      <button type="button" class="button" :aria-label="`Copy ${label}`" @click="copy">
        {{ status === "copied" ? "Copied" : "Copy" }}
      </button>
      <p :class="bemm('status')" role="status">
        <span v-if="status === 'copied'" class="visually-hidden">Copied to the clipboard</span>
        <span v-else-if="status === 'failed'">Your browser blocked copying. Select the code and copy it.</span>
      </p>
    </div>
  </div>
</template>

<style lang="scss">
.code-block {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;

  &__pre {
    max-height: 24rem;
    margin: 0;
    padding: 1rem;
    overflow: auto;
    border-radius: var(--border-radius);
    background: var(--color-tint);
    font-family: var(--font-family-code);
    font-size: 0.8125rem;
    line-height: 1.6;
  }

  &__code {
    font-family: inherit;
  }

  &__bar {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
}
</style>
