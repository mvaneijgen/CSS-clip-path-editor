<template>
  <div class="interface">
    <div class="canvas-heading">
      <h2>Your canvas</h2>
      <button v-if="morphPaths.length > 1" type="button" class="playback" @click="togglePreview">
        <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
          <rect v-if="preview" x="3" y="3" width="10" height="10" rx="1" />
          <path v-else d="M4 2 14 8 4 14Z" />
        </svg>
        {{ preview ? 'Stop preview' : 'Play morph' }}
      </button>
      <span v-else class="live-badge"><span aria-hidden="true"></span> Live preview</span>
    </div>
    <div class="stage">
      <div class="item" ref="itemContainer">
      <span class="corner corner-tl" aria-hidden="true"></span>
      <span class="corner corner-tr" aria-hidden="true"></span>
      <span class="corner corner-bl" aria-hidden="true"></span>
      <span class="corner corner-br" aria-hidden="true"></span>
      <svg v-if="ghostShapes.length && !preview" class="ghost-shapes"
        viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <template v-for="(shape, index) in ghostShapes" :key="index">
          <polygon v-if="shape.type === 'polygon'" :points="shape.points.join(' ').replaceAll('%', '')" />
          <ellipse v-else v-bind="roundGeometry(shape)" />
        </template>
      </svg>
      <div ref="shapeFill" class="inner" :style="{ clipPath: pathValue }"></div>
      <button
        v-for="(handle, index) in handles"
        v-show="!preview"
        :key="`${clipPath.type}-${index}`"
        type="button"
        class="handle"
        :style="{ left: `${handle.x}%`, top: `${handle.y}%` }"
        :aria-label="`${handle.label}: ${handle.x}% ${handle.y}%`"
        :title="handle.label"
        aria-describedby="handle-help"
        @pointerdown="startDrag($event, index)"
        @pointermove="dragHandle"
        @pointerup="stopDrag"
        @pointercancel="stopDrag"
        @lostpointercapture="drag = null"
        @keydown="moveWithKeyboard($event, index)"
      ><span aria-hidden="true">{{ roundShape ? '+' : index + 1 }}</span></button>
      </div>
    </div>
    <p id="handle-help">Drag a point. Or use <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> <span class="shift-help">Hold <kbd>Shift</kbd> for bigger moves.</span></p>
    <div v-if="roundShape" class="radii">
      <label>
        {{ clipPath.type === 'circle' ? 'Radius' : 'Horizontal radius' }}: {{ roundShape.rx }}%
        <input type="range" min="0" max="100" step="1" :value="roundShape.rx"
          @input="updateRadius('rx', $event.target.value)">
      </label>
      <label v-if="clipPath.type === 'ellipse'">
        Vertical radius: {{ roundShape.ry }}%
        <input type="range" min="0" max="100" step="1" :value="roundShape.ry"
          @input="updateRadius('ry', $event.target.value)">
      </label>
    </div>
    <div class="canvas-footer">
      <span class="shape-summary">{{ clipPath.type }} <span>{{ roundShape ? '1 center point' : `${clipPath.points.length} points` }}</span></span>
      <div class="btn-group" role="group" aria-label="Polygon points">
      <button type="button" class="btn" aria-label="Remove point"
        :disabled="clipPath.type !== 'polygon' || clipPath.points.length <= 3"
        title="Remove point" @click="$emit('remove-point')">−</button>
      <button type="button" class="btn" aria-label="Add point"
        :disabled="clipPath.type !== 'polygon'"
        title="Add point" @click="$emit('add-point')">+</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, shallowRef, watch, onBeforeUnmount } from 'vue';
import { formatClipPath } from '../composables/useClipPath';

const props = defineProps({
  clipPath: { type: Object, required: true },
  ghostShapes: { type: Array, default: () => [] },
  morphPaths: { type: Array, default: () => [] }
});
const emit = defineEmits(['update-point', 'add-point', 'remove-point']);
const itemContainer = ref(null);
const shapeFill = ref(null);
const preview = shallowRef(null);
let drag = null;

const pathValue = computed(() => formatClipPath(props.clipPath));
function roundGeometry(shape) {
  const [radii, center] = shape.points[0].split(' at ');
  const [rx, ry = rx] = radii.split(' ').map(parseFloat);
  const [cx, cy] = center.split(' ').map(parseFloat);
  return { cx, cy, rx, ry };
}

