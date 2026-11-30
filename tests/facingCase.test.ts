import { test } from "node:test";
import assert from "node:assert/strict";
import { CASES, stopPosition } from "../src/scene/layout.ts";
import { facingCase } from "../src/scene/facingCase.ts";
import opening from "../src/content/opening.json" with { type: "json" };
import { continueHintText, walkHintText } from "../src/ui/hintText.ts";
import { readFileSync } from "node:fs";

const byZ = [...CASES].sort((a, b) => b.z - a.z);

// One test per stop of the walk: the camera rests in front of its case, and that case is the one picked.
byZ.forEach((c, i) => {
  test(`stop ${i + 1} (${c.animal}): the Awaken button names the case in front of the camera`, () => {
    const p = stopPosition(c);
    const hit = facingCase(p.x, p.z, CASES);
    assert.ok(hit);
    assert.equal(hit.id, c.id);
    assert.ok(hit.distance < 5.5, "close enough for the button (NEAR = 5.5 m)");
  });
});

test("the bug: at stops 2-4 the case just passed is nearer, but it is never picked", () => {
  for (let i = 1; i < byZ.length; i++) {
    const p = stopPosition(byZ[i]);
    const prev = byZ[i - 1];
    const dPrev = Math.hypot(prev.x - p.x, prev.z - p.z);
    const dHere = Math.hypot(byZ[i].x - p.x, byZ[i].z - p.z);
    assert.ok(dPrev < dHere, "the passed case is the closest one by plain distance");
    assert.equal(facingCase(p.x, p.z, CASES)!.id, byZ[i].id);
  }
});

test("walking on: the next case ahead takes over only once the camera has passed the current one", () => {
  assert.equal(facingCase(0, -1, CASES)!.id, byZ[0].id, "entering: the first case");
  assert.equal(facingCase(0, -8.5, CASES)!.id, byZ[1].id, "just past the first case");
  assert.equal(facingCase(0, -24, CASES), null, "nothing ahead after the last case");
});

// ---- touch wording ----

test("touch devices are told to swipe or tap Next; a wheel is told to scroll", () => {
  assert.equal(walkHintText(false, "en"), "scroll to walk");
  assert.equal(walkHintText(true, "en"), "swipe or tap Next");
  assert.equal(continueHintText(true, "en"), "swipe or tap Next to continue");
  assert.equal(continueHintText(false, "en"), opening.continue.en);
  assert.ok(walkHintText(true, "ru").length > 0 && continueHintText(true, "ru").length > 0);
});

// ---- QA fixes in the content ----

test("QA: story captions and the pens fact say only what the sources say", () => {
  const stories = readFileSync(new URL("../src/content/stories.en.json", import.meta.url), "utf8");
  const animals = readFileSync(new URL("../src/content/animals.json", import.meta.url), "utf8");
  assert.ok(stories.includes('"This was my home."') && !stories.includes("thousands of years"));
  assert.ok(stories.includes('"This sea is our only home."') && !stories.includes("born white") && !stories.includes("Nowhere else"));
  assert.ok(stories.includes("Not long ago, we were listed as critically endangered.") && !stories.includes("early 2000s"));
  assert.ok(animals.includes("Where this was tried in India") && !animals.includes("Himalayas"));
  assert.ok(!animals.includes("?p="), "full article URLs, not short ?p= links");
});

test("QA: qa-screens/ is ignored by git", () => {
  const ignore = readFileSync(new URL("../.gitignore", import.meta.url), "utf8");
  assert.ok(ignore.split("\n").includes("qa-screens/"));
});
