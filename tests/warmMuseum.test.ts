import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { MirroredRepeatWrapping, RepeatWrapping } from "three";
import { loadAnimals } from "../src/content/loadAnimals.ts";
import { FAR, NEAR, nearGain, SOUND_BY_ANIMAL } from "../src/audio/caseAmbience.ts";
import { IDLE_SECONDS, IDLE_START, idleInput, idleStep, type IdleState } from "../src/guide/idleRules.ts";
import { lanternBoost } from "../src/guide/lanternGlow.ts";
import { WONDER_S, wonderAmount } from "../src/guide/ukiAnimator.ts";
import { TRAP_PHOTO } from "../src/room/story/storyScenes.ts";
import { TRAP_TIMES, TRAP_TOTAL, trapFlash, trapNight, trapOffered, trapStep } from "../src/room/trapTimeline.ts";
import { postcardData } from "../src/postcard/postcardModel.ts";
import { renderPostcard, type Deps } from "../src/postcard/postcardImage.ts";
import { CASE_SPROUTS, caseSprouts, fieldDone, growth, HALL_SPROUTS, hallSprouts, insidePedestal } from "../src/scene/bloomLayout.ts";
import { CURTAIN_OPEN_SECONDS, curtainOpen, OPEN_CENTER, PANEL_WIDTH, panelPose } from "../src/scene/curtainLogic.ts";
import { FLOAT_AMPLITUDE, FLOAT_PERIOD, ghostFloat, ghostOpacity, UNLIT_OPACITY } from "../src/scene/ghostLook.ts";
import { PAINTING, paintings, PAINTINGS_BY_ANIMAL, pendantZ, wallSpans, WINDOW, WINDOW_Z } from "../src/scene/hallDecor.ts";
import { fitInside, HALL, MAX_TEXTURE, WRAP } from "../src/scene/hallTextures.ts";
import { CASES, CORRIDOR, HALF_WIDTH } from "../src/scene/layout.ts";

const file = (url: string) => new URL(`../public${url}`, import.meta.url);
const PEDESTAL_HALF = 0.5;

// ---- textures ----

test("every hall texture exists, and the tiled ones wrap without visible seams", () => {
  for (const url of [HALL.wallpaper, HALL.floor, HALL.runner, ...Object.values(HALL.ghost)]) assert.ok(existsSync(file(url)), url);
  assert.deepEqual(Object.keys(HALL.ghost).sort(), CASES.map((c) => c.animal).sort(), "one ghost picture per case animal");
  // The wallpaper's edges do not match, so it is mirror-repeated; the parquet's do.
  assert.equal(WRAP[HALL.wallpaper], MirroredRepeatWrapping);
  assert.equal(WRAP[HALL.floor], RepeatWrapping);
});

test("no texture is larger than 1024 px: bigger pictures are drawn down, keeping their shape", () => {
  assert.equal(MAX_TEXTURE, 1024);
  assert.deepEqual(fitInside(1536, 1024), { width: 1024, height: 683 });
  assert.deepEqual(fitInside(512, 1684), { width: 311, height: 1024 });
  assert.deepEqual(fitInside(800, 600), { width: 800, height: 600 }, "never scaled up");
  assert.deepEqual(fitInside(0, NaN), { width: 1, height: 1 });
});

// ---- paintings, windows, pendants ----

