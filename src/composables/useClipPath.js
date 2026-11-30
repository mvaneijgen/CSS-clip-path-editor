import { ref, computed } from 'vue';
import { useStorage } from '@vueuse/core';

function createDefaultClipPath() {
  return { type: 'polygon', points: ['50% 0%', '100% 100%', '0% 100%'] };
}

const percentage = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%$/i;

function parsePercentages(value, count) {
  const parts = value.trim().split(/\s+/);
  if (parts.length !== count || parts.some(part => !percentage.test(part))) return null;
  const numbers = parts.map(parseFloat);
  if (numbers.some(number => !Number.isFinite(number) || number < 0 || number > 100)) return null;
  return numbers.map(number => `${number}%`).join(' ');
}

export function parseClipPath(input) {
  if (typeof input !== 'string') return null;
  const match = input.trim().match(/^(?:clip-path\s*:\s*)?(polygon|circle|ellipse)\s*\(([^()]*)\)\s*;?$/i);
  if (!match) return null;
  const type = match[1].toLowerCase();
  let points;

  if (type === 'polygon') {
    points = match[2].split(',').map(point => parsePercentages(point, 2));
    if (points.length < 3 || points.some(point => point === null)) return null;
  } else {
    const parts = match[2].trim().split(/\s+at\s+/i);
    if (parts.length !== 2) return null;
    const radius = parsePercentages(parts[0], type === 'circle' ? 1 : 2);
    const center = parsePercentages(parts[1], 2);
    if (radius === null || center === null) return null;
    points = [`${radius} at ${center}`];
  }

  return { type, points };
}

export function formatClipPath({ type, points }) {
  return `${type}(${points.join(', ')})`;
}

export function compatibleShapes(a, b) {
  return a.type === b.type && a.points.length === b.points.length;
}

function readMorph(value) {
  try {
    const stored = JSON.parse(value);
    // Older versions saved one shape directly under the same storage key.
    const shapes = Array.isArray(stored?.steps) ? stored.steps : [stored];
    const steps = shapes.map(shape => {
      if (typeof shape?.type !== 'string' || !Array.isArray(shape.points)
        || !shape.points.every(point => typeof point === 'string')) return null;
      return parseClipPath(formatClipPath(shape));
    });
    if (steps.length && steps.every(step => step && compatibleShapes(step, steps[0]))) {
      const index = stored.activeIndex;
      const activeIndex = Number.isInteger(index) && index >= 0 && index < steps.length ? index : 0;
      return { steps, activeIndex };
    }
  } catch {
    // Corrupt storage must not prevent the editor from opening.
  }
  return { steps: [createDefaultClipPath()], activeIndex: 0 };
}

export function useClipPath() {
  const defaultClipPath = createDefaultClipPath();
  const isMounted = ref(false);
  const pathError = ref('');
  const morph = useStorage('clipPath', { steps: [createDefaultClipPath()], activeIndex: 0 }, undefined, {
    serializer: { read: readMorph, write: JSON.stringify },
  });
  const clipPath = computed(() => morph.value.steps[morph.value.activeIndex]);

  // Keep server and initial client output identical until hydration completes.
  const steps = computed(() => isMounted.value ? morph.value.steps : [defaultClipPath]);
  const activeIndex = computed(() => isMounted.value ? morph.value.activeIndex : 0);
  const activeClipPath = computed(() => steps.value[activeIndex.value]);
  const pathInputValue = computed(() => formatClipPath(activeClipPath.value));
  const clipPathStyle = computed(() => `clip-path: ${pathInputValue.value};`);

  function selectStep(index) {
    if (!Number.isInteger(index) || index < 0 || index >= morph.value.steps.length) return false;
    morph.value.activeIndex = index;
    pathError.value = '';
    return true;
  }

  function addStep() {
    const index = morph.value.activeIndex + 1;
    const nextSteps = [...morph.value.steps];
    const { type, points } = clipPath.value;
    nextSteps.splice(index, 0, { type, points: [...points] });
    morph.value = { steps: nextSteps, activeIndex: index };
    pathError.value = '';
  }

  function removeStep() {
    if (morph.value.steps.length <= 1) return false;
    const index = morph.value.activeIndex;
    const nextSteps = [...morph.value.steps];
    nextSteps.splice(index, 1);
    morph.value = { steps: nextSteps, activeIndex: Math.max(0, index - 1) };
    pathError.value = '';
    return true;
  }

  function parsePathFromInput(input) {
    const parsed = parseClipPath(input);
    if (!parsed) {
      pathError.value = 'Use a polygon with at least three points, a circle, or an ellipse. Enter percentages from 0 to 100.';
      return false;
    }
    if (morph.value.steps.length > 1 && !compatibleShapes(parsed, clipPath.value)) {
      pathError.value = clipPath.value.type === 'polygon'
        ? `Use a polygon with ${clipPath.value.points.length} points. Add or remove points on the canvas to change every step together.`
        : `Use ${clipPath.value.type}() for every step in this morph.`;
      return false;
    }
    morph.value.steps[morph.value.activeIndex] = parsed;
    pathError.value = '';
    return true;
  }

  function updatePoint(index, newPoint) {
    if (!Number.isInteger(index) || index < 0 || index >= clipPath.value.points.length) return false;
    const points = [...clipPath.value.points];
    points[index] = newPoint;
    return parsePathFromInput(`${clipPath.value.type}(${points.join(', ')})`);
  }

  function addPoint() {
    if (clipPath.value.type !== 'polygon') return false;
    morph.value.steps = morph.value.steps.map(({ type, points }) => {
      const [lastX, lastY] = points.at(-1).split(' ').map(parseFloat);
      const [firstX, firstY] = points[0].split(' ').map(parseFloat);
      const midpoint = `${(lastX + firstX) / 2}% ${(lastY + firstY) / 2}%`;
      return { type, points: [...points, midpoint] };
    });
    pathError.value = '';
    return true;
  }

  function removePoint() {
    if (clipPath.value.type !== 'polygon' || clipPath.value.points.length <= 3) return false;
    morph.value.steps = morph.value.steps.map(({ type, points }) => ({ type, points: points.slice(0, -1) }));
    pathError.value = '';
    return true;
  }

  function setMounted() {
    isMounted.value = true;
  }

  return {
    steps,
    activeIndex,
    selectStep,
    addStep,
    removeStep,
    pathError,
    clipPath,
    activeClipPath,
    isMounted,
    clipPathStyle,
    pathInputValue,
    updatePoint,
    addPoint,
    removePoint,
    parsePathFromInput,
    setMounted,
    defaultClipPath,
  };
}
