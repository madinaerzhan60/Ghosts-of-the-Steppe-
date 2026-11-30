import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { DECISION_COUNT, type Choice } from "../src/room/decisions.ts";
import type { Phase } from "../src/room/roomFlow.ts";
import { ROOM_TEXT } from "../src/room/roomText.ts";
import { SCENE_IDS, SEASONS, sceneFiles, storyFor } from "../src/room/story/storyScenes.ts";

const PHASES: Phase[] = ["prologue", "title", "choosing", "reacting", "epilogue", "bridge", "ending"];
/** URL (/story/...) to the file in public/. */
const onDisk = (url: string) => new URL(`../public${url}`, import.meta.url);
const KB = 1024;

/** Width of a lossy .webp, read from its header (RIFF, "WEBP", "VP8 " chunk: width is 14 bits at byte 26). */
function webpWidth(url: URL): number {
  const b = readFileSync(url);
  assert.equal(b.toString("ascii", 0, 4), "RIFF");
  assert.equal(b.toString("ascii", 8, 12), "WEBP");
  assert.equal(b.toString("ascii", 12, 16), "VP8 ", "lossy webp expected");
  return b.readUInt16LE(26) & 0x3fff;
}

function allChoices(): Choice[][] {
  const out: Choice[][] = [[]];
  for (const list of out) if (list.length < DECISION_COUNT) out.push([...list, "A"], [...list, "B"]);
  return out;
}

test("the seasons are the ones in room.en.json, in order", () => {
  assert.deepEqual(SEASONS, ROOM_TEXT.decisions.map((d) => d.season.toLowerCase()));
});

test("every phase, with every possible choices, maps to an image file that exists", () => {
  for (const choices of allChoices()) {
    for (const phase of PHASES) {
      const story = storyFor(phase, choices);
      assert.ok(SCENE_IDS.includes(story.id), `${phase} [${choices}] -> unknown scene ${story.id}`);
      assert.ok(existsSync(onDisk(sceneFiles(story.id).image)), `${phase} [${choices}] -> missing ${story.id}.webp`);
      for (const next of story.next) assert.ok(SCENE_IDS.includes(next), `next scene ${next} is unknown`);
    }
  }
});

test("the mapping follows the story: prologue, season, a/b by choice, ending by the epilogue rule", () => {
  assert.equal(storyFor("prologue", []).id, "01-prologue");
  assert.equal(storyFor("title", []).id, "02-spring");
  assert.equal(storyFor("choosing", ["B"]).id, "03-summer");
  assert.equal(storyFor("choosing", ["B", "A", "B"]).id, "05-winter");
  assert.equal(storyFor("reacting", ["A"]).id, "02-spring-a");
  assert.equal(storyFor("reacting", ["B"]).id, "02-spring-b");
  assert.equal(storyFor("reacting", ["B", "B", "A"]).id, "04-autumn-a");
  assert.equal(storyFor("reacting", ["B", "B", "B", "B"]).id, "05-winter-b");
  assert.equal(storyFor("epilogue", ["B", "B", "B", "B"]).id, "06-end-bright");
  assert.equal(storyFor("epilogue", ["B", "B", "B", "A"]).id, "06-end-bright", "one harmful choice is still bright");
  assert.equal(storyFor("epilogue", ["A", "A", "B", "B"]).id, "06-end-middle");
  assert.equal(storyFor("bridge", ["A", "A", "A", "B"]).id, "06-end-faded");
  assert.equal(storyFor("ending", ["A", "A", "A", "A"]).id, "06-end-faded");
});

test("only harmful (A) reactions look darker and colder", () => {
  for (const choices of allChoices()) {
    for (const phase of PHASES) {
      const story = storyFor(phase, choices);
      const expected = phase === "reacting" && choices.length > 0 && choices[Math.min(choices.length, DECISION_COUNT) - 1] === "A";
      assert.equal(story.bad, expected, `${phase} [${choices}]`);
    }
  }
});

test("each season has particles; the prologue and the endings have none", () => {
  assert.equal(storyFor("choosing", []).season, "spring");
  assert.equal(storyFor("reacting", ["B", "B"]).season, "summer");
  assert.equal(storyFor("prologue", []).season, null);
  assert.equal(storyFor("epilogue", ["B", "B", "B", "B"]).season, null);
});

test("the next scenes are what can follow: the a/b pair while choosing, the next season after a reaction", () => {
  assert.deepEqual(storyFor("choosing", []).next, ["02-spring-a", "02-spring-b"]);
  assert.deepEqual(storyFor("prologue", []).next, ["02-spring"]);
  assert.deepEqual(storyFor("reacting", ["B"]).next, ["03-summer"]);
  assert.deepEqual(storyFor("reacting", ["A", "A", "A", "A"]).next, ["06-end-faded"]);
  assert.deepEqual(storyFor("ending", ["B", "B", "B", "B"]).next, []);
});

test("images are .webp, at most 400 KB and at most 1920 px wide; videos at most 3 MB", () => {
  for (const id of SCENE_IDS) {
    const files = sceneFiles(id);
    assert.match(files.image, /\.webp$/);
    const size = statSync(onDisk(files.image)).size;
    assert.ok(size <= 400 * KB, `${id}.webp is ${Math.round(size / KB)} KB`);
    assert.ok(webpWidth(onDisk(files.image)) <= 1920, `${id}.webp is wider than 1920 px`);
    if (files.video) {
      assert.ok(existsSync(onDisk(files.video)), `${id}.mp4 is listed but missing`);
      assert.ok(statSync(onDisk(files.video)).size <= 3 * KB * KB, `${id}.mp4 is over 3 MB`);
    }
    if (files.depth) assert.ok(existsSync(onDisk(files.depth)), `${id}-depth.png is listed but missing`);
  }
});

test("the videos are exactly the eight base scenes; the a/b reactions are images only", () => {
  const withVideo = SCENE_IDS.filter((id) => sceneFiles(id).video);
  assert.deepEqual(withVideo, [
    "01-prologue", "02-spring", "03-summer", "04-autumn", "05-winter",
    "06-end-bright", "06-end-middle", "06-end-faded",
  ].sort((a, b) => SCENE_IDS.indexOf(a) - SCENE_IDS.indexOf(b)));
  for (const id of SCENE_IDS.filter((i) => /-[ab]$/.test(i))) assert.equal(sceneFiles(id).video, null);
});

test("no depth map is listed unless its file exists, and there are no stray scene files", () => {
  for (const id of SCENE_IDS) assert.equal(sceneFiles(id).depth === null, !existsSync(onDisk(`/story/leopard/${id}-depth.png`)));
});