test("each case has two of its own story pictures in frames, and every picture exists", () => {
  const expected: Record<string, string[]> = {
    "turan-tiger": ["11-tiger-home", "13-tiger-return"],
    "snow-leopard": ["01-prologue", "03-summer-b"],
    saiga: ["21-saiga-home", "23-saiga-back"],
    "caspian-seal": ["31-seal-home", "33-seal-hope"],
  };
  for (const [animal, ids] of Object.entries(expected)) {
    assert.deepEqual(PAINTINGS_BY_ANIMAL[animal]!.map((u) => u.split("/").pop()!.replace(".webp", "")), ids);
  }
  const all = paintings();
  assert.equal(all.length, 8);
  for (const p of all) {
    assert.ok(existsSync(file(p.url)), p.url);
    const c = CASES.find((x) => x.animal === p.animal)!;
    assert.equal(p.side, c.side, "on the case's own wall");
    assert.ok(Math.abs(p.z - c.z) < 2, "near its case");
    assert.ok(Math.abs(p.x) < HALF_WIDTH && Math.abs(p.x) > HALF_WIDTH - 0.1, "on the wall");
    assert.ok(p.y - PAINTING.height / 2 - PAINTING.frame > 1.03, "above the wainscot and its trim");
    assert.ok(p.y + PAINTING.height / 2 + PAINTING.frame < CORRIDOR.height, "below the ceiling");
  }
});

test("paintings and windows never overlap on a wall, and all stay inside the hall", () => {
  const spans = wallSpans();
  for (const s of spans) assert.ok(s.from > -CORRIDOR.length && s.to < 0, "inside the hall's length");
  for (let i = 0; i < spans.length; i++) {
    for (let j = i + 1; j < spans.length; j++) {
      const a = spans[i]!;
      const b = spans[j]!;
      if (a.side !== b.side) continue;
      assert.ok(a.to <= b.from || b.to <= a.from, `overlap on wall ${a.side}: ${a.from}..${a.to} and ${b.from}..${b.to}`);
    }
  }
  assert.equal(WINDOW_Z.length, 3, "tall windows on one side");
  assert.ok(WINDOW.bottom > 1.03 && WINDOW.bottom + WINDOW.height < CORRIDOR.height);
});

test("3-4 pendant lamps hang along the ceiling, inside the hall", () => {
  const zs = pendantZ();
  assert.ok(zs.length >= 3 && zs.length <= 4, `${zs.length} pendants`);
  for (const z of zs) assert.ok(z < 0 && z > -CORRIDOR.length);
  // Never right above a case (each case has its own spot).
  for (const z of zs) for (const c of CASES) assert.ok(Math.abs(z - c.z) > 1.5);
});

// ---- plaques ----

test("each pedestal's brass plaque: the Kazakh name, the English name and one short line", () => {
  const want: Record<string, [string, string, string]> = {
    "turan-tiger": ["Жолбарыс", "Turan tiger", "Gone since 1948"],
    "snow-leopard": ["Ілбіс", "Snow leopard", "Still in our mountains"],
    saiga: ["Ақбөкен", "Saiga", "Came back from the edge"],
    "caspian-seal": ["Итбалық", "Caspian seal", "Her sea needs us"],
  };
  for (const a of loadAnimals()) {
    const [kk, en, line] = want[a.id]!;
    assert.equal(a.plaque?.kk, kk);
    assert.equal(a.name.en, en);
    assert.equal(a.plaque?.line.en, line);
  }
  // The one number on a plaque is a sourced fact (facts.md).
  const tiger = loadAnimals().find((a) => a.id === "turan-tiger")!;
  assert.ok(tiger.facts.some((f) => f.year === 1948 && f.source.startsWith("https://")));
});

// ---- ghosts ----

test("ghosts: 15% while the case is dark, full once lit, smoothly in between", () => {
  assert.equal(UNLIT_OPACITY, 0.15);
  assert.equal(ghostOpacity(0), 0.15);
  assert.equal(ghostOpacity(1), 1);
  let last = 0;
  for (let i = 0; i <= 20; i++) {
    const o = ghostOpacity(i / 20);
    assert.ok(o >= last && o >= 0.15 && o <= 1);
    last = o;
  }
  assert.equal(ghostOpacity(NaN), 0.15);
});

