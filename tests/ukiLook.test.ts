import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { uki } from "../src/guide/ukiColors.ts";
import { PRIMARY_COUNT, SMILE_S, createAnimator, poke, smile, smileAmount, stepAnimator } from "../src/guide/ukiAnimator.ts";
import { HALL_HEIGHT_PX, OWL_H, WELCOME_HEIGHT, baseScale, hallTarget, planTarget } from "../src/guide/ukiLayout.ts";
import {
  BLUSH, DRAW_BOTTOM, DRAW_TOP, EAR_LEFT_PATH, EYE, HEAD, LANTERN_PIVOT, PRIMARIES, TAIL_FEATHERS, WRIST, happyEyePath,
} from "../src/guide/ukiShapes.ts";

const source = (path: string) => readFileSync(new URL(`../src/guide/${path}`, import.meta.url), "utf8");
const INPUT = { unit: 1, look: null, attention: 0 as const, speaking: false, reduced: false };

test("colors: warm brown body, cream belly, darker wings, orange beak, pink blush, amber eyes", () => {
  assert.equal(uki.body, "#9c7b5e");
  assert.equal(uki.cream, "#efe3cf");
  assert.equal(uki.wing, "#85664c");
  assert.equal(uki.face, "#f7ecd9");
  assert.equal(uki.beak, "#e9a15a");
  assert.equal(uki.blush, "#f3a6a0");
  assert.equal(uki.eye, "#f0b968");
  assert.ok(uki.wingEdge > uki.wing, "the wing edges are lighter than the wing");
  assert.ok(uki.tuftTip < uki.body, "ear tuft tips are darker");
});

test("chibi proportions: the head is about 55% of his height (without the lantern)", () => {
  const headH = HEAD.ry * 2;
  const total = LANTERN_PIVOT.y - (HEAD.cy - HEAD.ry); // top of the head to the toes
  assert.ok(headH / total > 0.52 && headH / total < 0.58, `head share ${headH / total}`);
});

test("the eyes are very big and round: wide compared with the head, and set well apart", () => {
  assert.ok(EYE.r / HEAD.rx >= 0.3);
  assert.ok(EYE.rx - EYE.lx > 2 * EYE.r, "the two eyes do not touch");
  assert.equal(BLUSH.length, 2);
});

test("ear tufts are short and soft: they rise less than a fifth of the head above it", () => {
  const nums = (EAR_LEFT_PATH.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const ys = nums.filter((_, i) => i % 2 === 1);
  const rise = HEAD.cy - HEAD.ry - Math.min(...ys);
  assert.ok(rise > 5 && rise < (HEAD.ry * 2) / 5, `tuft rises ${rise}`);
});

test("wings are four short rounded paddles, the tail has three short feathers, no long fingers", () => {
  assert.equal(PRIMARIES.length, 4);
  assert.equal(PRIMARY_COUNT, 4);
  assert.equal(TAIL_FEATHERS.length, 3);
  for (const f of PRIMARIES) assert.ok(f.len <= 80 && f.width >= 28, "short and broad");
  for (const f of TAIL_FEATHERS) assert.ok(f.len <= 55);
  assert.ok(Math.abs(WRIST.x) < 110);
});

test("no big halo behind Üki, and no brows that could look angry", () => {
  const art = source("UkiArt.tsx");
  assert.ok(!art.includes("r={330}"), "the big halo is back");
  assert.ok(!/brows/i.test(art));
  assert.ok(art.includes('data-rig="glow"'), "the rig part is kept");
  assert.ok(art.includes("halo"), "the small lantern glow stays");
  assert.ok(!art.includes("grain"), "no paper grain");
});

test("happy eyes ^ ^ last 0.6 s: quick in, quick out, never above 1", () => {
  assert.equal(SMILE_S, 0.6);
  assert.equal(smileAmount(0), 0);
  assert.equal(smileAmount(-1), 0);
  assert.equal(smileAmount(NaN), 0);
  assert.ok(smileAmount(SMILE_S - 0.001) < 0.1, "starts at 0");
  assert.equal(smileAmount(0.3), 1);
  assert.ok(smileAmount(0.01) < 0.1, "ends at 0");
  for (let t = -0.2; t < 1; t += 0.01) assert.ok(smileAmount(t) >= 0 && smileAmount(t) <= 1);
});

test("a click or an animal waking makes him smile for 0.6 s, then the eyes are open again", () => {
  for (const trigger of [poke, smile]) {
    const a = createAnimator({ x: 0, y: 0, k: 1, alpha: 1 }, () => 0.5);
    assert.equal(stepAnimator(a, 1 / 60, INPUT).smile, 0, "open eyes at rest");
    trigger(a);
    let peak = 0;
    let t = 0;
    while (t < 0.5) {
      peak = Math.max(peak, stepAnimator(a, 1 / 60, INPUT).smile);
      t += 1 / 60;
    }
    assert.equal(peak, 1);
    for (let i = 0; i < 20; i++) stepAnimator(a, 1 / 60, INPUT);
    assert.equal(stepAnimator(a, 1 / 60, INPUT).smile, 0, "back to open eyes after 0.6 s");
  }
});

test("the happy eye is an upward curve (^): its middle is higher than its ends", () => {
  const m = happyEyePath(100, 200, 42).match(/-?\d+(\.\d+)?/g)!.map(Number);
  const [, y0, , yMid, , y1] = m;
  assert.ok(yMid < y0! && yMid < y1!);
});

test("size: at most 22% of the screen height at the welcome, 120 px in the hall", () => {
  assert.equal(WELCOME_HEIGHT, 0.22);
  assert.equal(HALL_HEIGHT_PX, 120);
  for (const vp of [{ w: 1280, h: 800 }, { w: 1920, h: 1080 }, { w: 390, h: 800 }, { w: 800, h: 1200 }]) {
    const welcome = planTarget({ stage: "speak", doorOpen: 0, vp, subtitleTop: 0.82, side: 0 })!;
    assert.ok((OWL_H * baseScale(vp) * welcome.k) / vp.h <= 0.22 + 1e-9, `welcome too big on ${vp.w}x${vp.h}`);
    const door = planTarget({ stage: "fly", doorOpen: 0, vp, subtitleTop: 0.82, side: 0 })!;
    assert.ok((OWL_H * baseScale(vp) * door.k) / vp.h <= 0.22, "at the doors");
    const hall = hallTarget(vp, 0);
    assert.ok(Math.abs(OWL_H * baseScale(vp) * hall.k - 120) < 0.5, `hall height on ${vp.w}x${vp.h}`);
  }
  assert.equal(OWL_H, DRAW_BOTTOM - DRAW_TOP);
});
