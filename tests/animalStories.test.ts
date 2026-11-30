import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import rawAnimals from "../src/content/animals.json" with { type: "json" };
import { getStory, hasStory, STORY_ANIMAL_IDS, STORY_UI } from "../src/content/loadStories.ts";
import { loadAnimals, loadWakeLine } from "../src/content/loadAnimals.ts";
import type { Animal } from "../src/content/types.ts";
import {
  ANIMAL_MAX_PARTICLES, ANIMAL_PARTICLES, animalSceneFiles, animalSceneIds, animalStoryFor, anySceneFiles, hostOf,
} from "../src/room/story/animalStories.ts";
import { SCENE_IDS } from "../src/room/story/storyScenes.ts";
import { particleCount } from "../src/room/story/particles.ts";

const STORY_ANIMALS = ["turan-tiger", "saiga", "caspian-seal"];
const animals = rawAnimals as Animal[];
const onDisk = (url: string) => new URL(`../public${url}`, import.meta.url);
const KB = 1024;

function webpWidth(url: URL): number {
  const b = readFileSync(url);
  assert.equal(b.toString("ascii", 8, 12), "WEBP");
  assert.equal(b.toString("ascii", 12, 16), "VP8 ", "lossy webp expected");
  return b.readUInt16LE(26) & 0x3fff;
}

test("stories.en.json has exactly the tiger, the saiga and the seal, with 3 scenes each", () => {
  assert.deepEqual([...STORY_ANIMAL_IDS].sort(), [...STORY_ANIMALS].sort());
  for (const id of STORY_ANIMALS) {
    assert.equal(getStory(id)!.scenes.length, 3, id);
    for (const scene of getStory(id)!.scenes) {
      assert.ok(scene.lines.length >= 1, `${scene.id} has no lines`);
      for (const line of scene.lines) assert.ok(line.trim() !== "", `${scene.id} has an empty line`);
    }
  }
  assert.equal(hasStory("snow-leopard"), false, "the leopard has her own room");
  assert.equal(hasStory("toString"), false);
});

test("the pronouns are his for the tiger and her for the saiga and the seal", () => {
  assert.equal(getStory("turan-tiger")!.pronoun, "his");
  assert.equal(getStory("saiga")!.pronoun, "her");
  assert.equal(getStory("caspian-seal")!.pronoun, "her");
});

test("the scene ids are the agreed ones, in order, and never clash with the leopard's", () => {
  assert.deepEqual(animalSceneIds("turan-tiger"), ["11-tiger-home", "12-tiger-gone", "13-tiger-return"]);
  assert.deepEqual(animalSceneIds("saiga"), ["21-saiga-home", "22-saiga-almost-gone", "23-saiga-back"]);
  assert.deepEqual(animalSceneIds("caspian-seal"), ["31-seal-home", "32-seal-danger", "33-seal-hope"]);
  const all = STORY_ANIMALS.flatMap(animalSceneIds);
  assert.equal(new Set(all).size, all.length);
  for (const id of all) assert.ok(!SCENE_IDS.includes(id), `${id} is also a leopard scene`);
});

test("every story scene has an existing image (.webp, at most 400 KB, 1920 px wide) and a video (at most 3 MB)", () => {
  for (const animal of STORY_ANIMALS) {
    for (const id of animalSceneIds(animal)) {
      const files = animalSceneFiles(animal, id);
      assert.match(files.image, /\.webp$/);
      assert.ok(existsSync(onDisk(files.image)), `${id}.webp is missing`);
      assert.ok(statSync(onDisk(files.image)).size <= 400 * KB, `${id}.webp is over 400 KB`);
      assert.ok(webpWidth(onDisk(files.image)) <= 1920, `${id}.webp is wider than 1920 px`);
      assert.ok(files.video && existsSync(onDisk(files.video)), `${id}.mp4 is missing`);
      assert.ok(statSync(onDisk(files.video!)).size <= 3 * KB * KB, `${id}.mp4 is over 3 MB`);
      assert.deepEqual(anySceneFiles(id), files, "the asset loader finds animal scenes too");
    }
  }
});

test("no animal has a TODO wake line, and the story wake lines are the ones in animals.json", () => {
  for (const a of animals) {
    const line = a.wakeLine?.en?.trim() ?? "";
    assert.ok(line !== "", `${a.id}: empty wake line`);
    assert.ok(!line.toUpperCase().startsWith("TODO"), `${a.id}: wake line is still TODO`);
    assert.equal(loadWakeLine(a.id), line, `${a.id}: the line would be hidden from visitors`);
  }
  for (const id of STORY_ANIMALS) {
    assert.equal(animals.find((a) => a.id === id)!.wakeLine.en, getStory(id)!.wakeLine);
  }
});

test("the story text is the agreed text (spot checks)", () => {
  assert.equal(getStory("turan-tiger")!.wakeLine, "Do you hear the reeds? I used to walk here.");
  assert.deepEqual(getStory("turan-tiger")!.scenes[1]!.lines, [
    "In 1948, the last of us in Kazakhstan was killed.",
    "For seventy years, the reeds were silent.",
  ]);
  assert.equal(getStory("saiga")!.wakeLine, "Listen… can you hear the herd running?");
  assert.deepEqual(getStory("caspian-seal")!.scenes[1]!.lines, [
    "In autumn 2024, almost 2,000 of us were found dead on the coast of Mangystau.",
  ]);
  assert.equal(STORY_UI.back, "Back to the hall");
});