test("ghosts float 2 cm up and down every 4 s, and stand still with reduced motion", () => {
  assert.equal(FLOAT_AMPLITUDE, 0.02);
  assert.equal(FLOAT_PERIOD, 4);
  let max = 0;
  for (let t = 0; t < 8; t += 0.01) max = Math.max(max, Math.abs(ghostFloat(t, false)));
  assert.ok(Math.abs(max - 0.02) < 1e-4);
  assert.ok(Math.abs(ghostFloat(1, false) - ghostFloat(5, false)) < 1e-12, "one period is 4 s");
  assert.equal(ghostFloat(1, true), 0);
});

// ---- the bloom ----

test("about 200 cards grow around each lit pedestal: never inside it, never in a wall", () => {
  assert.equal(CASE_SPROUTS, 200);
  for (const c of CASES) {
    const sprouts = caseSprouts(c, PEDESTAL_HALF);
    assert.equal(sprouts.length, 200);
    for (const s of sprouts) {
      const x = c.x + s.x;
      const z = c.z + s.z;
      assert.ok(Math.abs(x) < HALF_WIDTH, "inside the walls");
      assert.ok(!insidePedestal(x, z, PEDESTAL_HALF, [c]), "not inside the pedestal");
      assert.ok(s.scale >= 0.6 && s.scale <= 1.25 && s.delay >= 0);
    }
    assert.ok(sprouts.some((s) => s.kind === "flower") && sprouts.some((s) => s.kind === "grass"), "grass and wildflowers");
    assert.deepEqual(caseSprouts(c, PEDESTAL_HALF), sprouts, "the same every visit");
  }
});

test("after all four, the whole corridor floor is in bloom, entrance first", () => {
  const all = hallSprouts(PEDESTAL_HALF);
  assert.equal(all.length, HALL_SPROUTS);
  for (const s of all) {
    assert.ok(Math.abs(s.x) < HALF_WIDTH && s.z < 0 && s.z > -CORRIDOR.length);
    assert.ok(!insidePedestal(s.x, s.z, PEDESTAL_HALF));
  }
  // The whole length is covered: every 3 m of corridor has some.
  for (let z = -1; z > -CORRIDOR.length + 2; z -= 3) assert.ok(all.some((s) => s.z <= z && s.z > z - 3), `bloom near z=${z}`);
  // A wave from the entrance: the far end starts later on average.
  const near = all.filter((s) => s.z > -8);
  const far = all.filter((s) => s.z < -22);
  const avg = (l: typeof all) => l.reduce((n, s) => n + s.delay, 0) / l.length;
  assert.ok(avg(near) < avg(far));
});

test("a card grows smoothly from nothing to full and never shrinks", () => {
  assert.equal(growth(0, 0), 0);
  assert.equal(growth(-1, 0), 0);
  assert.equal(growth(10, 0), 1);
  assert.equal(growth(NaN, 0), 0);
  let last = 0;
  for (let t = 0; t <= 3; t += 0.05) {
    const g = growth(t, 0.5);
    assert.ok(g >= last && g >= 0 && g <= 1);
    last = g;
  }
  const field = caseSprouts(CASES[0]!, PEDESTAL_HALF);
  const done = fieldDone(field);
  assert.ok(field.every((s) => growth(done, s.delay) === 1), "all grown by fieldDone");
});

// ---- the curtain ----

test("the velvet curtain slides open in 2 s once all lanterns are lit, and stays open", () => {
  assert.equal(CURTAIN_OPEN_SECONDS, 2);
  assert.equal(curtainOpen(0), 0);
  assert.equal(curtainOpen(-5), 0);
  assert.equal(curtainOpen(NaN), 0);
  assert.equal(curtainOpen(2), 1);
  assert.equal(curtainOpen(60), 1);
  let last = 0;
  for (let t = 0; t <= 2.5; t += 0.05) {
    const o = curtainOpen(t);
    assert.ok(o >= last);
    last = o;
  }
  // Closed, the two panels meet in the middle; open, they are gathered against the walls.
  const closed = panelPose(0);
  assert.equal(closed.center - (PANEL_WIDTH * closed.scaleX) / 2, 0);
  const open = panelPose(1);
  assert.equal(open.center, OPEN_CENTER);
  assert.ok(open.center + (PANEL_WIDTH * open.scaleX) / 2 < HALF_WIDTH, "inside the hall");
  assert.ok(open.center - (PANEL_WIDTH * open.scaleX) / 2 > 1.8, "clear of the window (3.2 m wide plus its frame)");
});