const roundShape = computed(() => props.clipPath.type === 'polygon' ? null : roundGeometry(props.clipPath));

const handles = computed(() => {
  if (props.clipPath.type === 'polygon') {
    return props.clipPath.points.map((point, index) => {
      const [x, y] = point.split(' ').map(parseFloat);
      return { x, y, label: `Point ${index + 1}`, kind: 'point' };
    });
  }
  return [{ x: roundShape.value.cx, y: roundShape.value.cy, label: 'Center', kind: 'center' }];
});

function stopPreview() {
  preview.value?.cancel();
  preview.value = null;
}

function togglePreview() {
  if (preview.value) {
    stopPreview();
    return;
  }
  drag = null;
  const animation = shapeFill.value.animate(
    props.morphPaths.map(clipPath => ({ clipPath })),
    { duration: (props.morphPaths.length - 1) * 1000, easing: 'linear' }
  );
  preview.value = animation;
  animation.onfinish = () => {
    if (preview.value === animation) stopPreview();
  };
}

watch(() => props.morphPaths, stopPreview);
onBeforeUnmount(stopPreview);

function percentage(value) {
  return Math.round(Math.max(0, Math.min(100, value)) * 100) / 100;
}

function updateHandle(index, x, y) {
  const handle = handles.value[index];
  if (!handle) return;
  if (handle.kind === 'point') {
    emit('update-point', index, `${percentage(x)}% ${percentage(y)}%`);
    return;
  }
  const shape = { ...roundShape.value };
  shape.cx = percentage(x);
  shape.cy = percentage(y);
  updateRoundShape(shape);
}

function updateRadius(axis, value) {
  updateRoundShape({ ...roundShape.value, [axis]: percentage(Number(value)) });
}

function updateRoundShape(shape) {
  const radii = props.clipPath.type === 'circle' ? `${shape.rx}%` : `${shape.rx}% ${shape.ry}%`;
  emit('update-point', 0, `${radii} at ${shape.cx}% ${shape.cy}%`);
}

function startDrag(event, index) {
  if (event.button !== 0 || !event.isPrimary) return;
  const bounds = itemContainer.value.getBoundingClientRect();
  const handle = handles.value[index];
  drag = {
    index, pointerId: event.pointerId,
    offsetX: (event.clientX - bounds.left) / bounds.width * 100 - handle.x,
    offsetY: (event.clientY - bounds.top) / bounds.height * 100 - handle.y
  };
  event.currentTarget.setPointerCapture(event.pointerId);
}

function dragHandle(event) {
  if (!drag || drag.pointerId !== event.pointerId) return;
  const bounds = itemContainer.value.getBoundingClientRect();
  updateHandle(drag.index,
    (event.clientX - bounds.left) / bounds.width * 100 - drag.offsetX,
    (event.clientY - bounds.top) / bounds.height * 100 - drag.offsetY);
}

function stopDrag(event) {
  if (!drag || drag.pointerId !== event.pointerId) return;
  drag = null;
  event.currentTarget.releasePointerCapture(event.pointerId);
}

function moveWithKeyboard(event, index) {
  const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!direction) return;
  event.preventDefault();
  const step = event.shiftKey ? 10 : 1;
  const handle = handles.value[index];
  updateHandle(index, handle.x + direction[0] * step, handle.y + direction[1] * step);
}
</script>

