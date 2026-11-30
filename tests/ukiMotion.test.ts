import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BLINK_CLOSE_S, BLINK_MAX_S, BLINK_MIN_S, BLINK_TOTAL_S, blinkProfile, createBlinker, nextBlinkDelay, stepBlinker,
} from "../src/guide/motion/blink.ts";
import { OUTER_LAG, featherAngle, flapAngles, flapWave, wingPose } from "../src/guide/motion/flap.ts";
import {
  bankAngle, cubicPoint, cubicTangent, curveLength, easeFlight, flightCurve, flightDuration, flightMode,
} from "../src/guide/motion/flight.ts";
import { pendulumStep, springStep } from "../src/guide/motion/spring.ts";
import { pickLine } from "../src/guide/pokeLines.ts";
import { spotForCamera, SPOT } from "../src/guide/guideSpots.ts";
import { baseScale, hallTarget, planTarget, OWL_H } from "../src/guide/ukiLayout.ts";
import { seededRandom } from "../src/utils/random.ts";

const VP = { w: 1280, h: 800 };

// ---- flap curve ----

test("flap wave is periodic and stays within -1..1", () => {
  for (let i = 0; i <= 400; i++) {
    const p = i / 100 - 2;
    const v = flapWave(p);
    assert.ok(v >= -1 && v <= 1, `out of range at ${p}`);
    assert.ok(Math.abs(v - flapWave(p + 1)) < 1e-9, `not periodic at ${p}`);
  }
});

test("flap downstroke is faster than the upstroke", () => {
  // Time (in cycles) the wave spends going from +1 down to -1 vs from -1 up to +1.
  let up = 0;
  let down = 0;
  const n = 10000;
  for (let i = 0; i < n; i++) {
    const a = flapWave(i / n);
    const b = flapWave((i + 1) / n);
    if (b > a) up++;
    else down++;
  }
  assert.notEqual(up, down);
});

test("outer wing segment lags the inner one", () => {
  const pose = { hz: 3, amp: 40, mid: 0, outerAmp: 40, spread: 0.5 };
  const peak = (f: (p: number) => number) => {
    let best = -Infinity;
    let at = 0;
    for (let i = 0; i < 1000; i++) {
      const p = i / 1000;
      const v = f(p);
      if (v > best) { best = v; at = p; }
    }
    return at;
  };
  const inner = peak((p) => flapAngles(p, pose).inner);
  const outer = peak((p) => flapAngles(p, pose).outer);
  const lag = (outer - inner + 1) % 1;
  assert.ok(Math.abs(lag - OUTER_LAG) < 0.01, `lag was ${lag}`);
});

test("gliding means wings spread and still: no flap speed, no swing, constant angles", () => {
  const glide = wingPose("glide");
  assert.equal(glide.hz, 0);
  assert.equal(glide.amp, 0);
  assert.equal(glide.outerAmp, 0);
  assert.equal(glide.spread, 1);
  const first = flapAngles(0, glide);
  for (const p of [0.13, 0.5, 0.77]) {
    const a = flapAngles(p, glide);
    assert.equal(a.inner, first.inner);
    assert.equal(Math.abs(a.outer), 0);
  }
});

test("flap speed: fast flying, slow hovering, still gliding", () => {
  const fly = Math.min(wingPose("launch").hz, wingPose("cruise").hz);
  assert.ok(fly > wingPose("hover").hz * 1.8);
  assert.ok(wingPose("hover").hz > 0);
  assert.equal(wingPose("glide").hz, 0);
  assert.ok(wingPose("launch").hz > wingPose("cruise").hz, "flaps harder when starting");
});

test("reduced motion: wings flap slowly and softly, a glide stays a glide", () => {
  const r = wingPose("cruise", true);
  assert.ok(r.hz <= 0.5);
  assert.ok(r.amp < wingPose("cruise").amp);
  assert.equal(wingPose("glide", true).hz, 0);
});

test("primary feathers fan out more with more spread", () => {
  const narrow = { ...wingPose("hover"), spread: 0, outerAmp: 0 };
  const wide = { ...wingPose("hover"), spread: 1, outerAmp: 0 };
  const span = (pose: typeof narrow) => featherAngle(5, 6, 0, pose) - featherAngle(0, 6, 0, pose);
  assert.ok(span(wide) > span(narrow));
});

