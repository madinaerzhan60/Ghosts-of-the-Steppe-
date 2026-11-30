import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { getStory } from "../src/content/loadStories.ts";
import { quotedWords, beatSeconds } from "../src/room/captionTiming.ts";
import { FINALE_SCENE_FILES, animalSceneFiles, animalSceneIds, anySceneFiles } from "../src/room/story/animalStories.ts";
import { firstLayer, pushScene, settleScene } from "../src/room/story/sceneStack.ts";
import { SCENE_IDS, sceneFiles } from "../src/room/story/storyScenes.ts";
import { IMAGE_ZOOM_MAX, IMAGE_ZOOM_MIN, pictureZoom } from "../src/room/story/storyMotion.ts";
import { allScenes, storyImageUrls } from "../src/loading/preloadPlan.ts";

const root = new URL("../", import.meta.url);
const onDisk = (url: string) => new URL(`public${url}`, root);
const source = (path: string) => readFileSync(new URL(`src/${path}`, root), "utf8");
const ANIMALS = ["turan-tiger", "saiga", "caspian-seal"];

/** Width and height of a lossy .webp, from its header. */
function webpSize(url: URL): [number, number] {
  const b = readFileSync(url);
  assert.equal(b.toString("ascii", 8, 12), "WEBP");
  assert.equal(b.toString("ascii", 12, 16), "VP8 ", "lossy webp expected");
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

// ---- (a) the poster ----

test("every scene with a video has a 16:9 poster (its first frame) that exists; scenes without a video have none", () => {
  const scenes = allScenes();
  assert.ok(scenes.length >= 20);
  for (const s of scenes) {
    if (s.video) {
      assert.ok(s.poster, `${s.id} has a video but no poster`);
      assert.match(s.poster!, /-poster\.webp$/);
      assert.ok(existsSync(onDisk(s.poster!)), `${s.poster} is missing`);
      const [w, h] = webpSize(onDisk(s.poster!));
      assert.ok(Math.abs(w / h - 16 / 9) < 0.01, `${s.id} poster is ${w}x${h}, not 16:9`);
      assert.ok(statSync(onDisk(s.poster!)).size <= 450 * 1024, `${s.id} poster is too big`);
    } else {
      assert.equal(s.poster, null, `${s.id} has no video, so it keeps its .webp only`);
    }
  }
});

test("posters are named <scene>-poster.webp next to the video, for the leopard, the animals and the finale", () => {
  for (const id of SCENE_IDS) {
    const f = sceneFiles(id);
    assert.equal(f.poster, f.video ? f.video.replace(/\.mp4$/, "-poster.webp") : null);
  }
  for (const a of ANIMALS) for (const id of animalSceneIds(a)) assert.equal(animalSceneFiles(a, id).poster, `/story/${a}/${id}-poster.webp`);
  assert.equal(FINALE_SCENE_FILES.poster, "/story/finale/finale-poster.webp");
  assert.deepEqual(anySceneFiles("finale"), FINALE_SCENE_FILES);
});

test("the loader puts the poster under the video and on the <video poster>; scenes without a video keep the .webp", () => {
  const assets = source("room/story/storyAssets.ts");
  assert.ok(/v\.poster = poster/.test(assets), "<video poster> is set");
  assert.ok(/const picture = video && files\.poster \? files\.poster : files\.image/.test(assets));
  assert.ok(/loadImage\(picture\)/.test(assets));
});

test("the loading screen also fetches the posters", () => {
  const urls = storyImageUrls();
  for (const s of allScenes()) {
    assert.ok(urls.includes(s.image));
    if (s.poster) assert.ok(urls.includes(s.poster));
  }
});

// ---- (c) no scale on the poster when a video exists ----

test("the picture under a video is never scaled or breathing: exactly 1.0 at any moment", () => {
  for (let t = 0; t < 60; t += 0.37) assert.equal(pictureZoom(true, false, t), 1);
  for (const bad of [NaN, Infinity, -5]) assert.equal(pictureZoom(true, false, bad), 1);
});

test("a picture without a video breathes between 1.0 and 1.03, and reduced motion keeps it still", () => {
  let lo = 9;
  let hi = 0;
  for (let t = 0; t <= 24; t += 0.05) {
    const z = pictureZoom(false, false, t);
    lo = Math.min(lo, z);
    hi = Math.max(hi, z);
    assert.ok(z >= IMAGE_ZOOM_MIN - 1e-12 && z <= IMAGE_ZOOM_MAX + 1e-12);
    assert.equal(pictureZoom(false, true, t), 1);
  }
  assert.ok(lo < 1.001 && hi > 1.029, "it really breathes");
});

// ---- (b) the video mounts once per scene ----

test("the layer of a scene (and so its <video>) keeps its key while captions, cards and other state change", () => {
  for (const animal of ANIMALS) {
    const story = getStory(animal)!;
    let layers = firstLayer(story.scenes[0]!.id);
    for (const scene of story.scenes) {
      const before = layers;
      layers = pushScene(layers, scene.id);
      const top = layers[layers.length - 1]!;
      assert.equal(top.id, scene.id);
      // Every caption step: the lines appear word by word, then the beat fades, the Continue button and the cards come.
      const steps = beatSeconds(scene.lines) * 10 + quotedWords(scene.lines.join(" ")).length + 5;
      const keysBefore = layers.map((l) => l.id).join("|");
      for (let step = 0; step < steps; step++) {
        const again = pushScene(layers, scene.id);
        assert.equal(again, layers, `${scene.id}: the stack was rebuilt at step ${step}`);
        layers = again;
      }
      assert.equal(layers.map((l) => l.id).join("|"), keysBefore);
      void before;
    }
  }
});

test("keys are the scene ids: unique, and a scene seen again is not duplicated", () => {
  let layers = firstLayer("a");
  layers = pushScene(layers, "b");
  layers = pushScene(layers, "c");
  assert.deepEqual(layers.map((l) => l.id), ["a", "b", "c"]);
  layers = pushScene(layers, "a"); // back to a scene still in the stack
  assert.deepEqual(layers.map((l) => l.id), ["b", "c", "a"]);
  assert.equal(new Set(layers.map((l) => l.id)).size, layers.length);
  layers = pushScene(layers, "d");
  assert.ok(layers.length <= 3);
  assert.equal(layers[0]!.instant, false);
  assert.equal(firstLayer("x")[0]!.instant, true, "only the very first scene appears without a fade");
});

test("a finished crossfade drops only the layers below it", () => {
  let layers = pushScene(pushScene(firstLayer("a"), "b"), "c");
  assert.equal(settleScene(layers, "a"), layers, "the bottom layer finishing changes nothing");
  layers = settleScene(layers, "b");
  assert.deepEqual(layers.map((l) => l.id), ["b", "c"]);
  assert.deepEqual(settleScene(layers, "zzz").map((l) => l.id), ["b", "c"]);
});

test("StoryScene keys the picture and the video by scene id, and the video effect only depends on the id", () => {
  const scene = source("room/story/StoryScene.tsx");
  assert.ok(/<StoryVideo key=\{layer\.id\}/.test(scene));
  assert.ok(/<StoryLayer key=\{layer\.id\}/.test(scene));
  assert.ok(!/key=\{layer\.key\}/.test(scene), "counter keys would remount the video");
  const video = source("room/story/StoryVideo.tsx");
  assert.ok(/\}, \[id\]\)/.test(video), "the effect that appends and plays the video depends on the scene id only");
});

