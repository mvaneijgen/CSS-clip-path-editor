
<template>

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

  <div class="bar result">
    <div class="bar-inner">
      <pre>{{ clipPathStyle }}</pre>
      <button class="btn" @click="copyToClipboard">
        Copy
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { useStorage } from '@vueuse/core'

// GSAP setup
import { gsap, Draggable } from "gsap/all";
gsap.registerPlugin(Draggable);
let ctx;

const title = "CSS clip-path editor";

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
// END Methods --------------//

//--------------------------------//
// Mounted 
//--------------------------------//
onMounted(async () => {
  // Mark as mounted - this allows localStorage values to be used
  // This prevents hydration mismatch by ensuring server and client initial renders match
  isMounted.value = true;
  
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
.interface{
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.btn-group{
  display: flex;
  gap: 10px;
}
.item {
  background-color: var(--brand-one);
  position: relative;
  width: 50vw;
  aspect-ratio: 1/1;
  display: grid; 

> * { grid-area: 1 / 1 / 2 / 2; } 

  >.inner {
    background-color: var(--brand-three);
    width: 100%;
    height: 100%;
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
</style>
