
<template>

<section class="tool">
<div class="interface">
  <div class="item" ref="itemContainer">
    <ul class="draggable">
      <li 
        class="handle" 
        v-for="(item, index) in activeClipPath.points"
        :key="index"
        :ref="el => { if (el) handleRefs[index] = el }"
      ></li>
    </ul>
    <div class="inner" :style="clipPathStyle"></div>
  </div>
  <div class="btn-group">
    <button class="btn" data-icon="minus" @click="removePoint">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-minus"><path d="M5 12h14"/></svg>
    </button>
    <button class="btn" data-icon="add" @click="addPoint">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-plus"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
    </button>
  </div>
  </div>
<aside>
  <h1>{{title}}</h1>
  <span class="version">v{{version}}</span>
  <div class="input-group">
    <label for="edit-path">Edit path</label>
    <input 
      type="text" 
      id="edit-path" 
      :value="pathInput"
      @input="handlePathInput"
      placeholder="polygon(50% 0%, 100% 100%, 0% 100%)"
    >
  </div>
  <div class="input-group">
    <label for="shape-select">Default shapes</label>
    <div class="btn-group">
    <button class="shape-btn" @click="setDefaultShape()" data-shape="polygon(50% 0%, 100% 100%, 0% 100%)">
      <div class="shape"></div>
      <span>Triangle</span>
    </button>
    <button class="shape-btn" @click="setDefaultShape()" data-shape="polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)">
      <div class="shape"></div>
      <span>Rectangle</span>
    </button>
    <button class="shape-btn" @click="setDefaultShape()" data-shape="polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)">
      <div class="shape"></div>
      <span>Pentagon</span>
    </button>
    <button class="shape-btn" @click="setDefaultShape()" data-shape="polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)">
      <div class="shape"></div>
      <span>Hexagon</span>
    </button>
    <button class="shape-btn" @click="setDefaultShape()" data-shape="polygon(50% 0%, 90% 20%, 100% 60%, 75% 100%, 25% 100%, 0% 60%, 10% 20%)">
      <div class="shape"></div>
      <span>Heptagon</span>
    </button>
    <button class="shape-btn" @click="setDefaultShape()" data-shape="polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)">
      <div class="shape"></div>
      <span>Octagon</span>
    </button>
    <button class="shape-btn" @click="setDefaultShape()" data-shape="polygon(50% 0%, 83% 12%, 100% 43%, 94% 78%, 68% 100%, 32% 100%, 6% 78%, 0% 43%, 17% 12%)">
      <div class="shape"></div>
      <span>Nonagon</span>
    </button>
    <button class="shape-btn" @click="setDefaultShape()" data-shape="polygon(50% 0%, 80% 10%, 100% 35%, 100% 70%, 80% 90%, 50% 100%, 20% 90%, 0% 70%, 0% 35%, 20% 10%)">
      <div class="shape"></div>
      <span>Decagon</span>
    </button>
    <button class="shape-btn" @click="setDefaultShape()" data-shape="polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 86% 100%, 50% 70%, 17% 100%, 32% 57%, 2% 35%, 39% 35%)">
      <div class="shape"></div>
      <span>Star</span>
    </button>
    <button class="shape-btn" @click="setDefaultShape()" data-shape="polygon(0% 0%, 0% 100%, 20% 100%, 20% 20%, 80% 20%, 80% 80%, 20% 80%, 20% 100%, 100% 100%, 100% 0%)">
      <div class="shape"></div>
      <span>Frame</span>
    </button>
    <button class="shape-btn" @click="setDefaultShape()" data-shape="circle(50% at 50% 50%)">
      <div class="shape"></div>
      <span>Circle</span>
    </button>
    <button class="shape-btn" @click="setDefaultShape()" data-shape="ellipse(30% 50% at 50% 50%)">
      <div class="shape"></div>
      <span>Ellipse</span>
    </button>
  </div>
  </div>
</aside>
</section>
  <div class="bar result">
    <div class="bar-inner">
      <pre>{{ clipPathStyle }}</pre>
      <button class="btn" @click="copyToClipboard">Copy</button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useStorage } from '@vueuse/core'

// GSAP setup
import { gsap, Draggable } from "gsap/all";
gsap.registerPlugin(Draggable);
let ctx;

const title = "CSS clip-path editor";
const version = "1.0";
// Default value that will be used during SSR to prevent hydration mismatch
const defaultClipPath = {
  type: "polygon",
  points: [
    '50% 0%',
    '100% 100%',
    '0% 100%',
  ],
};

// Track if component is mounted (client-side only)
const isMounted = ref(false);

