<template>
  <section class="result" aria-labelledby="result-title">
    <div class="bar-inner">
      <div class="code-output">
        <div class="output-heading">
          <h2 id="result-title">Your CSS</h2>
          <select v-if="morphPaths.length > 1" v-model="outputMode" aria-label="CSS output">
            <option value="separate">Separate steps</option>
            <option value="step">Current step</option>
            <option value="morph">Keyframes</option>
          </select>
        </div>
        <ol v-if="separateSteps" class="step-list" aria-label="CSS for each step">
          <li v-for="(declaration, index) in stepDeclarations" :key="index">
            <span class="step-label">Step {{ index + 1 }}</span>
            <pre><code>{{ declaration }}</code></pre>
            <button class="copy-step" type="button" :aria-label="`Copy step ${index + 1} CSS`"
              :disabled="isCopying" @click="copyToClipboard(declaration, `Copied step ${index + 1}.`)">Copy</button>
          </li>
        </ol>
        <pre v-else><code>{{ output }}</code></pre>
      </div>
      <button class="copy-btn" type="button" :disabled="isCopying" @click="copyToClipboard(output)">
        <span>{{ copyStatus === 'Copied!' ? 'Copied!' : separateSteps ? 'Copy all CSS' : 'Copy CSS' }}</span>
        <span class="button-icon" aria-hidden="true">
          <svg v-if="copyStatus === 'Copied!'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 12 4 4L19 6" /></svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3" /></svg>
        </span>
      </button>
    </div>
    <p v-if="copyStatus" class="copy-status" role="status">{{ copyStatus }}</p>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue';

const props = defineProps({
  clipPathStyle: {
    type: String,
    required: true
  },
  morphPaths: { type: Array, required: true }
});

const outputMode = ref('separate');
const separateSteps = computed(() => props.morphPaths.length > 1 && outputMode.value === 'separate');
const stepDeclarations = computed(() => props.morphPaths.map(path => `clip-path: ${path};`));
const output = computed(() => {
  if (separateSteps.value) {
    return stepDeclarations.value.map((css, index) => `.step-${index + 1} {\n  ${css}\n}`).join('\n\n');
  }
  if (props.morphPaths.length === 1 || outputMode.value === 'step') return props.clipPathStyle;
  const intervals = props.morphPaths.length - 1;
  const frames = props.morphPaths.map((path, index) => {
    const percent = Number((index * 100 / intervals).toFixed(6));
    return `  ${percent}% { clip-path: ${path}; }`;
  });
  return `@keyframes clip-morph {\n${frames.join('\n')}\n}\n\n.morph {\n  animation: clip-morph ${intervals}s linear both;\n}`;
});

const copyStatus = ref('');
const isCopying = ref(false);

async function copyToClipboard(css, successMessage = 'Copied!') {
  isCopying.value = true;
  copyStatus.value = '';
  try {
    await navigator.clipboard.writeText(css);
    copyStatus.value = successMessage;
  } catch {
    copyStatus.value = 'Copy failed. Select the CSS and copy it manually.';
  } finally {
    isCopying.value = false;
  }
}

watch(output, () => { copyStatus.value = ''; });
</script>

<style scoped>
.result { flex-shrink: 0; width: 100%; padding: 14px 20px; border: 1px solid var(--border); border-radius: 14px; background: var(--panel); color: var(--text); }
.bar-inner { display: flex; align-items: center; gap: 24px; }
.code-output { flex: 1; min-width: 0; }
.output-heading { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
h2 { margin: 0; font-size: 12px; font-weight: 600; color: var(--muted); }
select { padding: 3px 6px; border: 1px solid var(--border); border-radius: 6px; font: inherit; font-size: 12px; background: var(--surface); color: var(--text); }
pre { max-height: 4.8em; overflow: auto; margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; user-select: all; font: 12px/1.6 'SFMono-Regular', Consolas, 'Liberation Mono', monospace; color: var(--brand-three); }
code { font: inherit; }
.step-list { max-height: 9rem; overflow: auto; margin: 0; padding: 0; list-style: none; }
.step-list li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 5px 4px; }
.step-list li + li { border-top: 1px solid var(--border); }
.step-list pre { max-height: none; }
.step-label { color: var(--muted); font-size: 12px; white-space: nowrap; }
.copy-step { min-height: 30px; padding: 3px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); font-size: 12px; }
.copy-step:hover { border-color: var(--muted); }
.copy-step:focus-visible { outline-offset: 1px; }
.copy-btn { flex-shrink: 0; display: inline-flex; align-items: stretch; overflow: hidden; min-height: 44px; border: 0; border-radius: 30px; padding: 0; color: white; background: var(--action); font-size: 14px; font-weight: 700; transition: box-shadow .15s; }
.copy-btn > span:first-child { padding: 12px 18px; }
.button-icon { display: grid; place-items: center; width: 42px; background: color-mix(in srgb, var(--brand-one) 20%, var(--panel)); color: var(--accent); }
.button-icon svg { width: 18px; height: 18px; }
.copy-btn:hover { box-shadow: 0 3px 12px #e2362826; }
.copy-btn:focus-visible { outline: 2px solid var(--brand-three); outline-offset: 4px; }
.copy-btn:disabled { opacity: .6; }
.copy-status { margin: 8px 0 0; color: var(--text); font-size: 12px; }
@media (max-width: 760px) {
  .result { padding: 18px 20px; }
  .bar-inner { align-items: flex-start; flex-direction: column; gap: 14px; }
  .code-output { width: 100%; }
}
@media (prefers-reduced-motion: reduce) {
  .copy-btn { transition: none; }
}
</style>
