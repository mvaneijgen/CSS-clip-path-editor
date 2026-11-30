import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { effectScope, nextTick } from 'vue';
import { setSSRHandler } from '@vueuse/core';
import { useClipPath } from '../src/composables/useClipPath.js';

const scopes = [];
const triangle = 'polygon(50% 0%, 100% 100%, 0% 100%)';

function createEditor(stored) {
  const storage = new Map(stored === undefined ? [] : [['clipPath', stored]]);
  setSSRHandler('getDefaultStorage', () => ({
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  }));
  const scope = effectScope();
  scopes.push(scope);
  const editor = scope.run(useClipPath);
  setSSRHandler('getDefaultStorage', () => undefined);
  return { editor, storage };
}

afterEach(() => {
  scopes.splice(0).forEach(scope => scope.stop());
});

test('normalizes polygon input and preserves shape when input is invalid', () => {
  const { editor } = createEditor();
  editor.setMounted();
  assert.equal(editor.parsePathFromInput(' clip-path: POLYGON( 50.0%\t0%, 100% 100%, .5% 100% ); '), true);
  const valid = editor.pathInputValue.value;
  assert.equal(valid, 'polygon(50% 0%, 100% 100%, 0.5% 100%)');

  for (const input of [
    '', null, 'polygon(0% 0%, 100% 100%)', 'polygon(0% 0%, 100% 100%,)',
    'polygon(0% 0%, 100% 100%, hello world)', 'polygon(0px 0px, 100% 100%, 0% 100%)',
    'polygon(-1% 0%, 100% 100%, 0% 100%)', 'polygon(101% 0%, 100% 100%, 0% 100%)',
    'polygon(1e309% 0%, 100% 100%, 0% 100%)',
    `${triangle} trailing`, `prefix ${triangle}`, 'inset(0% 0%)',
    'circle(50% at 50%)', 'ellipse(50% at 50% 50%)', 'circle(150% at 50% 50%)',
  ]) {
    assert.equal(editor.parsePathFromInput(input), false, String(input));
    assert.equal(editor.pathInputValue.value, valid);
  }
});

test('add/remove stays valid and point updates reject bad coordinates or indexes', () => {
  const { editor } = createEditor();
  editor.setMounted();
  assert.equal(editor.removePoint(), false);
  assert.equal(editor.addPoint(), true);
  assert.equal(editor.clipPath.value.points.at(-1), '25% 50%');
  assert.equal(editor.updatePoint(3, '10%\t20%'), true);
  assert.equal(editor.clipPath.value.points[3], '10% 20%');
  for (const index of [-1, 4, 1.5]) assert.equal(editor.updatePoint(index, '10% 20%'), false);
  assert.equal(editor.updatePoint(0, 'NaN% 0%'), false);
  assert.equal(editor.removePoint(), true);
  assert.equal(editor.removePoint(), false);
  assert.equal(editor.pathInputValue.value, triangle);
  assert.equal(editor.updatePoint(0, '0.0000001% 0%'), true);
  assert.equal(editor.updatePoint(1, '100% 99%'), true);
});

test('circle and ellipse keep radius/center arguments and reject vertex controls', () => {
  const { editor } = createEditor();
  editor.setMounted();
  for (const [shape, update] of [
    ['circle(50% at 50% 50%)', '25% at 20% 30%'],
    ['ellipse(30% 50% at 50% 50%)', '20% 40% at 60% 70%'],
  ]) {
    assert.equal(editor.parsePathFromInput(shape), true);
    assert.equal(editor.addPoint(), false);
    assert.equal(editor.removePoint(), false);
    assert.equal(editor.clipPath.value.points.length, 1);
    assert.equal(editor.updatePoint(0, update), true);
    assert.deepEqual(editor.clipPath.value.points, [update]);
    assert.equal(editor.updatePoint(0, '0% 0%'), false);
  }
});

test('stored shape appears only after mount and edits persist', async () => {
  const stored = { type: 'ellipse', points: ['30% 50% at 50% 50%'] };
  const { editor, storage } = createEditor(JSON.stringify(stored));
  assert.equal(editor.pathInputValue.value, triangle);
  editor.setMounted();
  assert.deepEqual(editor.activeClipPath.value, stored);
  editor.updatePoint(0, '10% 20% at 30% 40%');
  await nextTick();
  assert.deepEqual(JSON.parse(storage.get('clipPath')), { steps: [editor.clipPath.value], activeIndex: 0 });
});