// ---- sound and Üki ----

test("each lit case is heard near it: full beside it, silent far away", () => {
  assert.deepEqual(SOUND_BY_ANIMAL, { "turan-tiger": "reeds", "snow-leopard": "mountainWind", saiga: "birds", "caspian-seal": "waves" });
  assert.equal(nearGain(0), 1);
  assert.equal(nearGain(NEAR), 1);
  assert.equal(nearGain(FAR), 0);
  assert.equal(nearGain(100), 0);
  assert.equal(nearGain(NaN), 0);
  let last = 1;
  for (let d = 0; d <= 12; d += 0.25) {
    const g = nearGain(d);
    assert.ok(g <= last);
    last = g;
  }
});

test("Üki's lantern glows 15% brighter for every lit case", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(lanternBoost), [1, 1.15, 1.3, 1.45, 1.6]);
  assert.equal(lanternBoost(-2), 1);
  assert.equal(lanternBoost(NaN), 1);
});

test("idle: after 20 s of nothing Üki asks once at that stop, and never while he may not speak", () => {
  assert.equal(IDLE_SECONDS, 20);
  const run = (s: IdleState, seconds: number, stop: string | null, may = true) => {
    let state = s;
    let fired = 0;
    for (let t = 0; t < seconds; t += 0.5) {
      const r = idleStep(state, 0.5, stop, may);
      state = r.state;
      if (r.fire) fired++;
    }
    return { state, fired };
  };
  assert.equal(run(IDLE_START, 19.5, "1").fired, 0);
  const at1 = run(IDLE_START, 20, "1");
  assert.equal(at1.fired, 1);
  assert.equal(run(at1.state, 120, "1").fired, 0, "once per stop");
  assert.equal(run(at1.state, 20, "2").fired, 1, "again at the next stop");
  assert.equal(run(IDLE_START, 60, "1", false).fired, 0, "not during a story or while he talks");
  assert.equal(run(IDLE_START, 60, null).fired, 0, "not outside the hall");
  // Any input starts the quiet over.
  let s = run(IDLE_START, 15, "1").state;
  s = idleInput(s);
  assert.equal(run(s, 10, "1").fired, 0);
  // A tab that slept for a minute is not 20 s of doing nothing.
  assert.equal(idleStep(IDLE_START, 60, "1", true).fire, false);
});

test("Üki's curious head tilt eases in and out and ends", () => {
  assert.equal(wonderAmount(0), 0);
  assert.equal(wonderAmount(WONDER_S), 0);
  assert.equal(wonderAmount(WONDER_S / 2), 1);
  assert.equal(wonderAmount(NaN), 0);
});

// ---- the camera trap ----

test("camera trap: offered only in the autumn reaction after choosing B", () => {
  assert.equal(trapOffered("reacting", ["A", "B", "B"]), true);
  assert.equal(trapOffered("reacting", ["A", "B", "A"]), false, "no rangers, no trap");
  assert.equal(trapOffered("reacting", ["B", "B"]), false, "summer");
  assert.equal(trapOffered("reacting", ["B", "B", "B", "B"]), false, "winter");
  assert.equal(trapOffered("choosing", ["B", "B", "B"]), false);
  assert.ok(existsSync(file(TRAP_PHOTO)), TRAP_PHOTO);
});

