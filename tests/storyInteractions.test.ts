import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getStory } from "../src/content/loadStories.ts";
import {
  BLOB_COUNT, HERD_MAX_PER_MOVE, HERD_SPACING, HERD_START, HERD_TARGET, LANTERN_HOLD_SECONDS, LANTERN_START,
  INTERACTION_SCENES, SEA_START, herdComplete, herdCounterText, herdKeyRow, herdLift, herdProgress, herdStep,
  interactionFor, lanternComplete, lanternStep, recordFact, seaBrightness, seaComplete, seaCount, seaRemove,
  type HerdState, type LanternState, type SeaState,
} from "../src/room/story/interactions/interactionLogic.ts";

const source = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
const FRAME = 1 / 60;

function hold(state: LanternState, seconds: number, holding: boolean): LanternState {
  let s = state;
  for (let t = 0; t < seconds - 1e-9; t += FRAME) s = lanternStep(s, FRAME, holding);
  return s;
}

test("a story scene renders exactly one Continue button, in the caption area", () => {
  // The button lives in AnimalStory, once. The scene itself and the interactions never draw one.
  const story = source("room/story/AnimalStory.tsx");
  assert.equal((story.match(/room-continue/g) ?? []).length, 1, "AnimalStory has one Continue");
  assert.equal((story.match(/STORY_UI\.continue/g) ?? []).length, 1);
  for (const file of [
    "room/story/StoryScene.tsx", "room/story/StoryFactsCard.tsx", "room/story/interactions/StoryInteraction.tsx",
    "room/story/interactions/LanternInteraction.tsx", "room/story/interactions/HerdInteraction.tsx",
    "room/story/interactions/SeaInteraction.tsx",
  ]) {
    assert.ok(!/room-continue|STORY_UI\.continue/.test(source(file)), `${file} must not render a Continue`);
  }
  // Siblings of one scene must not share a key: a repeated key once left two Continue buttons on screen.
  const keys = [...story.matchAll(/ key=\{([^}]+(?:\}[^}]*)?)\}/g)].map((m) => m[1]).filter((k) => k!.includes("scene.id"));
  assert.ok(keys.length >= 3, "the Continue button, the fact card and the interaction are keyed by scene");
  assert.equal(new Set(keys).size, keys.length, `duplicate keys: ${keys.join(", ")}`);
  // The caption area shows it only when the caption is up, and not on a scene that goes on by itself.
  assert.match(story, /const showContinue = showCaption && !inter\?\.captionFirst/);
});

test("only three scenes have an interaction: tiger 13, saiga 23, seal 32", () => {
  assert.deepEqual([...INTERACTION_SCENES].sort(), ["13-tiger-return", "23-saiga-back", "32-seal-danger"]);
  assert.deepEqual(interactionFor("13-tiger-return"), { kind: "lantern", captionFirst: false });
  assert.deepEqual(interactionFor("23-saiga-back"), { kind: "herd", captionFirst: false });
  assert.deepEqual(interactionFor("32-seal-danger"), { kind: "sea", captionFirst: true });
  assert.equal(interactionFor("11-tiger-home"), null);
  assert.equal(interactionFor("toString"), null);
  for (const [animal, id] of [["turan-tiger", "13-tiger-return"], ["saiga", "23-saiga-back"], ["caspian-seal", "32-seal-danger"]] as const) {
    assert.ok(getStory(animal)!.scenes.some((s) => s.id === id), `${id} is a scene of ${animal}`);
  }
});

test("tiger: holding the lantern for 3 seconds completes it, 2.9 seconds does not", () => {
  assert.equal(LANTERN_HOLD_SECONDS, 3);
  assert.equal(lanternComplete(hold(LANTERN_START, 3, true)), true);
  const almost = hold(LANTERN_START, 2.9, true);
  assert.equal(lanternComplete(almost), false);
  assert.ok(almost.light > 0.9 && almost.light < 1);
  assert.equal(lanternComplete(LANTERN_START), false);
});

test("tiger: the fog slowly returns after the release, and light stays within 0..1", () => {
  const lit = hold(LANTERN_START, 1.5, true);
  assert.ok(Math.abs(lit.light - 0.5) < 0.02);
  const after = hold(lit, 1, false);
  assert.ok(after.light < lit.light && after.light > lit.light - 0.2, "it drains slowly, not at once");
  assert.equal(hold(LANTERN_START, 10, false).light, 0);
  assert.equal(hold(LANTERN_START, 10, true).light, 1);
  // A hold that is let go halfway and taken up again needs more than 3 seconds in all.
  const again = hold(hold(hold(LANTERN_START, 1.5, true), 1, false), 1.5, true);
  assert.equal(lanternComplete(again), false);
  assert.equal(lanternComplete(hold(again, 0.5, true)), true);
});

test("tiger: bad time steps change nothing, and a long frame cannot skip the hold", () => {
  const s: LanternState = { light: 0.4 };
  for (const dt of [0, -1, NaN, Infinity]) assert.equal(lanternStep(s, dt, true), s);
  assert.ok(lanternStep(LANTERN_START, 5, true).light < 0.05, "one 5 s frame counts as at most 0.1 s");
});

