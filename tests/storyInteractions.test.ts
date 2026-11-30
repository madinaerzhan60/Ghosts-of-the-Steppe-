import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getStory } from "../src/content/loadStories.ts";
import {
  BLOB_COUNT, COUNT_SECONDS, HEART_MIN_GAP_MS, HEART_POINT, HEART_START, HEARTBEATS, INTERACTION_SCENES, MEMORY_CLOSE_SECONDS,
  MEMORY_COLS, MEMORY_GOAL, MEMORY_ROWS, MEMORY_START, SEA_START, aliveMix, coverPoint, heartBeat, heartComplete, hoofLevel,
  interactionFor, memoryClosing, memoryComplete, memoryKeyPath, memoryLight, memoryProgress, memoryRadius, memorySweep,
  recordCounterText, recordFact, seaBrightness, seaComplete, seaCount, seaRemove,
  type HeartState, type MemoryState, type SeaState,
} from "../src/room/story/interactions/interactionLogic.ts";
import { INTERACTION_TEXT } from "../src/content/loadStories.ts";

const source = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
const VP = { w: 1280, h: 800 };
const PHONE = { w: 390, h: 844 };

/** Beats `n` times, `gap` ms apart. */
function beats(n: number, gap = 400, from: HeartState = HEART_START): HeartState {
  let s = from;
  for (let i = 0; i < n; i++) s = heartBeat(s, 1000 + i * gap);
  return s;
}