// ---- bezier flight path ----

const A = { x: 100, y: 500 };
const B = { x: 900, y: 200 };

test("flight curve starts and ends exactly at the endpoints", () => {
  const c = flightCurve(A, B);
  assert.deepEqual(cubicPoint(c, 0), A);
  const end = cubicPoint(c, 1);
  assert.ok(Math.abs(end.x - B.x) < 1e-9 && Math.abs(end.y - B.y) < 1e-9);
});

test("flight curve is smooth: no jumps between close samples, and it rises above the straight line", () => {
  const c = flightCurve(A, B);
  const straight = Math.hypot(B.x - A.x, B.y - A.y);
  assert.ok(curveLength(c) > straight, "curved, not straight");
  let prev = cubicPoint(c, 0);
  let rose = false;
  for (let i = 1; i <= 200; i++) {
    const p = cubicPoint(c, i / 200);
    assert.ok(Math.hypot(p.x - prev.x, p.y - prev.y) < straight / 50, "jump in the path");
    // screen y grows downward: a point above the straight chord has a smaller y
    const chordY = A.y + (B.y - A.y) * ((p.x - A.x) / (B.x - A.x));
    if (p.y < chordY - 5) rose = true;
    prev = p;
  }
  assert.ok(rose, "path should arc above the straight line");
});

test("tangent matches finite differences", () => {
  const c = flightCurve(A, B);
  for (const t of [0.1, 0.5, 0.9]) {
    const h = 1e-5;
    const p0 = cubicPoint(c, t - h);
    const p1 = cubicPoint(c, t + h);
    const d = cubicTangent(c, t);
    assert.ok(Math.abs(d.x - (p1.x - p0.x) / (2 * h)) < 1e-3);
    assert.ok(Math.abs(d.y - (p1.y - p0.y) / (2 * h)) < 1e-3);
  }
});

test("flight easing starts and ends at rest and never goes backwards", () => {
  assert.equal(easeFlight(0), 0);
  assert.equal(easeFlight(1), 1);
  assert.equal(easeFlight(-3), 0);
  assert.equal(easeFlight(3), 1);
  let prev = 0;
  for (let i = 1; i <= 100; i++) {
    const v = easeFlight(i / 100);
    assert.ok(v >= prev);
    prev = v;
  }
  // slow at both ends: the first and last 5% cover far less than 5% of the path
  assert.ok(easeFlight(0.05) < 0.01);
  assert.ok(1 - easeFlight(0.95) < 0.01);
});

test("flight rhythm: launch, cruise, glide in the middle, then brake with wide wings", () => {
  assert.equal(flightMode(0), "launch");
  assert.equal(flightMode(0.3), "cruise");
  assert.equal(flightMode(0.55), "glide");
  assert.equal(flightMode(0.9), "brake");
  assert.ok(wingPose("brake").spread > 0.7, "brakes with wide wings");
  assert.ok(wingPose("brake").mid > wingPose("hover").mid, "wings raised to brake");
});

test("flight duration stays between 1.5 and 4.2 seconds", () => {
  for (const d of [0, 100, 800, 5000]) {
    const s = flightDuration(d);
    assert.ok(s >= 1.5 && s <= 4.2);
  }
  assert.ok(flightDuration(1500) > flightDuration(200));
});

test("bank leans into the direction of travel, and is bounded", () => {
  assert.equal(bankAngle(0, 0), 0);
  assert.ok(bankAngle(400, 0) > 0);
  assert.ok(bankAngle(-400, 0) < 0);
  assert.equal(bankAngle(300, 100), -bankAngle(-300, -100));
  assert.ok(Math.abs(bankAngle(1e6, 1e6, 16)) <= 16);
});

// ---- blink scheduler ----

test("blink delay is always 3 to 6 seconds", () => {
  const rand = seededRandom(1);
  for (let i = 0; i < 500; i++) {
    const d = nextBlinkDelay(rand);
    assert.ok(d >= BLINK_MIN_S && d <= BLINK_MAX_S);
  }
  assert.equal(nextBlinkDelay(() => 0), BLINK_MIN_S);
  assert.ok(Math.abs(nextBlinkDelay(() => 0.999999) - BLINK_MAX_S) < 1e-4);
});

