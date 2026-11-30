import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DISSOLVE_AT, DISSOLVE_S, FADE_OUT_AT, GATHER_S, HOLD_S, SKIP_S,
  titleEndSeconds, titleFrame, titleFrameSkippable, titleTotalSeconds, type TitleFrame,
} from "../src/room/chapterTimeline.ts";
import { seasonTitle } from "../src/room/seasonTitle.ts";
import { seededRandom } from "../src/utils/random.ts";

const KEYS: (keyof TitleFrame)[] = ["gather", "dissolve", "fade"];
const within = (f: TitleFrame) => KEYS.every((k) => f[k] >= 0 && f[k] <= 1 && Number.isFinite(f[k]));
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

test("the timings are the agreed ones: fade in 0.8 s, hold 1.6 s, fade out 0.8 s", () => {
  assert.equal(GATHER_S, 0.8);
  assert.equal(HOLD_S, 1.6);
  assert.equal(DISSOLVE_S, 0.8);
  assert.ok(near(titleTotalSeconds(false), 3.2));
  assert.ok(near(titleTotalSeconds(true), 3.2));
});

test("every value stays within 0..1 for any time, including bad numbers", () => {
  const rand = seededRandom(7);
  const times = [-5, -0.0001, 0, 1e-9, 1, 3.7, 1e6, Infinity, -Infinity, NaN];
  for (let i = 0; i < 2000; i++) times.push((rand() - 0.2) * 10);
  for (const t of times) {
    for (const reduced of [false, true]) {
      assert.ok(within(titleFrame(t, reduced)), `t=${t} reduced=${reduced}`);
      for (const skipAt of [null, 0, 0.5, 2, 3.2, NaN]) assert.ok(within(titleFrameSkippable(t, skipAt, reduced)), `t=${t} skip=${skipAt}`);
    }
  }
});

test("the hold is exactly 1.6 s: fully in at 0.8 s, not fading out until 2.4 s", () => {
  assert.ok(near(DISSOLVE_AT - GATHER_S, 1.6));
  assert.equal(titleFrame(GATHER_S, false).gather, 1);
  assert.equal(titleFrame(GATHER_S, false).dissolve, 0);
  assert.equal(titleFrame(DISSOLVE_AT, false).dissolve, 0);
  assert.ok(titleFrame(DISSOLVE_AT + 0.01, false).dissolve > 0);
  for (let t = GATHER_S; t <= DISSOLVE_AT; t += 0.05) {
    const f = titleFrame(t, false);
    assert.equal(f.gather, 1);
    assert.equal(f.dissolve, 0);
  }
  assert.equal(titleFrame(DISSOLVE_AT + DISSOLVE_S, false).dissolve, 1);
});

test("gather rises and dissolve rises, never going back", () => {
  let g = 0;
  let d = 0;
  for (let t = 0; t <= 4; t += 0.01) {
    const f = titleFrame(t, false);
    assert.ok(f.gather >= g - 1e-12 && f.dissolve >= d - 1e-12, `t=${t}`);
    g = f.gather;
    d = f.dissolve;
  }
  assert.equal(g, 1);
  assert.equal(d, 1);
});

test("reduced motion: the title only fades (no gather, no dissolve), holds 1.6 s fully visible", () => {
  for (let t = 0; t <= 4; t += 0.05) {
    const f = titleFrame(t, true);
    assert.equal(f.gather, 1);
    assert.equal(f.dissolve, 0);
  }
  assert.equal(titleFrame(0, true).fade, 0);
  assert.equal(titleFrame(0.8, true).fade, 1);
  assert.equal(titleFrame(FADE_OUT_AT, true).fade, 1);
  for (let t = 0.8; t <= FADE_OUT_AT; t += 0.05) assert.equal(titleFrame(t, true).fade, 1);
  assert.equal(titleFrame(3.2, true).fade, 0);
});

test("skipping continues from what is on screen (no jump) and ends in 0.6 s", () => {
  for (const reduced of [false, true]) {
    for (const skipAt of [0.3, 1.0, 2.0, 2.9]) { // inside the fade-in, the hold and the fade-out
      const before = titleFrame(skipAt, reduced);
      const at = titleFrameSkippable(skipAt + 1e-6, skipAt, reduced);
      for (const k of KEYS) assert.ok(Math.abs(before[k] - at[k]) < 1e-3, `${k} jumps at skip ${skipAt}`);
      const end = titleFrameSkippable(skipAt + SKIP_S, skipAt, reduced);
      if (reduced) assert.equal(end.fade, 0);
      else assert.equal(end.dissolve, 1);
      assert.ok(titleEndSeconds(skipAt, reduced) <= skipAt + SKIP_S + 1e-9);
    }
  }
  assert.equal(titleEndSeconds(null, false), titleTotalSeconds(false));
  assert.equal(titleEndSeconds(3.6, false), titleTotalSeconds(false), "a late skip never extends the title");
});

test("each season has its chapter title from room.en.json; other indexes have none", () => {
  assert.deepEqual([0, 1, 2, 3].map(seasonTitle), ["SPRING", "SUMMER", "AUTUMN", "WINTER"]);
  for (const bad of [-1, 4, 1.5, NaN, Infinity]) assert.equal(seasonTitle(bad), null);
});
