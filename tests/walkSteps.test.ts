import { test } from "node:test";
import assert from "node:assert/strict";
import {
  adjacentStop, createStepGate, directionOf, nearestStopIndex, STEP_LOCK_MS,
  type Direction,
} from "../src/walk/steps.ts";
import { seededRandom } from "../src/utils/random.ts";

/** Shaped like the real walk: start, title, doors, inside, four cases, the window. */
const STOPS = [0, 1, 3, 5, 6.4, 7.9, 9.3, 10.4, 11];

test("one step moves to exactly the next stop, never past it", () => {
  for (let i = 0; i < STOPS.length - 1; i++) {
    assert.equal(adjacentStop(STOPS, STOPS[i]!, 1), STOPS[i + 1]);
  }
  for (let i = 1; i < STOPS.length; i++) {
    assert.equal(adjacentStop(STOPS, STOPS[i]!, -1), STOPS[i - 1]);
  }
});

test("from a point between stops, a step goes to the closest stop in that direction", () => {
  assert.equal(adjacentStop(STOPS, 6.9, 1), 7.9);
  assert.equal(adjacentStop(STOPS, 6.9, -1), 6.4);
  assert.equal(adjacentStop(STOPS, -3, 1), 0);
  assert.equal(adjacentStop(STOPS, 99, -1), 11);
});

test("the ends stay put, and so does a step that would leave the limits", () => {
  assert.equal(adjacentStop(STOPS, 0, -1), 0);
  assert.equal(adjacentStop(STOPS, 11, 1), 11);
  assert.equal(adjacentStop(STOPS, 3, 1, 0, 3), 3, "the closed doors stop the walk");
  assert.equal(adjacentStop(STOPS, 5, -1, 5, 11), 5, "the visitor cannot walk back out of the hall");
  assert.equal(adjacentStop([], 2, 1), 2);
  assert.equal(adjacentStop(STOPS, NaN, 1), NaN);
});

test("random walks: every step changes the stop by exactly one, never skips a case", () => {
  const rand = seededRandom(31);
  let at = 0;
  for (let n = 0; n < 5000; n++) {
    const dir: Direction = rand() < 0.6 ? 1 : -1;
    const before = nearestStopIndex(STOPS, at);
    at = adjacentStop(STOPS, at, dir);
    const after = nearestStopIndex(STOPS, at);
    assert.ok(STOPS.includes(at), `${at} is not a stop`);
    assert.ok(Math.abs(after - before) <= 1, `jumped from stop ${before} to ${after}`);
    if (after !== before) assert.equal(after - before, dir);
  }
});

test("walking forward from the start visits every stop, in order", () => {
  const visited = [0];
  let at = 0;
  for (let n = 0; n < 40; n++) {
    const next = adjacentStop(STOPS, at, 1);
    if (next === at) break;
    visited.push(next);
    at = next;
  }
  assert.deepEqual(visited, STOPS);
});

test("one wheel gesture is one step: the inertia tail is ignored", () => {
  const gate = createStepGate();
  let steps = 0;
  // A trackpad flick: events every 16 ms for 3 s, fading from 100 px.
  for (let t = 0, mag = 100; t <= 3000; t += 16, mag *= 0.97) {
    if (gate.accept(t, mag)) steps++;
  }
  assert.equal(steps, 1);
});

test("the lock lasts about 900 ms, then a new deliberate push counts", () => {
  assert.equal(STEP_LOCK_MS, 900);
  const gate = createStepGate();
  assert.equal(gate.accept(0, 100), true);
  assert.equal(gate.accept(300, 100), false);
  assert.equal(gate.accept(899, 100), false);
  // The visitor paused (no events for a while) and pushes again.
  const gate2 = createStepGate();
  assert.equal(gate2.accept(0, 100), true);
  assert.equal(gate2.accept(1000, 100), true);
});

test("a stronger push right after the lock counts even when the events keep coming", () => {
  const gate = createStepGate();
  assert.equal(gate.accept(0, 40), true);
  for (let t = 100; t < 900; t += 16) gate.accept(t, 20);
  assert.equal(gate.accept(920, 20), false, "same strength: still the tail");
  assert.equal(gate.accept(936, 120), true, "a new, stronger push");
});

test("a mouse wheel, notch by notch with pauses, steps once per pause", () => {
  const gate = createStepGate();
  const accepted = [0, 300, 600, 1200, 1500, 2400].filter((t) => gate.accept(t, 100));
  assert.deepEqual(accepted, [0, 1200, 2400]);
});

test("tiny or invalid movements give no direction", () => {
  assert.equal(directionOf(0), 0);
  assert.equal(directionOf(3), 0);
  assert.equal(directionOf(NaN), 0);
  assert.equal(directionOf(Infinity), 0);
  assert.equal(directionOf(120), 1);
  assert.equal(directionOf(-120), -1);
});
