
<template>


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
  <div class="bar result">
    <div class="bar-inner">
      <pre>{{ clipPathStyle }}</pre>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue';
// GSAP setup
import { gsap, Draggable } from "gsap/all";
gsap.registerPlugin(Draggable);

const title = "CSS clip-path editor";

const itemContainer = ref(null);
const handleRefs = ref([]);
let draggables = [];
let ctx;

const clipPath = reactive({
  type: "polygon",
  points: [
    '50% 0%',
    '100% 100%',
    '0% 100%',
  ],
});

const clipPathStyle = computed(() => {
  const value = clipPath.points.map((p) => p.trim()).join(", ");
  return `clip-path: ${clipPath.type}(${value});`;
});

// Convert percentage string to pixel position
function parsePercentage(value, dimension) {
  const match = value.match(/([\d.]+)%/);
  if (!match) return 0;
  const percent = parseFloat(match[1]);
  const containerSize = dimension === 'x' 
    ? itemContainer.value?.offsetWidth || 300 
    : itemContainer.value?.offsetHeight || 300;
  return (percent / 100) * containerSize;
}

// Convert pixel position to percentage string
function toPercentage(value, dimension) {
  const containerSize = dimension === 'x'
    ? itemContainer.value?.offsetWidth || 300
    : itemContainer.value?.offsetHeight || 300;
  const percent = (value / containerSize) * 100;
  return `${Math.max(0, Math.min(100, percent))}%`;
}


onMounted(async () => {
  await nextTick(); // Wait for DOM to be fully rendered
  
  if (!itemContainer.value) return;
  
  ctx = gsap.context(() => {
    const container = itemContainer.value;
    
    // Initialize draggables for each handle
    handleRefs.value.forEach((handle, index) => {
      if (!handle) return;
      
      // Parse initial position
      const handleSize = handle.offsetWidth;
      const point = clipPath.points[index];
      const [xPercent, yPercent] = point.split(' ').map(v => v.trim());
      const x = parsePercentage(xPercent, 'x') - handleSize / 2; 
      const y = parsePercentage(yPercent, 'y') - handleSize / 2; // Center the 10px handle
      
      // Set initial position using transform
      gsap.set(handle, { x, y });
      
      // Create draggable with bounds that account for handle size (10px)
      const draggable = Draggable.create(handle, {
        type: "x,y",
        liveSnap: {
          x: function (value) {
            return Math.round(value);
          },
          y: function (value) {
            return Math.round(value);
          },
        },
        bounds: {
          minX: -handleSize / 2,
          maxX: container.offsetWidth - handleSize / 2,
          minY: -handleSize / 2,
          maxY: container.offsetHeight - handleSize / 2,
        },
        onDrag: function() {
          // round to sholw nombers
          const newX = toPercentage(Math.round(this.x + handleSize / 2), 'x');
          const newY = toPercentage(Math.round(this.y + handleSize / 2), 'y');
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
</script>


<style scoped lang="scss">
.item {
  position: relative;
  width: 500px;
  height: 500px;
  display: grid; 

> * { grid-area: 1 / 1 / 2 / 2; } 

  >.inner {
    background-color: var(--brand-one);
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
  height: 100px;
  background-color: var(--brand-dark);
  border-radius: 10px;
  padding: 10px;
  overflow-y: auto;
}
</style>