test("camera trap: 3 s day to night, a soft flash, the photo drops; reduced motion shows it at once", () => {
  assert.equal(TRAP_TIMES.cycle, 3);
  assert.equal(trapStep(0), "cycle");
  assert.equal(trapStep(2.99), "cycle");
  assert.equal(trapStep(3.1), "flash");
  assert.equal(trapStep(TRAP_TIMES.cycle + TRAP_TIMES.flash + 0.1), "drop");
  assert.equal(trapStep(TRAP_TOTAL), "done");
  assert.equal(trapStep(0, true), "done");
  assert.equal(trapNight(0), 0);
  assert.equal(trapNight(3), 1);
  let max = 0;
  for (let t = 0; t < TRAP_TOTAL; t += 0.01) max = Math.max(max, trapFlash(t));
  assert.ok(max > 0.4 && max <= 0.55, `a soft flash, never full white: ${max}`);
  assert.equal(trapFlash(1), 0, "no flash during the day-night cycle");
});

// ---- the postcard ----

test("postcard: the line of hope under the letter, the note on the front, and the trap photo only if taken", () => {
  const base = {
    name: "Dana",
    ending: "bright" as const,
    litCaseIds: [],
    animals: loadAnimals(),
    date: new Date(2026, 10, 30),
  };
  const without = postcardData(base);
  assert.equal(without.letter.hope, "We hope that one day, children won't need a museum to see us.");
  assert.equal(without.frontNote, "A museum that hopes to never exist.");
  assert.equal(without.trapPhoto, null);
  assert.equal(postcardData({ ...base, trapPhoto: true }).trapPhoto, TRAP_PHOTO);
  for (const e of ["middle", "faded"] as const) assert.equal(postcardData({ ...base, ending: e }).letter.hope, without.letter.hope);
});

test("the saved postcard picture writes both new lines and draws the trap photo only when it was taken", async () => {
  (globalThis as { Path2D?: unknown }).Path2D = class {};
  const run = async (trapPhoto: boolean) => {
    const texts: string[] = [];
    const loaded: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get(target, prop: string) {
        if (prop === "measureText") return (t: string) => ({ width: t.length * 12 });
        if (prop === "createLinearGradient" || prop === "createRadialGradient") return () => ({ addColorStop() {} });
        if (prop === "getImageData") return (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) });
        if (prop === "fillText") return (t: string) => void texts.push(t);
        return prop in target ? target[prop] : () => undefined;
      },
      set(target, prop: string, v) {
        target[prop] = v;
        return true;
      },
    });
    const deps: Deps = {
      createCanvas: (width, height) => ({ width, height, getContext: () => ctx as unknown as CanvasRenderingContext2D }),
      loadImage: async (src) => {
        loaded.push(src);
        return {} as never;
      },
      loadFonts: async () => undefined,
    };
    const data = postcardData({ name: "Dana", ending: "middle", litCaseIds: [], animals: loadAnimals(), date: new Date(2026, 10, 30), trapPhoto });
    await renderPostcard(data, deps);
    return { texts, loaded };
  };
  const taken = await run(true);
  assert.ok(taken.loaded.includes(TRAP_PHOTO));
  assert.ok(taken.texts.join(" ").includes("We hope that one day, children won't need a museum to see us."), "the line of hope is written (wrapped)");
  assert.ok(taken.texts.includes("A museum that hopes to never exist."), "the note on the front");
  const not = await run(false);
  assert.ok(!not.loaded.includes(TRAP_PHOTO), "no photo when the trap was not set");
});

// ---- rules ----

test("CREDITS.md lists the new hall textures and the camera trap photo", () => {
  const credits = readFileSync(new URL("../CREDITS.md", import.meta.url), "utf8");
  for (const name of ["wallpaper.webp", "floor.webp", "runner.webp", "ghost-tiger.webp", "ghost-leopard.webp", "ghost-saiga.webp", "ghost-seal.webp", "04-autumn-b-trap.webp"]) {
    assert.ok(credits.includes(name), `${name} in CREDITS.md`);
  }
});