// ---- 2. captions: the quote marks belong to the words ----

test("the opening quote is on the first word and the closing quote on the last, so they appear with them", () => {
  assert.deepEqual(quotedWords("Maybe I am coming home."), ["“Maybe", "I", "am", "coming", "home.”"]);
  assert.deepEqual(quotedWords("Home."), ["“Home.”"]);
  assert.deepEqual(quotedWords("  spaced   out  "), ["“spaced", "out”"]);
  assert.deepEqual(quotedWords(""), []);
  for (const animal of ANIMALS) {
    for (const scene of getStory(animal)!.scenes) {
      for (const line of scene.lines) {
        const w = quotedWords(line);
        assert.ok(w[0]!.startsWith("“") && w[w.length - 1]!.endsWith("”"));
        assert.equal(w.slice(1, -1).filter((x) => /[“”]/.test(x)).length, 0, "no quote in the middle");
        assert.equal(w.join(" "), `“${line.trim().split(/\s+/).join(" ")}”`);
      }
    }
  }
});

test("the caption component draws no quote mark of its own, outside the words", () => {
  const line = source("room/LeopardLine.tsx");
  assert.ok(!/\{'[“”]'\}/.test(line) && !/\{"[“”]"\}/.test(line));
  assert.ok(line.includes("quotedWords"));
});
