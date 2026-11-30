<template>
  <section class="morph-steps" aria-labelledby="morph-steps-heading">
    <h2 id="morph-steps-heading">Morph steps</h2>
    <div ref="stepList" class="step-list" role="group" aria-label="Select a morph step">
      <button
        v-for="(shape, index) in steps" :key="index"
        type="button" class="step"
        :aria-label="`Step ${index + 1}`"
        :aria-current="index === activeIndex ? 'step' : undefined"
        @click="$emit('select', index)"
      >
          <span class="thumbnail" aria-hidden="true" :style="{ clipPath: formatClipPath(shape) }"></span>
        {{ index + 1 }}
      </button>
    </div>
    <div class="actions">
      <button type="button" class="add" title="Copy the current shape into a new step" @click="$emit('add')">
        <span aria-hidden="true">+</span> Add step
      </button>
      <button type="button" class="remove" :disabled="steps.length <= 1"
        :aria-label="`Remove step ${activeIndex + 1}`" title="Remove current step" @click="$emit('remove')">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7" />
        </svg>
      </button>
    </div>
  </section>
</template>

<script setup>
import { ref, watch } from 'vue';
import { formatClipPath } from '../composables/useClipPath';

const props = defineProps({
  steps: { type: Array, required: true },
  activeIndex: { type: Number, required: true },
});
defineEmits(['select', 'add', 'remove']);

const stepList = ref(null);
watch(() => props.activeIndex, index => {
  const list = stepList.value;
  const step = list?.children[index];
  if (!step) return;
  if (step.offsetLeft < list.scrollLeft) list.scrollLeft = step.offsetLeft;
  else if (step.offsetLeft + step.offsetWidth > list.scrollLeft + list.clientWidth) {
    list.scrollLeft = step.offsetLeft + step.offsetWidth - list.clientWidth;
  }
}, { flush: 'post' });
</script>

<style scoped>
.morph-steps { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px; min-width: 0; padding: 8px 16px; border: 1px solid var(--border); border-radius: 14px; background: var(--panel); }
h2 { margin: 0; font-size: 14px; font-weight: 600; }
.step-list { position: relative; display: flex; align-items: center; gap: 6px; overflow-x: auto; padding: 3px; scrollbar-width: thin; }
button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; flex-shrink: 0; min-height: 34px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; color: var(--text); background: var(--surface); font-size: 12px; font-weight: 600; white-space: nowrap; }
button:hover:enabled { border-color: var(--muted); }
.step[aria-current] { color: var(--accent); background: color-mix(in srgb, var(--brand-one) 12%, var(--panel)); border-color: var(--accent); }
.step:focus-visible { outline-offset: -3px; }
.thumbnail { width: 18px; height: 18px; background: currentColor; }
.actions { display: flex; gap: 6px; }
.add span { font-size: 17px; line-height: 1; }
.remove { width: 34px; padding: 0; }
.remove:disabled { opacity: .35; }
@media (max-width: 520px) {
  .morph-steps { grid-template-columns: minmax(0, 1fr) auto; row-gap: 3px; padding: 8px 12px; }
  .step-list { grid-column: 1 / -1; grid-row: 2; }
}
</style>