test("saiga: dragging puts a saiga every 38 px along the path, and they stay", () => {
  let s: HerdState = herdStep(HERD_START, { x: 100, y: 200 });
  assert.equal(s.runners.length, 0, "the first point only starts the path");
  s = herdStep(s, { x: 100 + HERD_SPACING * 2 + 5, y: 200 });
  assert.equal(s.runners.length, 2);
  assert.deepEqual(s.runners.map((r) => Math.round(r.x)), [138, 176]);
  assert.ok(s.runners.every((r) => r.y === 200 && r.dir === 1));
  const back = herdStep(s, { x: 0, y: 200 });
  assert.ok(back.runners.slice(2).every((r) => r.dir === -1), "they run the way the pointer goes");
  assert.deepEqual(back.runners.slice(0, 2), s.runners, "earlier saigas stay where they are");
});

test("saiga: a flick adds at most 4 at a time, lifting the pointer starts a new path", () => {
  let s = herdStep(HERD_START, { x: 0, y: 0 });
  s = herdStep(s, { x: 5000, y: 0 });
  assert.equal(s.runners.length, HERD_MAX_PER_MOVE);
  const lifted = herdLift(s);
  const moved = herdStep(lifted, { x: 100, y: 500 });
  assert.equal(moved.runners.length, s.runners.length, "no saigas between the end of one path and the start of the next");
  assert.equal(herdStep(s, { x: NaN, y: 0 }), s);
});

test("saiga: 60 saigas fill the screen and complete it; nothing is added after that", () => {
  let s: HerdState = HERD_START;
  let x = 0;
  while (!herdComplete(s)) {
    s = herdStep(s, { x, y: 300 });
    x += HERD_SPACING;
    assert.ok(x < 100000, "must finish");
  }
  assert.equal(s.runners.length, HERD_TARGET);
  assert.equal(herdProgress(s), 1);
  assert.equal(herdStep(s, { x: x + 500, y: 300 }), s);
  assert.equal(herdProgress(HERD_START), 0);
});

test("saiga: the keyboard adds a row of saigas, and a few presses complete it", () => {
  let s: HerdState = HERD_START;
  let presses = 0;
  while (!herdComplete(s) && presses < 20) s = herdKeyRow(s, presses++, 1280, 720);
  assert.ok(herdComplete(s));
  assert.ok(presses >= 2 && presses <= 8, `took ${presses} presses`);
  assert.ok(s.runners.every((r) => r.x >= 0 && r.x <= 1280 && r.y >= 0 && r.y <= 720));
});

test("saiga: the counter counts up from 0.0 and ends on the number of the 2025 fact", () => {
  const record = recordFact();
  assert.ok(record, "animals.json has the saiga's 2025 fact");
  assert.equal(record.fact.year, 2025);
  assert.equal(record.millions, 4.1);
  assert.ok(new URL(record.fact.source).protocol === "https:");
  assert.equal(herdCounterText(0, 4.1), "0.0 million");
  assert.equal(herdCounterText(1, 4.1), "4.1 million");
  assert.equal(herdCounterText(5, 4.1), "4.1 million");
  let last = -1;
  for (let i = 0; i <= HERD_TARGET; i++) {
    const v = parseFloat(herdCounterText(i / HERD_TARGET, 4.1));
    assert.ok(v >= last && v <= 4.1);
    last = v;
  }
  assert.equal(herdCounterText(59 / 60, 4.1), "4.0 million", "never shows the full number before the herd is complete");
});

test("seal: five patches, each click removes one, five of five completes it", () => {
  assert.equal(BLOB_COUNT, 5);
  let s: SeaState = SEA_START;
  assert.equal(seaComplete(s), false);
  for (let i = 0; i < BLOB_COUNT; i++) {
    assert.equal(seaComplete(s), false);
    s = seaRemove(s, i);
    assert.equal(seaCount(s), i + 1);
  }
  assert.equal(seaComplete(s), true);
});

test("seal: removing a patch twice, or one that does not exist, changes nothing", () => {
  const one = seaRemove(SEA_START, 2);
  assert.equal(seaRemove(one, 2), one);
  for (const bad of [-1, 5, 1.5, NaN]) assert.equal(seaRemove(one, bad), one);
  assert.equal(seaCount(SEA_START), 0, "the start state is never changed");
});

test("seal: every patch removed makes the scene a fifth brighter", () => {
  let s: SeaState = SEA_START;
  const levels = [seaBrightness(s)];
  for (const i of [3, 0, 4, 1, 2]) {
    s = seaRemove(s, i);
    levels.push(seaBrightness(s));
  }
  assert.deepEqual(levels.map((v) => Math.round(v * 10) / 10), [0, 0.2, 0.4, 0.6, 0.8, 1]);
});

test("reduced motion: every interaction is one button that completes it, and each has a skip", () => {
  const frame = source("room/story/interactions/StoryInteraction.tsx");
  assert.match(frame, /REDUCED_MOTION \?/);
  assert.match(frame, /onClick=\{onComplete\}/);
  assert.match(frame, /onClick=\{onSkip\}/);
});