<style scoped>
.interface { min-width: 0; min-height: 0; display: flex; flex-direction: column; color: var(--text); background: var(--panel); border: 1px solid var(--border); border-radius: 16px; overflow: hidden; }
.canvas-heading { display: flex; flex-shrink: 0; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 22px 0; }
h2 { font-size: 15px; font-weight: 600; margin: 0; }
.live-badge { display: inline-flex; align-items: center; gap: 7px; color: #d5d6e6; font-size: 11px; }
.live-badge > span { width: 6px; height: 6px; border-radius: 50%; background: var(--brand-three); }
.playback { display: inline-flex; align-items: center; gap: 6px; min-height: 30px; padding: 4px 10px; border: 1px solid var(--border); border-radius: 20px; background: transparent; color: var(--brand-three); font-size: 12px; font-weight: 600; }
.playback:hover { background: var(--surface); }
.stage { container-type: size; flex: 1; display: grid; place-items: center; min-height: 200px; padding: 24px; background-image: radial-gradient(circle, #ffffff16 1px, transparent 1px); background-size: 20px 20px; background-position: center; margin: 12px 0 0; }
.item { position: relative; width: min(100cqw, 100cqh); aspect-ratio: 1; outline: 1px solid #ffffff15; background: #ffffff03; }
.inner { position: absolute; inset: 0; background: radial-gradient(ellipse at 96% 4%, var(--brand-three), transparent 68%), radial-gradient(ellipse at 5% 100%, var(--brand-one), transparent 75%), linear-gradient(140deg, #7377b7, var(--brand-two)); }
.ghost-shapes { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; fill: none; stroke: #e8e9fa; stroke-width: 2px; stroke-dasharray: 5 4; opacity: .65; }
.ghost-shapes > * { vector-effect: non-scaling-stroke; }
.ghost-shapes + .inner { opacity: .65; }
.corner { position: absolute; width: 10px; height: 10px; border-color: #a9abc2; border-style: solid; pointer-events: none; }
.corner-tl { left: 0; top: 0; border-width: 1px 0 0 1px; }
.corner-tr { right: 0; top: 0; border-width: 1px 1px 0 0; }
.corner-bl { left: 0; bottom: 0; border-width: 0 0 1px 1px; }
.corner-br { right: 0; bottom: 0; border-width: 0 1px 1px 0; }
.handle { position: absolute; display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 0; background: transparent; transform: translate(-50%, -50%); touch-action: none; cursor: grab; z-index: 1; border-radius: 50%; }
.handle span { display: grid; place-items: center; width: 23px; height: 23px; border: 2px solid white; border-radius: 50%; color: var(--brand-dark); background: #fff; font-size: 10px; font-weight: 700; box-shadow: 0 2px 8px #14152e33; transition: background .15s, color .15s; }
.handle:hover span, .handle:focus-visible span, .handle:active span { color: white; background: var(--action); }
.handle:focus-visible { outline: 2px solid var(--brand-three); outline-offset: 2px; }
.handle:active { cursor: grabbing; }
#handle-help { flex-shrink: 0; padding: 0 18px; margin: 4px 0 14px; color: #c4c5d8; font-size: 11px; line-height: 1.8; text-align: center; }
kbd { display: inline-block; min-width: 17px; padding: 0 3px; margin: 0 1px; border: 1px solid #ffffff30; border-radius: 4px; color: #e9e9f2; font: inherit; font-size: 10px; line-height: 1.5; }
.shift-help { display: inline-block; margin-left: 6px; }
.canvas-footer { display: flex; flex-shrink: 0; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 20px; border-top: 1px solid var(--border); }
.shape-summary { font-size: 13px; font-weight: 600; text-transform: capitalize; }
.shape-summary > span { margin-left: 12px; padding-left: 12px; border-left: 1px solid #ffffff25; color: #c4c5d8; font-size: 11px; font-weight: 400; text-transform: none; }
.btn-group { display: flex; gap: 8px; }
.btn { width: 38px; height: 36px; border: 1px solid #ffffff30; border-radius: 8px; color: white; background: #ffffff0d; font-size: 23px; line-height: 1; transition: background .15s; }
.btn:hover:not(:disabled) { background: #ffffff24; }
.btn:disabled { opacity: .3; }
.radii { display: flex; flex-shrink: 0; justify-content: center; flex-wrap: wrap; gap: 12px 24px; padding: 0 24px 12px; }
.radii label { display: flex; flex-direction: column; gap: 5px; color: #d5d6e6; font-size: 12px; }
.radii input { accent-color: var(--brand-three); max-width: 100%; min-height: 24px; }
@media (max-width: 1000px) {
  .shift-help { display: block; margin: 4px 0 0; }
}
@media (max-width: 760px) {
  .stage { container-type: normal; flex: none; padding: 28px 32px; min-height: 0; }
  .item { width: min(100%, 62svh); }
  #handle-help { margin-top: 8px; }
  .canvas-footer { padding: 14px 22px; }
}
@media (prefers-reduced-motion: reduce) {
  .handle span, .btn { transition: none; }
}
</style>
