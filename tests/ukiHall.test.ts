import { test } from "node:test";
import assert from "node:assert/strict";
import { OWL_H, OWL_W, baseScale, besideCase, floorShadow, hallHeightPx, hallTarget, type CaseRect } from "../src/guide/ukiLayout.ts";

const DESKTOPS = [{ w: 1440, h: 900 }, { w: 1280, h: 720 }, { w: 1920, h: 1080 }, { w: 1024, h: 768 }];
const PHONES = [{ w: 390, h: 800 }, { w: 360, h: 640 }, { w: 430, h: 932 }];
const SUBTITLE_TOP = 0.82;

/** A case on the screen as the camera shows it in the hall: a plausible grid of places and sizes. */
function* cases(vp: { w: number; h: number }, phone: boolean): Generator<CaseRect> {
  for (const fx of [0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.88]) {
    for (const fy of [0.42, 0.5, 0.58]) {
      for (const size of phone ? [38, 55] : [50, 85, 120]) {
        const y = vp.h * fy;
        yield { x: vp.w * fx, y, halfW: size, halfH: size * 1.25, floorY: y + size * 1.25 + 30 };
      }
    }
  }
}

function box(vp: { w: number; h: number }, rect: CaseRect | null) {
  const p = besideCase(vp, rect, SUBTITLE_TOP);
  const s = baseScale(vp) * p.k;
  // The drawn content (ears to lantern, wing tip to wing tip) is centred a little below the drawing's middle.
  return { ...p, s, hw: (OWL_W * s) / 2, hh: (OWL_H * s) / 2 };
}

test("Üki's size in the hall: ~22% of the screen height (at least 160 px); 18% on phones", () => {
  for (const vp of DESKTOPS) {
    assert.equal(hallHeightPx(vp), Math.max(160, vp.h * 0.22));
    const b = box(vp, null);
    assert.ok(Math.abs(b.hh * 2 - hallHeightPx(vp)) < 0.5);
  }
  for (const vp of PHONES) {
    assert.equal(hallHeightPx(vp), vp.h * 0.18);
    assert.ok(Math.abs(box(vp, null).hh * 2 - vp.h * 0.18) < 0.5);
  }
});

test("desktop: beside the case, never covering it, on screen, clear of the top and bottom bands", () => {
  for (const vp of DESKTOPS) {
    for (const rect of cases(vp, false)) {
      const b = box(vp, rect);
      const owlX = b.x;
      const apart = Math.abs(owlX - rect.x) >= b.hw + rect.halfW - 0.5;
      const above = rect.y - rect.halfH >= b.y + b.hh || b.y - b.hh >= rect.y + rect.halfH; // not touching vertically
      assert.ok(apart || above, `covers the case at ${JSON.stringify(rect)} on ${vp.w}x${vp.h}`);
      assert.ok(owlX - b.hw >= 11 && owlX + b.hw <= vp.w - 11, "inside the screen");
    }
  }
});

test("desktop: at mid height, below the top bar and above the buttons and subtitles", () => {
  for (const vp of DESKTOPS) {
    for (const rect of cases(vp, false)) {
      const b = box(vp, rect);
      assert.ok(b.y - b.hh >= vp.h * 0.14 - 30, `too high on ${vp.w}x${vp.h}: ${b.y}`);
      assert.ok(b.y + b.hh <= vp.h * 0.72 + 30, `too low on ${vp.w}x${vp.h}: ${b.y}`);
    }
  }
  const mid = box(DESKTOPS[0]!, { x: 320, y: 430, halfW: 85, halfH: 110, floorY: 580 });
  assert.ok(Math.abs(mid.y - 900 * 0.46) < 80, "close to the middle of the screen");
});

test("on the side with more room: a case on the left puts him on its right, and the other way round", () => {
  const vp = DESKTOPS[0]!;
  const l = box(vp, { x: 330, y: 430, halfW: 85, halfH: 110, floorY: 580 });
  const r = box(vp, { x: 1110, y: 430, halfW: 85, halfH: 110, floorY: 580 });
  assert.ok(l.x > 330 && r.x < 1110);
});

test("phones: 18% tall, above the subtitles, on screen", () => {
  for (const vp of PHONES) {
    for (const rect of cases(vp, true)) {
      const b = box(vp, rect);
      assert.ok(b.y + b.hh <= SUBTITLE_TOP * vp.h + 24, `into the subtitles on ${vp.w}x${vp.h}`);
      assert.ok(b.x - b.hw >= 11 && b.x + b.hw <= vp.w - 11);
    }
  }
});

test("he follows the case: a new case is a new key (he flies over), the same case keeps the key", () => {
  const vp = DESKTOPS[0]!;
  const a = hallTarget(vp, "case-1", { x: 300, y: 430, halfW: 80, halfH: 100, floorY: 560 });
  const a2 = hallTarget(vp, "case-1", { x: 310, y: 432, halfW: 82, halfH: 102, floorY: 562 });
  const b = hallTarget(vp, "case-2", { x: 1100, y: 430, halfW: 80, halfH: 100, floorY: 560 });
  assert.equal(a.key, a2.key);
  assert.notEqual(a.key, b.key);
  assert.equal(hallTarget(vp, null, null).key, "hall");
});

test("the soft shadow on the floor sits under him, on the floor line, and never above his lantern", () => {
  const vp = DESKTOPS[0]!;
  const rect: CaseRect = { x: 330, y: 430, halfW: 85, halfH: 110, floorY: 620 };
  const p = besideCase(vp, rect, SUBTITLE_TOP);
  const unit = baseScale(vp);
  const sh = floorShadow(vp, { ...p, alpha: 1 }, unit, rect);
  assert.equal(sh.x, p.x);
  assert.ok(sh.w > 0 && sh.h > 0 && sh.h < sh.w, "a flat oval");
  assert.ok(sh.y >= 620 - 1 || sh.y > p.y, "on the floor");
  const lanternBottom = p.y + (544 - 280) * unit * p.k;
  assert.ok(sh.y - sh.h / 2 >= lanternBottom, "below the lantern");
  assert.equal(floorShadow(vp, { ...p, alpha: 0 }, unit, rect).opacity, 0, "fades with him");
  assert.ok(sh.y <= vp.h);
});