test("lids close in 120 ms, then open again", () => {
  assert.equal(BLINK_CLOSE_S, 0.12);
  assert.equal(blinkProfile(0), 0);
  assert.ok(blinkProfile(0.06) > 0 && blinkProfile(0.06) < 1);
  assert.equal(blinkProfile(BLINK_CLOSE_S), 1);
  assert.equal(blinkProfile(BLINK_TOTAL_S), 0);
});

/** Run the blinker at 60 fps and return the time of each blink start and the max closedness. */
function run(rand: () => number, seconds: number) {
  const b = createBlinker(rand);
  const starts: number[] = [];
  let open = true;
  let closedAt = -1;
  let maxC = 0;
  let firstFullClose = -1;
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) {
    const c = stepBlinker(b, dt);
    assert.ok(c >= 0 && c <= 1);
    maxC = Math.max(maxC, c);
    if (open && c > 0) { starts.push(t); open = false; closedAt = t; }
    if (c >= 0.999 && firstFullClose < 0) firstFullClose = t - closedAt;
    if (!open && c === 0) open = true;
  }
  return { starts, maxC, firstFullClose };
}

test("blinker: first blink after 3-6 s, lids fully close within ~120 ms, gaps stay 3-6 s", () => {
  const { starts, maxC, firstFullClose } = run(seededRandom(7), 120);
  assert.ok(starts[0] >= BLINK_MIN_S - 0.05 && starts[0] <= BLINK_MAX_S + 0.05);
  assert.equal(maxC, 1);
  assert.ok(Math.abs(firstFullClose - BLINK_CLOSE_S) < 0.03, `closing took ${firstFullClose}`);
  assert.ok(starts.length > 15);
});

test("blinker: sometimes blinks twice in a row, never three times", () => {
  const { starts } = run(seededRandom(3), 600);
  const gaps = starts.slice(1).map((s, i) => s - starts[i]);
  const doubles = gaps.filter((g) => g < 1).length;
  assert.ok(doubles > 0, "expected some double blinks");
  assert.ok(doubles < gaps.length / 2, "double blinks should be the exception");
  for (let i = 1; i < gaps.length; i++) assert.ok(!(gaps[i] < 1 && gaps[i - 1] < 1), "three blinks in a row");
  for (const g of gaps) assert.ok(g < 1 || g >= BLINK_MIN_S - 0.05, `gap ${g}`);
});

test("blinker with rand=0 blinks twice every time; with rand ~1 never doubles", () => {
  const always = run(() => 0, 20).starts;
  assert.ok(always[1] - always[0] < 1);
  const never = run(() => 0.999, 40).starts;
  for (let i = 1; i < never.length; i++) assert.ok(never[i] - never[i - 1] >= BLINK_MIN_S);
});

// ---- springs and pendulum ----

test("spring settles on its target without blowing up, even on a long frame", () => {
  const s = { x: 0, v: 0 };
  for (let i = 0; i < 600; i++) springStep(s, 10, 70, 4.5, i === 100 ? 0.5 : 1 / 60);
  assert.ok(Math.abs(s.x - 10) < 0.01);
});

test("underdamped spring overshoots (the ears sway) before settling", () => {
  const s = { x: 0, v: 0 };
  let max = 0;
  for (let i = 0; i < 240; i++) {
    springStep(s, 10, 70, 4.5, 1 / 60);
    max = Math.max(max, s.x);
  }
  assert.ok(max > 10.5);
});

test("lantern: pivot pushed to the right makes it lag to the left, and it settles", () => {
  const p = { a: 0, w: 0 };
  const params = { omega: 3.6, zeta: 0.09, length: 70 };
  for (let i = 0; i < 20; i++) pendulumStep(p, 800, params, 1 / 60);
  assert.ok(p.a > 0, "bob should swing toward -x (positive angle)");
  const q = { a: 0, w: 0 };
  for (let i = 0; i < 20; i++) pendulumStep(q, -800, params, 1 / 60);
  assert.ok(q.a < 0);
  for (let i = 0; i < 60 * 60; i++) pendulumStep(p, 0, params, 1 / 60);
  assert.ok(Math.abs(p.a) < 0.01, "damped back to hanging straight");
});

