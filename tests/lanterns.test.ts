import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  CASE_IDS, finaleUnlocked, isLit, lanternLevel, lightCase, litCount, resetLanterns, tickLanterns,
} from "../src/lantern/lanternStore.ts";
import { countLit, isFinaleUnlocked, LIGHT_SECONDS, progressText, stepLevel } from "../src/lantern/lanternState.ts";
import { caseAtTarget } from "../src/lantern/caseTarget.ts";
import { loadAnimals } from "../src/content/loadAnimals.ts";
import script from "../src/content/script.en.json" with { type: "json" };
import { seededRandom } from "../src/utils/random.ts";

beforeEach(() => resetLanterns());

test("there are four cases, and the counter text reads 'N of 4 remembered'", () => {
  assert.equal(CASE_IDS.length, 4);
  assert.equal(progressText(0, 4), "0 of 4 remembered");
  assert.equal(progressText(1, 4), "1 of 4 remembered");
  assert.equal(progressText(4, 4), "4 of 4 remembered");
});

test("the counter follows the lit lanterns, one by one", () => {
  assert.equal(litCount(), 0);
  CASE_IDS.forEach((id, i) => {
    assert.equal(lightCase(id), true);
    assert.equal(isLit(id), true);
    assert.equal(litCount(), i + 1);
  });
});

test("lighting a lantern twice, or a case that does not exist, changes nothing", () => {
  assert.equal(lightCase("case-2"), true);
  assert.equal(lightCase("case-2"), false);
  assert.equal(lightCase("case-99"), false);
  assert.equal(lightCase(""), false);
  assert.equal(litCount(), 1);
});

test("the counter counts only real cases and each case once", () => {
  assert.equal(countLit(["case-1", "case-1", "nope", "case-3"], CASE_IDS), 2);
  assert.equal(countLit([], CASE_IDS), 0);
});

test("the finale unlocks only when all 4 are lit, in every order", () => {
  assert.equal(isFinaleUnlocked(0, 4), false);
  assert.equal(isFinaleUnlocked(3, 4), false);
  assert.equal(isFinaleUnlocked(4, 4), true);
  assert.equal(isFinaleUnlocked(0, 0), false, "no cases, nothing to unlock");

  const rand = seededRandom(5);
  for (let round = 0; round < 50; round++) {
    resetLanterns();
    const order = [...CASE_IDS].sort(() => rand() - 0.5);
    order.forEach((id, i) => {
      assert.equal(finaleUnlocked(), false, `unlocked after only ${i} lit`);
      lightCase(id);
    });
    assert.equal(finaleUnlocked(), true);
  }
});

test("a lit lantern is never put out", () => {
  lightCase("case-1");
  for (let i = 0; i < 100; i++) tickLanterns(0.1);
  assert.equal(isLit("case-1"), true);
  assert.equal(lanternLevel("case-1"), 1);
  assert.equal(lanternLevel("case-2"), 0);
});

test("a case fills with light in 0.8 s, smoothly, and stays within 0..1", () => {
  assert.equal(LIGHT_SECONDS, 0.8);
  assert.equal(stepLevel(0, true, 0.4), 0.5);
  assert.equal(stepLevel(0, true, 0.8), 1);
  assert.equal(stepLevel(0.9, true, 5), 1);
  assert.equal(stepLevel(0.5, false, 0.1), 0, "a dark lantern has no light");
  const rand = seededRandom(12);
  let level = 0;
  for (let i = 0; i < 500; i++) {
    const next = stepLevel(level, true, [NaN, -1, 0, Infinity, rand() * 0.2][Math.floor(rand() * 5)]!);
    assert.ok(next >= level && next <= 1 && Number.isFinite(next));
    level = next;
  }
  assert.equal(stepLevel(NaN, true, 0.1), 0.125);
});

test("the store's light rises only after the lantern is lit", () => {
  tickLanterns(0.5);
  assert.equal(lanternLevel("case-1"), 0);
  lightCase("case-1");
  tickLanterns(0.4);
  assert.ok(Math.abs(lanternLevel("case-1") - 0.5) < 1e-9);
  tickLanterns(0.4);
  assert.equal(lanternLevel("case-1"), 1);
});

test("the case at a walk position: only exactly at its stop", () => {
  const stops = { "case-1": 6.4, "case-2": 7.9 };
  assert.equal(caseAtTarget(6.4, stops), "case-1");
  assert.equal(caseAtTarget(7.93, stops), "case-2");
  assert.equal(caseAtTarget(7.0, stops), null);
  assert.equal(caseAtTarget(NaN, stops), null);
});

test("Üki's line at each case: the four hooks from the brief, each with a source from animals.json", () => {
  const animals = loadAnimals();
  const hooks: Record<string, string> = {
    "turan-tiger": "He has been gone since 1948.",
    "snow-leopard": "She still lives in our mountains.",
    saiga: "She almost disappeared.",
    "caspian-seal": "Her sea is in danger.",
  };
  assert.equal(script.caseIntro, "This is the {name}. {hook} Shall we listen?");
  for (const animal of animals) {
    const entry = (script.cases as Record<string, { name: string; hook: string; source: string }>)[animal.id];
    assert.ok(entry, `${animal.id}: no case line`);
    assert.equal(entry.hook, hooks[animal.id]);
    const sources = animal.facts.flatMap((f) => [f.source, ...(f.moreSources ?? [])]);
    assert.ok(sources.includes(entry.source), `${animal.id}: the hook's source is not one of its facts' sources`);
  }
});