test("a story scene renders exactly one Continue button, in the caption area", () => {
  // The button lives in AnimalStory, once. The scene itself and the interactions never draw one.
  const story = source("room/story/AnimalStory.tsx");
  assert.equal((story.match(/room-continue/g) ?? []).length, 1, "AnimalStory has one Continue");
  assert.equal((story.match(/STORY_UI\.continue/g) ?? []).length, 1);
  for (const file of [
    "room/story/StoryScene.tsx", "room/story/StoryFactsCard.tsx", "room/story/interactions/StoryInteraction.tsx",
    "room/story/interactions/MemoryInteraction.tsx", "room/story/interactions/HeartbeatInteraction.tsx",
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

test("only three scenes have an interaction: tiger 12, saiga 22, seal 32", () => {
  assert.deepEqual([...INTERACTION_SCENES].sort(), ["12-tiger-gone", "22-saiga-almost-gone", "32-seal-danger"]);
  assert.deepEqual(interactionFor("12-tiger-gone"), { kind: "memory", captionFirst: false });
  assert.deepEqual(interactionFor("22-saiga-almost-gone"), { kind: "heartbeat", captionFirst: true });
  assert.deepEqual(interactionFor("32-seal-danger"), { kind: "sea", captionFirst: true });
  for (const none of ["11-tiger-home", "13-tiger-return", "23-saiga-back", "toString"]) assert.equal(interactionFor(none), null);
  for (const [animal, id] of [["turan-tiger", "12-tiger-gone"], ["saiga", "22-saiga-almost-gone"], ["caspian-seal", "32-seal-danger"]] as const) {
    assert.ok(getStory(animal)!.scenes.some((s) => s.id === id), `${id} is a scene of ${animal}`);
  }
  // The saiga's heartbeat comes after her caption and leads on to scene 23 (the next scene of her story).
  const saiga = getStory("saiga")!.scenes.map((s) => s.id);
  assert.equal(saiga[saiga.indexOf("22-saiga-almost-gone") + 1], "23-saiga-back");
});

test("texts: the hints and the tiger's line after his last memory are the ones asked for", () => {
  assert.equal(INTERACTION_TEXT.memory.hint, "Move the lantern. See what was here.");
  assert.equal(INTERACTION_TEXT.memory.outro, "I did not vanish in one night. One day, simply, no one saw me again.");
  assert.ok(!/\d/.test(INTERACTION_TEXT.memory.outro), "no number in the tiger's line");
  for (const kind of ["memory", "heartbeat", "sea"] as const) {
    assert.ok(INTERACTION_TEXT[kind].reduced.trim(), `${kind} has a one-button version`);
    assert.ok(INTERACTION_TEXT[kind].hint.trim(), `${kind} has a hint`);
  }
});

// ---- tiger: the last memory ----

test("tiger: the lantern is a circle about 22% of the screen across", () => {
  assert.equal(memoryRadius(VP) * 2, 0.22 * 1280);
  assert.equal(memoryRadius(PHONE) * 2, 0.22 * 844);
});

test("tiger: holding the lantern still lights only the cells under it, never 60%", () => {
  let s: MemoryState = MEMORY_START;
  assert.equal(s.seen.length, MEMORY_COLS * MEMORY_ROWS);
  for (let i = 0; i < 100; i++) s = memoryLight(s, { x: 640, y: 400 }, VP);
  assert.ok(memoryProgress(s) > 0 && memoryProgress(s) < 0.15, `one spot lights a little: ${memoryProgress(s)}`);
  assert.equal(memoryComplete(s), false);
  assert.equal(memoryLight(s, { x: 640, y: 400 }, VP), s, "nothing new: the same state");
});

test("tiger: sweeping over about 60% of the picture completes the memory, and not before", () => {
  let s: MemoryState = MEMORY_START;
  let last = 0;
  const path = memoryKeyPath(VP);
  let completedAt = -1;
  for (let i = 1; i < path.length; i++) {
    s = memorySweep(s, path[i - 1]!, path[i]!, VP);
    const p = memoryProgress(s);
    assert.ok(p >= last, "seen cells are never lost");
    last = p;
    if (completedAt < 0 && memoryComplete(s)) completedAt = i;
  }
  assert.ok(completedAt > 0, "the keyboard path completes it");
  assert.ok(completedAt >= 4, "it takes real work: not two moves");
  assert.equal(MEMORY_GOAL, 0.6);
  // Just under the goal is not enough.
  const total = MEMORY_COLS * MEMORY_ROWS;
  const almost = { seen: Array.from({ length: total }, (_, i) => i < Math.ceil(total * 0.6) - 1) };
  assert.equal(memoryComplete(almost), false);
  assert.equal(memoryComplete({ seen: Array.from({ length: total }, (_, i) => i < Math.ceil(total * 0.6)) }), true);
});

test("tiger: the keyboard path also completes it on a phone", () => {
  let s: MemoryState = MEMORY_START;
  const path = memoryKeyPath(PHONE);
  for (let i = 1; i < path.length; i++) s = memorySweep(s, path[i - 1]!, path[i]!, PHONE);
  assert.equal(memoryComplete(s), true);
});

test("tiger: a fast flick leaves no gaps, and bad points change nothing", () => {
  const swept = memorySweep(MEMORY_START, { x: 0, y: 400 }, { x: 1280, y: 400 }, VP);
  const row = Math.floor(MEMORY_ROWS / 2);
  for (let col = 0; col < MEMORY_COLS; col++) assert.ok(swept.seen[row * MEMORY_COLS + col], `cell ${col} of the middle row`);
  for (const bad of [{ x: NaN, y: 1 }, { x: 1, y: Infinity }]) assert.equal(memoryLight(MEMORY_START, bad, VP), MEMORY_START);
  assert.equal(memoryLight(MEMORY_START, { x: 1, y: 1 }, { w: 0, h: 0 }), MEMORY_START);
});

test("tiger: afterwards the circle slowly closes and the past fades to nothing", () => {
  const start = memoryClosing(0, 140);
  assert.deepEqual(start, { radius: 140, past: 1 });
  let last = start;
  for (let t = 0.1; t <= MEMORY_CLOSE_SECONDS + 0.5; t += 0.1) {
    const c = memoryClosing(t, 140);
    assert.ok(c.radius <= last.radius && c.past <= last.past, "it only closes");
    last = c;
  }
  assert.deepEqual(memoryClosing(MEMORY_CLOSE_SECONDS, 140), { radius: 0, past: 0 });
  assert.ok(MEMORY_CLOSE_SECONDS >= 2, "slowly: no sudden change");
});

// ---- saiga: the heartbeat of the steppe ----

test("saiga: eight heartbeats complete it, seven do not", () => {
  assert.equal(HEARTBEATS, 8);
  assert.equal(heartComplete(beats(7)), false);
  assert.equal(heartComplete(beats(8)), true);
  const full = beats(8);
  assert.equal(heartBeat(full, 1e9), full, "nothing after the eighth");
});

test("saiga: every beat is one equal step from grey (22) to alive (23), and the hooves grow", () => {
  const mixes = Array.from({ length: 9 }, (_, n) => aliveMix(beats(n)));
  assert.deepEqual(mixes, [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1]);
  const hooves = Array.from({ length: 9 }, (_, n) => hoofLevel(beats(n)));
  assert.equal(hooves[0], 0);
  assert.equal(hooves[1], 0, "the first beat: still alone");
  assert.equal(hooves[8], 1);
  for (let i = 1; i < hooves.length; i++) assert.ok(hooves[i]! >= hooves[i - 1]!);
});

test("saiga: a double tap or a held key counts once; bad times change nothing", () => {
  const one = heartBeat(HEART_START, 1000);
  assert.equal(heartBeat(one, 1000 + HEART_MIN_GAP_MS - 1), one);
  assert.equal(heartBeat(one, 1000 + HEART_MIN_GAP_MS).beats, 2);
  assert.equal(heartBeat(HEART_START, NaN), HEART_START);
  assert.equal(beats(20, 50).beats < 8, true, "drumming fast does not finish it at once");
});

test("saiga: her heart sits on her chest on any screen (cover framing)", () => {
  // The middle of the picture is the middle of the screen, whatever the screen.
  for (const vp of [VP, PHONE, { w: 2560, h: 1080 }]) {
    const c = coverPoint(0.5, 0.5, 16 / 9, vp);
    assert.ok(Math.abs(c.x - vp.w / 2) < 1e-9 && Math.abs(c.y - vp.h / 2) < 1e-9);
  }
  // A 16:9 picture on a 16:9 screen maps straight through.
  assert.deepEqual(coverPoint(0.41, 0.39, 16 / 9, { w: 1600, h: 900 }), { x: 656, y: 351 });
  // On a phone (portrait) the sides are cropped: the heart stays on screen.
  for (const [p, aspect] of [[HEART_POINT.poster, 16 / 9], [HEART_POINT.still, 3 / 2]] as const) {
    const c = coverPoint(p.u, p.v, aspect, PHONE);
    assert.ok(c.x > 0 && c.x < PHONE.w && c.y > 0 && c.y < PHONE.h, `heart on the phone screen: ${c.x}, ${c.y}`);
  }
});

test("saiga: after the beats the counter counts up to the 2025 fact's number, with its source", () => {
  const record = recordFact();
  assert.ok(record, "animals.json has the saiga's 2025 fact");
  assert.equal(record.fact.year, 2025);
  assert.equal(record.millions, 4.1);
  assert.ok(new URL(record.fact.source).protocol === "https:");
  assert.equal(recordCounterText(0, 4.1), "0.0 million");
  assert.equal(recordCounterText(1, 4.1), "4.1 million");
  assert.equal(recordCounterText(5, 4.1), "4.1 million");
  let last = -1;
  for (let i = 0; i <= 60; i++) {
    const v = parseFloat(recordCounterText(i / 60, 4.1));
    assert.ok(v >= last && v <= 4.1);
    last = v;
  }
  assert.equal(recordCounterText(59 / 60, 4.1), "4.0 million", "never shows the full number before the count is over");
  assert.ok(COUNT_SECONDS > 1);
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
  // Keyboard: the lantern moves with the arrow keys and a button; the heart is a real button.
  assert.match(source("room/story/interactions/MemoryInteraction.tsx"), /ArrowLeft/);
  assert.match(source("room/story/interactions/MemoryInteraction.tsx"), /<button/);
  assert.match(source("room/story/interactions/HeartbeatInteraction.tsx"), /<button[\s\S]*onClick=\{beat\}/);
});
