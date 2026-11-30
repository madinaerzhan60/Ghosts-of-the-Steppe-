import { test } from "node:test";
import assert from "node:assert/strict";
import { loadAnimals } from "../src/content/loadAnimals.ts";
import { fundActions } from "../src/finale/finaleActions.ts";
import { anySceneFiles, FINALE_SCENE_ID, FINALE_STORY } from "../src/room/story/animalStories.ts";
import script from "../src/content/script.en.json" with { type: "json" };

const animals = loadAnimals();

test("the finale's caption lines and the unlock line are exactly the ones in the brief", () => {
  assert.equal(script.finale.unlock, "You remembered all of them. Come.");
  assert.deepEqual(script.finale.captions, [
    "They lived here long before us.",
    "Some are gone. Some are coming back. Some still need us.",
    "Remembering is the first step. Here is the next one.",
  ]);
});

test("the finale is a story scene with its own picture and video", () => {
  assert.equal(FINALE_STORY.id, FINALE_SCENE_ID);
  assert.deepEqual(anySceneFiles(FINALE_SCENE_ID), {
    image: "/story/finale/finale.webp",
    video: "/story/finale/finale.mp4",
    depth: null,
    poster: "/story/finale/finale-poster.webp",
  });
});

test("one action per animal that has a fund, with the fund's own link", () => {
  const actions = fundActions(animals);
  const withFund = animals.filter((a) => a.fund);
  assert.equal(actions.length, withFund.length);
  assert.ok(actions.length >= 1);
  for (const action of actions) {
    const animal = animals.find((a) => a.id === action.animalId)!;
    assert.equal(action.url, animal.fund!.url);
    assert.ok(action.url.startsWith("https://"));
    assert.equal(action.label, animal.fund!.name.en);
    assert.equal(action.color, animal.color);
  }
  assert.equal(new Set(actions.map((a) => a.animalId)).size, actions.length, "one per animal");
});

test("an animal without a fund, or with a link that is not https, gets no action", () => {
  const base = animals[0]!;
  const noFund = { ...base, id: "x", fund: undefined };
  const badUrl = { ...base, id: "y", fund: { name: { en: "Fund" }, url: "http://example.com" } };
  assert.deepEqual(fundActions([noFund, badUrl]), []);
});
