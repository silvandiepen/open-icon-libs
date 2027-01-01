<script setup lang="ts">
import { useBemm } from "bemm";
import { MOTIONS, playMotion, type Motion } from "open-icon/motion";
import { nextTick, useTemplateRef, watch, type Component } from "vue";

const bemm = useBemm("motion-picker", { includeBaseClass: true });
const model = defineModel<"" | "own" | Motion>({ required: true });
defineProps<{ icon: Component }>();
const emit = defineEmits<{ play: [] }>();

const button = useTemplateRef<HTMLElement>("button");
/** Plays here too: on a phone the large icon is off screen. */
const play = (): void => {
  if (!model.value || !button.value) return;
  void playMotion(button.value);
  emit("play");
};
watch(model, async () => {
  await nextTick();
  play();
});
const label = (motion: string): string => (motion[0].toUpperCase() + motion.slice(1)).replaceAll("-", " ");
</script>

<template>
  <div :class="bemm()">
    <select v-model="model" :class="['field', bemm('choice')]" aria-label="Movement">
      <option value="">None</option>
      <option value="own">Made for this icon</option>
      <optgroup label="For any icon">
        <option v-for="motion in MOTIONS" :key="motion" :value="motion">{{ label(motion) }}</option>
      </optgroup>
    </select>
    <button ref="button" type="button" :class="['button', bemm('play')]" :disabled="!model" @click="play">
      <component :is="icon" :size="32" :motion="model || undefined" motion-on="click" />
      Play
    </button>
  </div>
</template>

<style lang="scss">
.motion-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;

  &__choice {
    width: auto;
  }

  &__play {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
  }
}
</style>