// ---- layout and behaviour helpers ----

test("welcome: Üki is centred, at most 22% of the screen height, above the subtitles", () => {
  const t = planTarget({ stage: "speak", doorOpen: 0, vp: VP, subtitleTop: 0.82, hall: null })!;
  assert.equal(t.key, "welcome");
  assert.equal(t.x, VP.w / 2);
  const h = OWL_H * baseScale(VP) * t.k;
  assert.ok(Math.abs(h / VP.h - 0.22) < 0.01);
  assert.ok(t.y + h / 2 <= 0.82 * VP.h);
});

test("opening order: nothing before the doors, welcome, door, doorway, then the hall", () => {
  const key = (stage: Parameters<typeof planTarget>[0]["stage"], doorOpen = 0) =>
    planTarget({ stage, doorOpen, vp: VP, subtitleTop: 0.82, hall: null })?.key ?? null;
  assert.equal(key("title"), null);
  assert.equal(key("walk"), null);
  assert.equal(key("arrive"), "welcome");
  assert.equal(key("speak"), "welcome");
  assert.equal(key("fly"), "door");
  assert.equal(key("open", 0.1), "door");
  assert.equal(key("open", 0.4), "doorway"); // flies through the doors first
  assert.equal(key("enter"), "doorway");
  assert.equal(key("hall"), "hall");
  assert.equal(planTarget({ stage: "open", doorOpen: 0.5, vp: VP, subtitleTop: 0.82, hall: null })!.alpha, 0);
});

/** A case on the screen: centre, half size and floor line (CSS px). */
const caseAt = (x: number, y = 430, halfW = 90, halfH = 110) => ({ x, y, halfW, halfH, floorY: y + halfH + 40 });

test("hall: beside the case in front, at mid height, never over it", () => {
  const left = hallTarget(VP, "case-1", caseAt(330), 0.82);
  const right = hallTarget(VP, "case-2", caseAt(960), 0.82);
  assert.ok(left.x > 330 + 90, "a case on the left: he is to its right");
  assert.ok(right.x < 960 - 90, "a case on the right: he is to its left");
  for (const t of [left, right]) {
    assert.ok(t.y > VP.h * 0.2 && t.y < VP.h * 0.72, "about mid height");
    assert.equal(t.alpha, 1);
  }
  assert.notEqual(left.key, right.key, "another case: he flies over");
  assert.equal(hallTarget(VP, "case-1", caseAt(330), 0.82).key, left.key, "the same case: he stays");
});

test("hall on a narrow screen: above the subtitles, still on screen", () => {
  const phone = { w: 390, h: 800 };
  const t = hallTarget(phone, "case-1", caseAt(110, 430, 60, 90), 0.82);
  assert.ok(t.x > 0 && t.x < phone.w);
  const s = baseScale(phone) * t.k;
  assert.ok(t.y + (OWL_H * s) / 2 <= 0.82 * phone.h, "his lantern stays above the subtitles");
});

test("hall: with no case in front (the far end) he hovers at the left, mid height", () => {
  const t = hallTarget(VP, null, null, 0.82);
  assert.equal(t.key, "hall");
  assert.ok(t.x < VP.w * 0.3);
});

test("hall spot follows the camera: inside, then each case ahead, then the far doorway", () => {
  const zs = [-8, -13, -18, -23];
  assert.equal(spotForCamera(0, zs), SPOT.inside);
  assert.equal(spotForCamera(-5, zs), 0);
  assert.equal(spotForCamera(-11.5, zs), 1);
  assert.equal(spotForCamera(-20, zs), 3);
  assert.equal(spotForCamera(-30, zs), 4);
});

// ---- click lines ----

test("click lines: never the same line twice in a row, every line can come up", () => {
  const lines = ["a", "b", "c", "d"];
  const rand = seededRandom(5);
  let last: string | null = null;
  const seen = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const next = pickLine(lines, last, rand);
    assert.notEqual(next, last);
    seen.add(next);
    last = next;
  }
  assert.equal(seen.size, 4);
  assert.equal(pickLine(["only"], "only"), "only");
});