// Use useStorage - it will sync with localStorage after mount
const clipPath = useStorage('clipPath', defaultClipPath);

//--------------------------------//
// Refs 
//--------------------------------//
const itemContainer = ref(null);
const handleRefs = ref([]);
let draggables = [];
const pathInput = ref('');
// END Refs --------------//

//--------------------------------//
// Computed
//--------------------------------//
const activeClipPath = computed(() => {
  return isMounted.value ? clipPath.value : defaultClipPath;
});

const clipPathStyle = computed(() => {
  const value = activeClipPath.value.points.map((p) => p.trim()).join(", ");
  return `clip-path: ${activeClipPath.value.type}(${value});`;
});

// Computed property for the input field - shows just the polygon part without "clip-path: "
const pathInputValue = computed(() => {
  const value = activeClipPath.value.points.map((p) => p.trim()).join(", ");
  return `${activeClipPath.value.type}(${value})`;
});
// END Computed --------------------------------//

//--------------------------------//
// Draggable conversion logic 
//--------------------------------//
function parsePercentage(value, dimension) {
  const match = value.match(/([\d.]+)%/);
  if (!match) return 0;
  const percent = parseFloat(match[1]);
  const containerSize = dimension === 'x' 
    ? itemContainer.value?.offsetWidth || 300 
    : itemContainer.value?.offsetHeight || 300;
  return (percent / 100) * containerSize;
}

function toPercentage(value, dimension) {
  const containerSize = dimension === 'x'
    ? itemContainer.value?.offsetWidth || 300
    : itemContainer.value?.offsetHeight || 300;
  const percent = (value / containerSize) * 100;
  return `${Math.round(Math.max(0, Math.min(100, percent)))}%`;
}
// END Draggable conversion logic --------------//

//--------------------------------//
// Methods 
//--------------------------------//
function setDefaultShape() {
  const shape = event.target.dataset.shape;
  parsePathFromInput(shape);
}
function initializeDraggables() {
  if (!itemContainer.value || !ctx) return;
  
  const container = itemContainer.value;
  
  handleRefs.value.forEach((handle, index) => {
    if (!handle) return;
    
    // Skip if this handle already has a draggable instance
    if (draggables[index]) return;
    
    const handleSize = handle.offsetWidth;
    // Use activeClipPath to get the current points (which will be from localStorage after mount)
    const point = activeClipPath.value.points[index];
    if (!point) return;
    
    const [xPercent, yPercent] = point.split(' ').map(v => v.trim());
    const x = parsePercentage(xPercent, 'x') - handleSize / 2; 
    const y = parsePercentage(yPercent, 'y') - handleSize / 2;
    
    gsap.set(handle, { x, y });
    
    const draggable = Draggable.create(handle, {
      bounds: {
        minX: -handleSize / 2,
        maxX: container.offsetWidth - handleSize / 2,
        minY: -handleSize / 2,
        maxY: container.offsetHeight - handleSize / 2,
      },
      onDrag: function() {
        const newX = toPercentage(this.x + handleSize / 2, 'x');
        const newY = toPercentage(this.y + handleSize / 2, 'y');
        clipPath.value.points[index] = `${newX} ${newY}`;
        // Update input field when dragging (only if input doesn't have focus)
        if (document.activeElement?.id !== 'edit-path') {
          pathInput.value = pathInputValue.value;
        }
      }
    });
    draggables[index] = draggable[0];
  });
}

function cleanupDraggables() {
  // Kill all existing draggables
  draggables.forEach((draggable) => {
    if (draggable) {
      draggable.kill();
    }
  });
  draggables = [];
}

function addPoint() {

  const lastPoint = clipPath.value.points[clipPath.value.points.length - 1];
  const firstPoint = clipPath.value.points[0];
  console.log(lastPoint, firstPoint);
  // fix NaN NaN
  // example 50% 100% 0% 0% should be 25% 50%
  const middlePoint = `${(parseFloat(lastPoint.split(' ')[0]) + parseFloat(firstPoint.split(' ')[0])) / 2}% ${(parseFloat(lastPoint.split(' ')[1]) + parseFloat(firstPoint.split(' ')[1])) / 2}%`;
  console.log(middlePoint);
  clipPath.value.points.push(middlePoint);
  
  // Wait for DOM to update, then initialize draggable for the new handle
  nextTick(() => {
    initializeDraggables();
  });
}

function removePoint() {
  // Always modify the actual storage value, not the computed
  const removedIndex = clipPath.value.points.length - 1;
  clipPath.value.points.pop();
  
  // Clean up the draggable instance for the removed handle
  if (draggables[removedIndex]) {
    draggables[removedIndex].kill();
    delete draggables[removedIndex];
  }
}

