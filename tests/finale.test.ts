import { test } from "node:test";
import assert from "node:assert/strict";
import { loadAnimals } from "../src/content/loadAnimals.ts";
import { cardModel, CARD_SIZE, spiritSlots } from "../src/finale/cardModel.ts";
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

test("the card: 4 animals, each in its own color, with the text from the brief", () => {
  const model = cardModel(animals, { title: script.finale.cardTitle, game: script.finale.cardGame });
  assert.equal(model.title, "I remembered 4 spirits of the steppe");
  assert.equal(model.game, "Ghosts of the Steppe");
  assert.equal(model.text, "I remembered 4 spirits of the steppe — Ghosts of the Steppe");
  assert.equal(model.spirits.length, 4);
  assert.deepEqual(
    model.spirits.map((s) => s.color),
    ["#ff8a3d", "#ffd166", "#9fe8ff", "#5ee6d0"], // tiger, saiga, snow leopard, seal: the case order
  );
  for (const spirit of model.spirits) {
    assert.equal(spirit.color, animals.find((a) => a.id === spirit.id)!.color);
  }
});

test("the card is a 1080 x 1350 portrait and the lanterns fit across it", () => {
  assert.deepEqual(CARD_SIZE, { width: 1080, height: 1350 });
  const xs = spiritSlots(4);
  assert.deepEqual(xs, [135, 405, 675, 945]);
  assert.deepEqual(spiritSlots(0), []);
  for (const x of xs) assert.ok(x > 0 && x < CARD_SIZE.width);
});
