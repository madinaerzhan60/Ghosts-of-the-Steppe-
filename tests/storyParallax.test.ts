import { test } from "node:test";
import assert from "node:assert/strict";
import { driftPoint, lerp, smoothing, tiltToPoint } from "../src/room/story/parallax.ts";
import { MAX_PARTICLES, createParticles, particleCount, stepParticles, KIND_BY_SEASON, type Kind } from "../src/room/story/particles.ts";
import { SEASONS } from "../src/room/story/storyScenes.ts";
import { seededRandom } from "../src/utils/random.ts";

test("smoothing is between 0 and 1 for any frame time and does not depend on the frame rate", () => {
  for (const dt of [-1, 0, NaN, Infinity, 0.001, 1 / 60, 0.5, 10]) {
    const k = smoothing(dt, 5);
    assert.ok(k >= 0 && k <= 1, `dt=${dt}`);
  }
  let a = 0;
  for (let i = 0; i < 60; i++) a = lerp(a, 1, smoothing(1 / 60, 5));
  let b = 0;
  for (let i = 0; i < 120; i++) b = lerp(b, 1, smoothing(1 / 120, 5));
  assert.ok(Math.abs(a - b) < 0.01);
});

test("drift and tilt stay inside the picture margin (0..1) and handle bad numbers", () => {
  for (let t = 0; t < 600; t += 0.37) {
    const p = driftPoint(t);
    assert.ok(p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1);
  }
  for (const [b, g] of [[null, null], [NaN, NaN], [999, -999], [45, 0], [-200, 200]] as const) {
    const p = tiltToPoint(b, g);
    assert.ok(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1, `${b},${g}`);
  }
  assert.deepEqual(tiltToPoint(45, 0), { x: 0.5, y: 0.5 });
});

test("never more than 80 particles (40 in light mode), and each season has its own kind", () => {
  assert.equal(MAX_PARTICLES, 80);
  assert.equal(particleCount(false), 80);
  assert.equal(particleCount(true), 40);
  assert.deepEqual(SEASONS.map((s) => KIND_BY_SEASON[s]), ["pollen", "fireflies", "leaves", "snow"]);
  const rand = seededRandom(3);
  assert.equal(createParticles("snow", 5000, 800, 600, rand).length, 80);
  assert.equal(createParticles("snow", -3, 800, 600, rand).length, 0);
  assert.equal(createParticles("snow", NaN, 800, 600, rand).length, 0);
});

test("particles stay near the screen and the count never changes while they move", () => {
  const kinds: Kind[] = ["pollen", "fireflies", "leaves", "snow"];
  for (const kind of kinds) {
    const rand = seededRandom(11);
    const ps = createParticles(kind, 80, 1200, 700, rand);
    for (let i = 0; i < 3000; i++) {
      stepParticles(ps, kind, i % 7 === 0 ? 0.5 : 1 / 60, i / 60, 1200, 700, rand);
      assert.equal(ps.length, 80);
    }
    for (const p of ps) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), kind);
      assert.ok(p.x > -40 && p.x < 1240 && p.y > -40 && p.y < 740, `${kind}: ${p.x},${p.y}`);
    }
  }
});
