import { test } from "node:test";
import assert from "node:assert/strict";
import { MathUtils } from "three";
import { DECISION_COUNT, decide, type Choice } from "../src/room/decisions.ts";
import { MOOD_MAX_BLEND, hexToRgb, moodFromLeopard, skyColors, type Rgb } from "../src/room/skyMood.ts";
import { SKY_RATE } from "../src/room/skyLive.ts";
import { palette } from "../src/theme/palette.ts";

const BANDS = ["top", "mid", "horizon"] as const;

function allChoices(): Choice[][] {
  const out: Choice[][] = [[]];
  for (const list of out) if (list.length < DECISION_COUNT) out.push([...list, "A"], [...list, "B"]);
  return out;
}
const maxDiff = (a: Rgb, b: Rgb) => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

test("mood 0 is exactly the palette's sky", () => {
  const c = skyColors(0);
  assert.deepEqual(c.top, hexToRgb(palette.skyTop));
  assert.deepEqual(c.mid, hexToRgb(palette.skyMid));
  assert.deepEqual(c.horizon, hexToRgb(palette.skyHorizon));
  assert.equal(moodFromLeopard(0.5), 0);
  assert.equal(moodFromLeopard(decide([]).leopard), 0, "before any choice the sky is neutral");
});

test("for every possible set of choices the mood is in -1..1 and the colors in 0..1", () => {
  const lists = allChoices();
  assert.equal(lists.length, 31);
  for (const choices of lists) {
    const mood = moodFromLeopard(decide(choices).leopard);
    assert.ok(mood >= -1 && mood <= 1, choices.join());
    const c = skyColors(mood);
    for (const band of BANDS) for (const v of c[band]) assert.ok(v >= 0 && v <= 1 && Number.isFinite(v));
  }
});

test("bad input gives a neutral, valid sky", () => {
  for (const bad of [NaN, Infinity, -Infinity, 7, -7]) {
    assert.ok(Math.abs(moodFromLeopard(bad)) <= 1);
    for (const band of BANDS) for (const v of skyColors(bad)[band]) assert.ok(v >= 0 && v <= 1 && Number.isFinite(v));
  }
  assert.equal(moodFromLeopard(NaN), 0);
});

test("four protective choices warm the sky, four harmful ones cool it", () => {
  const warm = moodFromLeopard(decide(["B", "B", "B", "B"]).leopard);
  const cold = moodFromLeopard(decide(["A", "A", "A", "A"]).leopard);
  assert.equal(warm, 1);
  assert.equal(cold, -1);
  const neutral = skyColors(0);
  const w = skyColors(warm);
  const c = skyColors(cold);
  assert.ok(w.horizon[0] > neutral.horizon[0] + 0.3, "warm horizon gains red (gold)");
  assert.ok(w.horizon[0] > w.horizon[2], "warm horizon is gold, not blue");
  assert.ok(c.horizon[0] > neutral.horizon[0], "cold horizon leaves the teal for a deeper blue (red up a little, green down)");
  assert.ok(c.horizon[1] < neutral.horizon[1], "cold horizon loses green");
  assert.ok(c.top[2] < neutral.top[2], "cold top is darker");
});

test("the blend never goes past 85% of a path", () => {
  assert.equal(MOOD_MAX_BLEND, 0.85);
  const hazeRed = hexToRgb(palette.cityHaze)[0];
  assert.ok(skyColors(1).horizon[0] < hazeRed, "the warm horizon stops short of full gold");
  assert.ok(maxDiff(skyColors(-1).top, hexToRgb(palette.background)) > 0, "the cold top stops short of the shadow color");
});

test("cold skies are blue, never grey; no sky is near black", () => {
  for (let i = 0; i <= 1000; i++) {
    const mood = -i / 1000;
    const c = skyColors(mood);
    for (const band of BANDS) {
      const [r, g, b] = c[band];
      assert.ok(b >= r - 1e-12 && b >= g - 1e-12, `mood ${mood} ${band}: blue is not the strongest channel`);
    }
  }
  for (let i = 0; i <= 2000; i++) {
    const c = skyColors(-1 + i / 1000);
    for (const band of BANDS) assert.ok(c[band][0] + c[band][1] + c[band][2] > 0.08, "never black");
  }
});

test("warm skies keep a violet that is not grey: red and blue both exceed green on the mid band", () => {
  for (let i = 0; i <= 1000; i++) {
    const [r, g, b] = skyColors(i / 1000).mid;
    assert.ok(b > g && r >= g, `mood ${i / 1000}`);
  }
});

test("the sky changes continuously: no jumps along the whole range", () => {
  let prev = skyColors(-1);
  for (let i = 1; i <= 1000; i++) {
    const next = skyColors(-1 + (2 * i) / 1000);
    for (const band of BANDS) assert.ok(maxDiff(prev[band], next[band]) <= 0.01, `step ${i} ${band}`);
    prev = next;
  }
});

/** The mood eased at `fps` for `seconds`, with the frame clamp the room uses. */
function ease(from: number, to: number, seconds: number, fps: number): number[] {
  const steps = Math.round(seconds * fps);
  const dt = Math.min(1 / fps, 0.1);
  const out = [from];
  let value = from;
  for (let i = 0; i < steps; i++) {
    value = MathUtils.damp(value, to, SKY_RATE, dt);
    out.push(value);
  }
  return out;
}

test("easing covers about 95% of the distance in 3 s at 30, 60 and 120 FPS, with no overshoot", () => {
  for (const fps of [30, 60, 120]) {
    const path = ease(0, 1, 3, fps);
    const last = path[path.length - 1]!;
    assert.ok(last >= 0.94 && last <= 0.96, `${fps} FPS: ${last}`);
    assert.ok(path.every((v, i) => v <= 1 && (i === 0 || v >= path[i - 1]!)), "monotonic, never past the target");
  }
  const [a, b, c] = [30, 60, 120].map((fps) => ease(0, 1, 3, fps).at(-1)!);
  assert.ok(Math.abs(a - b) < 0.01 && Math.abs(b - c) < 0.01, "frame-rate independent within 1%");
});

test("one frame never moves a color channel more than 0.01 after a single choice, 0.025 after a restart", () => {
  const frame = 1 / 60;
  const step = (from: number, to: number) => {
    const next = MathUtils.damp(from, to, SKY_RATE, frame);
    const a = skyColors(from);
    const b = skyColors(next);
    return Math.max(...BANDS.map((band) => maxDiff(a[band], b[band])));
  };
  // The biggest single choice moves the leopard value by 0.14, so the mood by 0.28.
  for (const choices of allChoices()) {
    if (choices.length === 0) continue;
    const before = moodFromLeopard(decide(choices.slice(0, -1)).leopard);
    const after = moodFromLeopard(decide(choices).leopard);
    assert.ok(Math.abs(after - before) <= 0.28 + 1e-9);
    assert.ok(step(before, after) <= 0.01, choices.join());
  }
  // Restart: from either end back to neutral.
  assert.ok(step(1, 0) <= 0.025);
  assert.ok(step(-1, 0) <= 0.025);
});