test('corrupt or incompatible storage falls back to a usable triangle', () => {
  for (const stored of [
    '{bad json', 'null', '{}', '[]',
    JSON.stringify({ type: 'polygon', points: [] }),
    JSON.stringify({ type: 'polygon', points: [null, {}, 4] }),
    JSON.stringify({ type: 'circle', points: ['50% 50%'] }),
    JSON.stringify({ type: 'polygon', points: ['NaN% 0%', '100% 100%', '0% 100%'] }),
    JSON.stringify({ steps: [] }),
    JSON.stringify({ steps: [null] }),
    JSON.stringify({ steps: [
      { type: 'circle', points: ['30% at 20% 20%'] },
      { type: 'ellipse', points: ['30% 30% at 20% 20%'] },
    ] }),
  ]) {
    const { editor } = createEditor(stored);
    editor.setMounted();
    assert.equal(editor.pathInputValue.value, triangle);
    assert.equal(editor.addPoint(), true);
    assert.equal(editor.clipPath.value.points.length, 4);
  }
});

test('fresh editors do not share mutable defaults', () => {
  const first = createEditor().editor;
  first.setMounted();
  first.addPoint();
  const second = createEditor().editor;
  second.setMounted();
  assert.equal(second.pathInputValue.value, triangle);
  assert.equal(first.defaultClipPath.points.length, 3);
});

test('new steps copy the selected step, insert after it, and edit independently', () => {
  const { editor } = createEditor();
  editor.setMounted();
  editor.addStep();
  assert.equal(editor.activeIndex.value, 1);
  assert.equal(editor.pathInputValue.value, triangle);
  editor.updatePoint(0, '70% 20%');
  editor.selectStep(0);
  assert.equal(editor.pathInputValue.value, triangle);
  editor.addStep();
  editor.updatePoint(0, '20% 20%');
  assert.deepEqual(editor.steps.value.map(step => step.points[0]), ['50% 0%', '20% 20%', '70% 20%']);
  assert.equal(editor.selectStep(4), false);
  assert.equal(editor.activeIndex.value, 1);
  assert.equal(editor.removeStep(), true);
  assert.equal(editor.activeIndex.value, 0);
  assert.deepEqual(editor.steps.value.map(step => step.points[0]), ['50% 0%', '70% 20%']);
  editor.removeStep();
  assert.equal(editor.removeStep(), false);
  assert.equal(editor.activeClipPath.value.points[0], '70% 20%');
});

test('point controls keep every polygon in sync while preserving each outline', () => {
  const { editor } = createEditor();
  editor.setMounted();
  editor.addStep();
  editor.updatePoint(0, '80% 20%');
  editor.addPoint();
  assert.deepEqual(editor.steps.value.map(step => step.points[3]), ['25% 50%', '40% 60%']);
  const before = JSON.stringify(editor.steps.value);
  for (const incompatible of [triangle, 'circle(20% at 25% 30%)']) {
    assert.equal(editor.parsePathFromInput(incompatible), false);
    assert.match(editor.pathError.value, /polygon with 4 points/);
    assert.equal(JSON.stringify(editor.steps.value), before);
  }
  assert.equal(editor.removePoint(), true);
  assert.equal(editor.pathError.value, '');
  assert.equal(editor.removePoint(), false);
  assert.deepEqual(editor.steps.value.map(step => step.points.length), [3, 3]);
  assert.equal(editor.parsePathFromInput('polygon(7% 9%, 78% 30%, 0% 0%)'), true);
  assert.deepEqual(editor.steps.value.map(step => step.points[0]), ['50% 0%', '7% 9%']);
});

test('all morph steps and the current selection restore together after mount', async () => {
  const { editor, storage } = createEditor();
  editor.setMounted();
  editor.parsePathFromInput('ellipse(30% 50% at 50% 50%)');
  editor.addStep();
  editor.updatePoint(0, '10% 20% at 40% 30%');
  assert.equal(editor.parsePathFromInput('circle(90% at 10% 10%)'), false);
  assert.match(editor.pathError.value, /ellipse\(\)/);
  await nextTick();
  const loaded = createEditor(storage.get('clipPath')).editor;
  assert.equal(loaded.steps.value.length, 1);
  assert.equal(loaded.activeIndex.value, 0);
  assert.equal(loaded.pathInputValue.value, triangle);
  loaded.setMounted();
  assert.deepEqual(loaded.steps.value, editor.steps.value);
  assert.equal(loaded.activeIndex.value, 1);
  assert.equal(loaded.pathInputValue.value, 'ellipse(10% 20% at 40% 30%)');
});