function copyToClipboard() {
  navigator.clipboard.writeText(clipPathStyle.value);
}

// Handle input changes from the path input field
function handlePathInput(event) {
  const input = event.target.value;
  pathInput.value = input;
  parsePathFromInput(input);
}

// Parse the clip-path string from input and update points
function parsePathFromInput(inputValue) {
  const input = (inputValue || pathInput.value).trim();
  if (!input) return;
  
  // Match pattern like: polygon(50% 0%, 100% 100%, 0% 100%)
  // or: clip-path: polygon(50% 0%, 100% 100%, 0% 100%);
  const match = input.match(/(?:clip-path:\s*)?(\w+)\s*\(([^)]+)\)/);
  
  if (!match) {
    // Invalid format - don't update, but keep the input value for user to fix
    return;
  }
  
  const type = match[1]; // e.g., "polygon"
  const pointsString = match[2]; // e.g., "50% 0%, 100% 100%, 0% 100%"
  
  // Split by comma and clean up each point
  const points = pointsString
    .split(',')
    .map(p => p.trim())
    .filter(p => p.length > 0);
  
  // Validate that each point has two values (x and y)
  const validPoints = points.filter(p => {
    const parts = p.trim().split(/\s+/);
    return parts.length >= 2;
  });
  
  if (validPoints.length > 0) {
    // Update the clipPath value
    clipPath.value.type = type;
    clipPath.value.points = validPoints;
    
    // Reinitialize draggables after points change
    cleanupDraggables();
    nextTick(() => {
      initializeDraggables();
    });
  }
}
// END Methods --------------//

//--------------------------------//
// Mounted 
//--------------------------------//
// Watch for changes in clipPath to update the input field
// This ensures the input stays in sync when points are changed via dragging
watch(pathInputValue, (newValue) => {
  // Only update on client side and if the input doesn't have focus
  if (!isMounted.value) return;
  
  const editPathInput = document.getElementById('edit-path');
  if (editPathInput && document.activeElement !== editPathInput) {
    pathInput.value = newValue;
  }
});

onMounted(async () => {
  // Mark as mounted - this allows localStorage values to be used
  // This prevents hydration mismatch by ensuring server and client initial renders match
  isMounted.value = true;
  
  // Initialize the input field with current path
  pathInput.value = pathInputValue.value;
  
  if (!itemContainer.value) return;
  
  // Initialize GSAP context
  ctx = gsap.context(() => {
    // Wait for DOM to be fully updated before initializing draggables
    nextTick(() => {
      initializeDraggables();
    });
  }, itemContainer.value);
});

onUnmounted(() => {
  cleanupDraggables();
  if (ctx) {
    ctx.revert();
  }
});
// END Mounted --------------//
</script>


<style scoped lang="scss">
.tool{
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  // gap: 10px;
}
.interface{
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.btn-group{
  display: flex;
  flex-flow: row wrap;
  gap: 10px;
}
.item {
  background-color: var(--brand-one);
  position: relative;
  width: 50vmin;
  aspect-ratio: 1/1;
  display: grid; 

> * { grid-area: 1 / 1 / 2 / 2; } 

  >.inner {
    background-color: var(--brand-three);
    width: 100%;
    height: 100%;
  }
}
.shape-btn{
  display: flex;
justify-content: center;
align-items: center;
flex-direction: column;
gap: 10px;
.shape{
  width: 50px;
  height: 50px;
  background-color: var(--brand-three);
  clip-path: data-shape;
  pointer-events: none;
}
}
.draggable {
  position: relative;
  padding: 0;
  margin: 0;
  width: 100%;
  height: 100%;
  list-style: none;
  pointer-events: none;

  li.handle {
    position: absolute;
    list-style: none;
    display: block;
    width: 30px;
    height: 30px;
    background-color: var(--brand-light);
    border-radius: 50%;
    pointer-events: all;
    z-index: 10;
    left: 0;
    top: 0;
    
    &:active {
      cursor: grabbing;
    }
  }
}
.result{
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  background-color: var(--brand-dark);
  color: var(--brand-three);
  border-radius: 10px;
  padding: 10px 30px;
  overflow-y: auto;
  button{
    position: absolute;
    right: 60px;
    top: 50%;
    transform: translateY(-50%);
  }
}
aside{
  // position: fixed;
  top: 0;
  right: 0;
  width: 300px;
  height: 100vh;
  background-color: color-mix(in srgb, var(--brand-dark) 50%, transparent);
  color: var(--brand-three);
  padding: 30px;
}
.input-group{
  display: flex;
  flex-direction: column;
  gap: 10px;
  input{
    padding: 10px;
}
}
</style>