test("a story goes 1 -> 2 -> 3, preloading only the next scene, with light particles of at most 60", () => {
  for (const animal of STORY_ANIMALS) {
    const ids = animalSceneIds(animal);
    ids.forEach((id, i) => {
      const s = animalStoryFor(animal, i);
      assert.equal(s.id, id);
      assert.deepEqual(s.next, i < 2 ? [ids[i + 1]] : []);
      assert.equal(s.bad, false);
      assert.equal(s.season, null);
      assert.equal(s.particles, ANIMAL_PARTICLES[animal]);
      assert.ok(s.maxParticles! <= 60);
    });
    assert.equal(animalStoryFor(animal, -4).id, ids[0]);
    assert.equal(animalStoryFor(animal, 99).id, ids[2]);
    assert.equal(animalStoryFor(animal, NaN).id, ids[0]);
  }
  assert.deepEqual(ANIMAL_PARTICLES, { "turan-tiger": "pollen", saiga: "dust", "caspian-seal": "snow" });
  assert.equal(ANIMAL_MAX_PARTICLES, 60);
  assert.equal(particleCount(false, ANIMAL_MAX_PARTICLES), 60);
  assert.equal(particleCount(true, ANIMAL_MAX_PARTICLES), 30);
  assert.equal(particleCount(false), 80, "the leopard's count is unchanged");
});

test("the final card has sourced facts for each story animal, and source links are host names", () => {
  for (const id of STORY_ANIMALS) {
    const a = loadAnimals().find((x) => x.id === id)!;
    assert.ok(a.facts.length >= 1, `${id} has no fact for the final card`);
    for (const f of a.facts) {
      assert.ok(Number.isInteger(f.year) && f.text.en.trim() !== "");
      assert.ok(hostOf(f.source).length > 0 && !hostOf(f.source).includes("/"), f.source);
    }
  }
  assert.equal(hostOf("https://astanatimes.com/2025/06/kazakhstan-to-donate-1500-saiga-antelopes-to-china-for-species-restoration-effort/"), "astanatimes.com");
  assert.equal(hostOf("https://www.decadeonrestoration.org/ar/node/8174"), "decadeonrestoration.org");
  assert.equal(hostOf("not a url"), "not a url");
});

test("the saiga fact matches its source (Earthshot Prize 2024), without the early-2000s claim", () => {
  const saiga = animals.find((a) => a.id === "saiga")!;
  assert.equal(saiga.facts.length, 2);
  assert.equal(saiga.facts[0]!.text.en, "In 2024 the people who saved the saiga won the Earthshot Prize.");
  assert.equal(saiga.facts[0]!.year, 2024);
  assert.ok(!saiga.facts[0]!.text.en.includes("2000s"));
  assert.ok(new URL(saiga.facts[0]!.source).protocol === "https:");
});

test("the saiga's second fact is the 2025 record of 4.1 million, with a source", () => {
  const saiga = animals.find((a) => a.id === "saiga")!;
  const record = saiga.facts[1]!;
  assert.equal(record.year, 2025);
  assert.equal(record.text.en, "The saiga population reached a record 4.1 million.");
  assert.ok(new URL(record.source).protocol === "https:");
});

test("every animal has a fund, so the finale shows 4 action links", () => {
  assert.equal(animals.length, 4);
  for (const a of animals) assert.ok(a.fund?.url.startsWith("https://"), `${a.id} has no fund`);
  assert.equal(animals.find((a) => a.id === "saiga")!.fund!.name.en, "Altyn Dala Conservation Initiative");
  assert.equal(animals.find((a) => a.id === "caspian-seal")!.fund!.name.en, "Learn about her protected waters (IUCN)");
});

test("the facts card does not repeat the story's source when it is the fund link", () => {
  const card = readFileSync(new URL("../src/room/story/StoryFactsCard.tsx", import.meta.url), "utf8");
  assert.match(card, /url !== animal\.fund\?\.url/);
});

test("the tiger's Ili river and Balkhash caption has the WWF Ili-Balkhash page (the fund url) as its source", () => {
  const tiger = animals.find((a) => a.id === "turan-tiger")!;
  const scene = getStory("turan-tiger")!.scenes[0]!;
  assert.equal(scene.id, "11-tiger-home");
  assert.ok(scene.lines[0]!.includes("Ili river") && scene.lines[0]!.includes("Balkhash"));
  assert.ok(tiger.fund?.url.includes("ili_balkhash"));
  assert.equal(scene.source, tiger.fund!.url);
});

test("every scene source is an https URL", () => {
  for (const id of STORY_ANIMALS) {
    for (const scene of getStory(id)!.scenes) {
      if (scene.source !== undefined) assert.ok(new URL(scene.source).protocol === "https:", `${scene.id}: ${scene.source}`);
    }
  }
});

test("credits mention the story illustrations", () => {
  const credits = readFileSync(new URL("../CREDITS.md", import.meta.url), "utf8");
  assert.ok(credits.includes("Story illustrations generated with ChatGPT (OpenAI); animated with Google Flow (Veo)."));
});
