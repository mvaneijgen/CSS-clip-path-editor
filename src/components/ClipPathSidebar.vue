<template>
  <aside aria-labelledby="customize-title">
    <div class="sidebar-intro">
      <h2 id="customize-title">Make it yours.</h2>
      <p v-if="morphShape?.type === 'polygon'">All steps use {{ morphShape.points.length }} points. Use + or − on the canvas to change the count for every step.</p>
      <p v-else-if="morphShape">All steps use {{ morphShape.type }}(). Edit the center or radius on the canvas.</p>
      <p v-else>Start with a shape, then make your move.</p>
    </div>
    <div class="input-group">
      <div class="section-label">
        <span id="shape-label">Choose a shape</span>
        <span class="section-count">01 /</span>
      </div>
      <div class="btn-group" role="group" aria-labelledby="shape-label">
        <button
          v-for="shape in defaultShapes"
          :key="shape.name"
          class="shape-btn"
          type="button"
          :disabled="morphShape && !compatibleShapes(shape.parsed, morphShape)"
          @click="selectShape(shape.path)"
          :data-shape="shape.path"
          :aria-pressed="clipPathValue === shape.path"
        >
          <div class="shape" :style="{ clipPath: shape.path }" aria-hidden="true"></div>
          <span>{{ shape.name }}</span>
        </button>
      </div>
    </div>
    <div class="input-group path-group">
      <div class="section-label">
        <label for="edit-path">Edit the path</label>
        <span class="section-count">02 /</span>
      </div>
      <textarea
        id="edit-path"
        rows="3"
        spellcheck="false"
        :value="pathInput"
        :aria-invalid="Boolean(pathError)"
        aria-describedby="path-help"
        @input="handlePathInput"
        @focus="isEditing = true"
        @blur="finishEditing"
        placeholder="polygon(50% 0%, 100% 100%, 0% 100%)"
      ></textarea>
      <p id="path-help" :class="{ error: pathError }" :role="pathError ? 'alert' : undefined">
        {{ pathError || 'Use percentages from 0 to 100.' }}
      </p>
    </div>
  </aside>
</template>

<script setup>
import { ref, watch } from 'vue';
import { compatibleShapes, parseClipPath } from '../composables/useClipPath';

const props = defineProps({
  clipPathValue: {
    type: String,
    required: true
  },
  morphShape: { type: Object, default: null },
  pathError: { type: String, default: '' }
});

const emit = defineEmits(['path-changed']);

const pathInput = ref(props.clipPathValue);
const isEditing = ref(false);

const defaultShapes = [
  { name: 'Triangle', path: 'polygon(50% 0%, 100% 100%, 0% 100%)' },
  { name: 'Rectangle', path: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' },
  { name: 'Pentagon', path: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)' },
  { name: 'Hexagon', path: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)' },
  { name: 'Heptagon', path: 'polygon(50% 0%, 90% 20%, 100% 60%, 75% 100%, 25% 100%, 0% 60%, 10% 20%)' },
  { name: 'Octagon', path: 'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)' },
  { name: 'Nonagon', path: 'polygon(50% 0%, 83% 12%, 100% 43%, 94% 78%, 68% 100%, 32% 100%, 6% 78%, 0% 43%, 17% 12%)' },
  { name: 'Decagon', path: 'polygon(50% 0%, 80% 10%, 100% 35%, 100% 70%, 80% 90%, 50% 100%, 20% 90%, 0% 70%, 0% 35%, 20% 10%)' },
  { name: 'Star', path: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 86% 100%, 50% 70%, 17% 100%, 32% 57%, 2% 35%, 39% 35%)' },
  { name: 'Frame', path: 'polygon(0% 0%, 0% 100%, 20% 100%, 20% 20%, 80% 20%, 80% 80%, 20% 80%, 20% 100%, 100% 100%, 100% 0%)' },
  { name: 'Circle', path: 'circle(50% at 50% 50%)' },
  { name: 'Ellipse', path: 'ellipse(30% 50% at 50% 50%)' }
].map(shape => ({ ...shape, parsed: parseClipPath(shape.path) }));

function handlePathInput(event) {
  const input = event.target.value;
  pathInput.value = input;
  emit('path-changed', input);
}

function selectShape(shapePath) {
  pathInput.value = shapePath;
  emit('path-changed', shapePath);
}

function finishEditing() {
  isEditing.value = false;
  if (!props.pathError) pathInput.value = props.clipPathValue;
}

watch(() => [props.clipPathValue, props.pathError], ([newValue, error]) => {
  if (!isEditing.value && !error) pathInput.value = newValue;
});
</script>

<style scoped>
aside {
  min-width: 0;
  min-height: 0;
  overflow: auto;
  padding: 20px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--panel);
  color: var(--text);
}

.sidebar-intro h2 {
  margin: 0 0 6px;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -.8px;
  line-height: 1.1;
}

.sidebar-intro p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}

.input-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 16px;
}

.section-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 500;
}

.section-count {
  color: var(--muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.btn-group {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
}

.shape-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 0;
  min-height: 54px;
  padding: 6px 2px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: var(--surface);
  color: var(--text);
  font-family: inherit;
  font-size: 10px;
  line-height: 1.2;
  cursor: pointer;
  transition: background 160ms ease, border-color 160ms ease, color 160ms ease;
}

.shape-btn:disabled { opacity: .4; }
.shape-btn:hover:enabled {
  border-color: var(--brand-three);
  background: color-mix(in srgb, var(--brand-three) 10%, var(--surface));
}

.shape-btn[aria-pressed="true"] {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--brand-one) 14%, var(--surface));
}

.shape {
  width: 22px;
  height: 22px;
  background: var(--brand-three);
  pointer-events: none;
}

.shape-btn[aria-pressed="true"] .shape {
  background: var(--accent);
}

.path-group {
  padding-top: 16px;
  border-top: 1px solid var(--border);
}

textarea {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--surface);
  color: var(--text);
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', monospace;
  font-size: 12px;
  line-height: 1.5;
  resize: vertical;
}

textarea[aria-invalid="true"] {
  border-color: var(--accent);
}

.shape-btn:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--brand-three);
  outline-offset: 3px;
}

.input-group p {
  margin: 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.55;
}

.input-group .error {
  color: #ffaaa2;
}

@media (max-width: 760px) {
  aside { overflow: visible; }
}

@media (prefers-reduced-motion: reduce) {
  .shape-btn { transition: none; }
}
</style>
