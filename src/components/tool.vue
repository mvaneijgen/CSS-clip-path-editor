<template>
  <div class="app-shell">
    <header class="site-header">
      <a class="wordmark" href="./" aria-label="Clip-path editor home">
        <svg class="brand-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M5 5h22v22H5z" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3" />
          <path d="M8 24 16 7l9 17H8Z" fill="currentColor" />
        </svg>
        clip<span class="wordmark-slash">/</span>path
      </a>
      <span class="header-note">A little tool. Endless possibilities.</span>
      <span class="version">CSS playground <span>v{{ version }}</span></span>
    </header>

    <main>
      <section class="intro" aria-labelledby="editor-title">
        <h1 id="editor-title">CSS <span>clip-path</span> editor</h1>
        <p class="intro-copy">Add a step, then move its points to shape the morph.</p>
      </section>
      <section class="tool" aria-label="Shape editor">
        <div class="canvas-column">
          <MorphSteps
            :steps="steps" :active-index="activeIndex"
            @select="selectStep" @add="addStep" @remove="removeStep"
          />
          <ClipPathCanvas
            :key="activeIndex"
            :clip-path="activeClipPath"
            :ghost-shapes="ghostShapes"
            :morph-paths="morphPaths"
            @update-point="updatePoint"
            @add-point="addPoint"
            @remove-point="removePoint"
          />
        </div>
        <ClipPathSidebar
          :key="activeIndex"
          :clip-path-value="pathInputValue"
          :morph-shape="steps.length > 1 ? activeClipPath : null"
          :path-error="pathError"
          @path-changed="parsePathFromInput"
        />
      </section>
      <ClipPathResultBar :clip-path-style="clipPathStyle" :morph-paths="morphPaths" />
    </main>
    <!-- work:guide -->
    <details class="tool-guide">
      <summary>How to use Clip / Path</summary>
      <p>Draw a CSS clip-path by moving points on a polygon, circle or ellipse.</p>
      <p>Choose a star, drag a point inward and copy the CSS. For an animation, add a morph step, move the points and export the keyframes.</p>
      <h2>Can I edit an existing shape?</h2>
      <p>Paste its CSS into Edit path. Select a handle and press an arrow key for a small adjustment. Hold Shift to move farther.</p>
      <p><a href="https://filters.mvaneijgen.nl/">Filter Lab</a> · <a href="https://colors.mvaneijgen.nl/">4096 Colors</a> · <a href="https://mvaneijgen.nl/work/#clip-path">All projects</a></p>
    </details>
    <!-- /work:guide -->
    <footer class="site-footer">
      <component
        :is="'maker-credit'"
        project="Clip / Path"
        reason="I’d rather drag a point than guess a percentage. I wanted to shape a CSS clip-path by eye, see how it morphs and copy the code straight into a project."
      >
        <a href="https://mvaneijgen.nl/" style="color: inherit">About the maker</a>
      </component>
      <span>Polygon <span aria-hidden="true">/</span> Circle <span aria-hidden="true">/</span> Ellipse</span>
    </footer>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import { formatClipPath, useClipPath } from '../composables/useClipPath';
import MorphSteps from './MorphSteps.vue';
import ClipPathCanvas from './ClipPathCanvas.vue';
import ClipPathSidebar from './ClipPathSidebar.vue';
import ClipPathResultBar from './ClipPathResultBar.vue';

const version = '1.6';
const {
  steps, activeIndex, selectStep, addStep, removeStep,
  activeClipPath, clipPathStyle, pathInputValue, pathError,
  updatePoint, addPoint, removePoint, parsePathFromInput, setMounted
} = useClipPath();

const ghostShapes = computed(() => steps.value.filter((_, index) => index !== activeIndex.value));
const morphPaths = computed(() => steps.value.map(formatClipPath));

onMounted(setMounted);
</script>

<style scoped>
.app-shell { display: flex; flex-direction: column; width: 100%; min-height: max(680px, 100dvh); padding: 0 24px; }
.site-header { display: flex; flex-shrink: 0; align-items: center; gap: 24px; min-height: 58px; border-bottom: 1px solid var(--border); }
.wordmark { display: inline-flex; align-items: center; gap: 3px; color: var(--text); text-decoration: none; font-size: 25px; font-weight: 800; letter-spacing: -1.4px; }
.brand-mark { width: 34px; height: 34px; margin-right: 8px; color: var(--brand-one); }
.wordmark-slash { color: var(--brand-one); padding: 0 1px; }
.header-note { color: var(--muted); font-size: 12px; margin-left: 6px; }
.version { margin-left: auto; font-size: 12px; font-weight: 600; }
.version span { color: var(--muted); font-weight: 400; padding-left: 8px; }
main { flex: 1; display: grid; grid-template-rows: auto minmax(min-content, 1fr) auto; gap: 12px; }
.intro { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 17px 0 5px; }
h1 { margin: 0; font-size: 27px; line-height: 1.15; font-weight: 700; letter-spacing: -.8px; }
h1 span { color: var(--accent); }
.intro-copy { margin: 0; font-size: 13px; color: var(--muted); }
.tool {
  display: grid;
  min-height: 0;
  grid-template-columns: minmax(0, 1fr) 352px;
  gap: 16px;
}
.canvas-column { display: grid; grid-template-rows: auto minmax(min-content, 1fr); min-width: 0; gap: 10px; }
.site-footer { display: flex; flex-shrink: 0; align-items: center; justify-content: space-between; gap: 12px; padding: 2px 0; color: var(--muted); font-size: 10px; }
.site-footer maker-credit { --credit-panel: var(--panel); --credit-text: var(--text); --credit-accent: var(--accent); }
.site-footer span span { padding: 0 7px; color: #a0a1b0; }
@media (max-width: 1000px) {
  .app-shell { padding: 0 16px; }
  .tool { grid-template-columns: minmax(0, 1fr) 320px; gap: 16px; }
  .header-note { display: none; }
}
@media (max-width: 760px) {
  .app-shell { height: auto; min-height: 100dvh; padding: 0 14px; }
  .site-header { min-height: 58px; }
  main { display: flex; flex-direction: column; }
  .tool { grid-template-columns: minmax(0, 1fr); }
  .intro { align-items: flex-start; flex-direction: column; gap: 7px; padding: 17px 0 5px; }
  h1 { font-size: 25px; }
  .site-footer { flex-wrap: wrap; }
}
@media (max-width: 380px) {
  .app-shell { padding: 0 10px; }
  .version span { display: none; }
}
.tool-guide { max-width: 70ch; margin: 0 auto; padding: 1em 1.25em; font-size: 14px; line-height: 1.55; text-align: left; }
.tool-guide summary { cursor: pointer; font-weight: 600; }
.tool-guide p, .tool-guide h2 { margin: .75em 0 0; font-size: inherit; line-height: inherit; letter-spacing: normal; }
.tool-guide a { color: inherit; text-decoration: underline; text-underline-offset: .15em; }
</style>
