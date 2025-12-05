
<template>

<div class="inner">
  <div class="item" ref="itemContainer">
    <ul class="draggable">
      <li 
        class="handle" 
        v-for="(item, index) in clipPath.points"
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
      <button class="btn" data-icon="copy">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-copy"><path d="M16 4h2v16H4V6h2M15 3H9v20h6V3z"/></svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import { useStorage } from '@vueuse/core'

// GSAP setup
import { gsap, Draggable } from "gsap/all";
gsap.registerPlugin(Draggable);
let ctx;


const title = "CSS clip-path editor";



const clipPath = reactive({
  type: "polygon",
  points: [
    '50% 0%',
    '100% 100%',
    '0% 100%',
  ],
});

const state = useStorage('vue-use-local-storage', clipPath);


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
const clipPathStyle = computed(() => {
  const value = clipPath.points.map((p) => p.trim()).join(", ");
  return `clip-path: ${clipPath.type}(${value});`;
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
function addPoint() {
  clipPath.points.push('50% 0%');
}
function removePoint() {
  clipPath.points.pop();
}
// END Methods --------------//

//--------------------------------//
// Mounted 
//--------------------------------//
onMounted(async () => {
  
  if (!itemContainer.value) return;
  
  ctx = gsap.context(() => {
    const container = itemContainer.value;
    
    handleRefs.value.forEach((handle, index) => {
      if (!handle) return;
      
      const handleSize = handle.offsetWidth;
      const point = clipPath.points[index];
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
          clipPath.points[index] = `${newX} ${newY}`;
        }
      });
      draggables.push(draggable[0]);
    });
  }, itemContainer.value);
});

onUnmounted(() => {
  if (ctx) {
    ctx.revert();
  }
  draggables = [];
});
// END Mounted --------------//
</script>


<style scoped lang="scss">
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
  border-radius: 10px;
  padding: 10px;
  overflow-y: auto;
}
</style>
