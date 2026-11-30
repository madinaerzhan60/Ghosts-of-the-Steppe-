import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { uki } from "../src/guide/ukiColors.ts";
import { PRIMARY_COUNT, SMILE_S, createAnimator, poke, smile, smileAmount, stepAnimator } from "../src/guide/ukiAnimator.ts";
import { HALL_HEIGHT, HALL_MIN_PX, OWL_H, PHONE_HEIGHT, WELCOME_HEIGHT, baseScale, hallHeightPx, hallTarget, planTarget } from "../src/guide/ukiLayout.ts";
import { MAX_FLAP_DEG, featherAngle, flapAngles, wingPose, type FlapMode } from "../src/guide/motion/flap.ts";
import {
  BLUSH, BODY, COVERTS_INNER, COVERTS_OUTER, DRAW_BOTTOM, DRAW_TOP, EAR_LEFT_PATH, EYE, HEAD, LANTERN_PIVOT, REST_TIP_ANGLES,
  TAIL_FEATHERS, WING_FAN_CENTER, WING_LENGTH, WING_ROOT, WING_TIP_RADII, happyEyePath, wingFanPath, wingPoint,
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

test("the tail has three short feathers", () => {
  assert.equal(TAIL_FEATHERS.length, 3);
  for (const f of TAIL_FEATHERS) assert.ok(f.len <= 55);
});

const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

test("each wing is ONE continuous shape: a single closed path, no separate hand", () => {
  for (const bend of [-10, 0, 10]) {
    const d = wingFanPath(bend);
    assert.equal((d.match(/M/g) ?? []).length, 1, "one subpath");
    assert.equal((d.match(/Z/g) ?? []).length, 1, "closed once");
    assert.ok(numbers(d).every(Number.isFinite));
  }
  const art = source("UkiArt.tsx");
  assert.equal(art.split("Fan`}").length - 1, 1, "one Fan path per wing component (used for both wings)");
  assert.ok(!/\$\{side\}Outer|Feather|PRIMARIES|WRIST/.test(art), "no hand / separate feather parts left");
});

test("the wing has 5-6 feather tips, longest at the outer end, and lighter covert feathers near the root", () => {
  assert.ok(WING_TIP_RADII.length >= 5 && WING_TIP_RADII.length <= 6);
  assert.equal(PRIMARY_COUNT, WING_TIP_RADII.length);
  assert.equal(Math.max(...WING_TIP_RADII), WING_TIP_RADII[0]);
  for (let i = 1; i < WING_TIP_RADII.length; i++) assert.ok(WING_TIP_RADII[i]! <= WING_TIP_RADII[i - 1]!, "tips get shorter toward the body");
  assert.ok(COVERTS_OUTER.startsWith("M0,0") && COVERTS_INNER.startsWith("M0,0"));
  assert.ok(uki.wingTip < uki.wing && uki.wingEdge > uki.wing, "darker tips, lighter coverts");
});

test("size: each open wing is about as long as the body is tall, and wide at its end", () => {
  const bodyH = BODY.ry * 2;
  assert.ok(Math.abs(WING_LENGTH - bodyH) / bodyH < 0.12, `wing ${WING_LENGTH} vs body ${bodyH}`);
  const open = { ...wingPose("cruise") };
  const tips = Array.from({ length: 6 }, (_, i) => featherAngle(i, 6, 0, open));
  const spanDeg = Math.abs(tips[0]! - tips[5]!);
  assert.ok(2 * WING_TIP_RADII[0] * Math.sin((spanDeg * Math.PI) / 360) > 100, "wide at the end when open");
});

test("the wing root is hidden behind the body, and the wings are drawn before (below) the body and head", () => {
  for (const root of [WING_ROOT.left, WING_ROOT.right]) {
    const inside = ((root.x - BODY.cx) / BODY.rx) ** 2 + ((root.y - BODY.cy) / BODY.ry) ** 2;
    assert.ok(inside < 0.5, "the root is well inside the body outline");
  }
  const art = source("UkiArt.tsx");
  const wing = art.indexOf('<Wing side="left"');
  assert.ok(wing > 0 && wing < art.indexOf('data-rig="body"') && art.indexOf('data-rig="body"') < art.indexOf('data-rig="head"'));
});

test("the fan bends smoothly: the root never moves, and the farther from the root the more it follows", () => {
  const [x0, y0] = wingPoint(0, 0, 12);
  assert.equal(x0 + 0, 0);
  assert.equal(y0 + 0, 0);
  let last = 0;
  for (const r of [20, 60, 100, 140, 172]) {
    const a = wingPoint(0, r, 0);
    const b = wingPoint(0, r, 12);
    const moved = Math.hypot(a[0] - b[0], a[1] - b[1]);
    assert.ok(moved >= last, "monotonic");
    last = moved;
  }
  const near = wingPoint(0, 50, 12);
  const base = wingPoint(0, 50, 0);
  assert.ok(Math.hypot(near[0] - base[0], near[1] - base[1]) < 3, "near the root there is almost no bend");
});

test("flap range: never more than 35 degrees from level, in every mode, at every moment", () => {
  assert.equal(MAX_FLAP_DEG, 35);
  const modes: FlapMode[] = ["hover", "launch", "cruise", "glide", "brake", "happy"];
  for (const m of modes) {
    const p = wingPose(m);
    assert.ok(Math.abs(p.mid) + p.amp + p.outerAmp <= MAX_FLAP_DEG, `${m} swings too far`);
    for (let ph = 0; ph < 1; ph += 0.01) {
      const a = flapAngles(ph, p);
      assert.ok(Math.abs(a.inner + a.outer) <= MAX_FLAP_DEG + 1e-9, `${m} at ${ph}`);
    }
  }
});

test("hover: half-open, a little lowered, slow and gentle; flying: wide open with bigger flaps", () => {
  const hover = wingPose("hover");
  assert.ok(hover.mid < 0, "lowered like a cape");
  assert.ok(hover.spread > 0.3 && hover.spread < 0.7, "half-open");
  for (const m of ["launch", "cruise"] as const) {
    const fly = wingPose(m);
    assert.ok(fly.spread >= 0.9, `${m} is wide open`);
    assert.ok(fly.amp > hover.amp * 2, `${m} flaps bigger than hovering`);
  }
  assert.ok(hover.hz <= 1.2);
});

test("the fan opens wider with more spread, and the outer tip stays the longest", () => {
  const tips = (spread: number) => Array.from({ length: 6 }, (_, i) => featherAngle(i, 6, 0, { ...wingPose("hover"), spread, outerAmp: 0 }));
  const width = (t: number[]) => Math.abs(t[0]! - t[5]!);
  assert.ok(width(tips(1)) > width(tips(0.5)) && width(tips(0.5)) > width(tips(0)));
  assert.equal(REST_TIP_ANGLES.length, 6);
  assert.ok(WING_FAN_CENTER < 0, "the fan hangs a little below level");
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

test("size: at most 22% of the screen height at the welcome; in the hall 22% (at least 160 px), 18% on phones", () => {
  assert.equal(WELCOME_HEIGHT, 0.22);
  assert.equal(HALL_HEIGHT, 0.22);
  assert.equal(HALL_MIN_PX, 160);
  assert.equal(PHONE_HEIGHT, 0.18);
  for (const vp of [{ w: 1280, h: 800 }, { w: 1920, h: 1080 }, { w: 390, h: 800 }, { w: 800, h: 1200 }]) {
    const welcome = planTarget({ stage: "speak", doorOpen: 0, vp, subtitleTop: 0.82, hall: null })!;
    assert.ok((OWL_H * baseScale(vp) * welcome.k) / vp.h <= 0.22 + 1e-9, `welcome too big on ${vp.w}x${vp.h}`);
    const door = planTarget({ stage: "fly", doorOpen: 0, vp, subtitleTop: 0.82, hall: null })!;
    assert.ok((OWL_H * baseScale(vp) * door.k) / vp.h <= 0.22, "at the doors");
    const hall = hallTarget(vp, null, null);
    const expected = vp.w <= 640 ? vp.h * 0.18 : Math.max(160, vp.h * 0.22);
    assert.equal(hallHeightPx(vp), expected);
    assert.ok(Math.abs(OWL_H * baseScale(vp) * hall.k - expected) < 0.5, `hall height on ${vp.w}x${vp.h}`);
  }
  assert.equal(OWL_H, DRAW_BOTTOM - DRAW_TOP);
});
