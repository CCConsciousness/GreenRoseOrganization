import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preferences, KEY} from './preferences.mjs';
function memory() {
  const data = new Map();
  return {getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v), removeItem: k => data.delete(k)};
}
test('session changes do not persist without consent', () => {
  const s = memory(), p = preferences(s);
  assert.equal(p.set({motion:'reduced'}).preferences.motion,'reduced');
  assert.equal(s.getItem(KEY),null);
});
test('explicit consent persists and reset erases', () => {
  const s = memory(), p = preferences(s);
  p.set({motion:'reduced'}); p.optIn();
  assert.equal(preferences(s).snapshot().preferences.motion,'reduced');
  assert.equal(p.reset().consent,false);
  assert.equal(s.getItem(KEY),null);
});
test('invalid motion is normalized', () => {
  assert.equal(preferences(memory()).set({motion:'invalid'}).preferences.motion,'system');
});
test('failed save withdraws consent', () => {
  const s = memory(); s.setItem = () => {throw Error('blocked');};
  const state = preferences(s).optIn();
  assert.equal(state.consent,false); assert.equal(state.storageError,'save-failed');
});
test('failed reset reports failure', () => {
  const s = memory(), p = preferences(s); p.optIn();
  s.removeItem = () => {throw Error('blocked');};
  const state = p.reset();
  assert.equal(state.consent,false); assert.equal(state.storageError,'reset-failed');
  assert.notEqual(s.getItem(KEY),null);
});
