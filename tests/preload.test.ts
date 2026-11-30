import { test } from "node:test";
import { readdirSync } from "node:fs";
import assert from "node:assert/strict";
import {
  FIRST_VIDEO_SCENES, LOAD_DEADLINE_MS, allScenes, blockingAssets, firstVideoUrls, percent, remainingVideoUrls, storyImageUrls,
  videoPreloadAllowed, type Asset,
} from "../src/loading/preloadPlan.ts";
import { runPreload } from "../src/loading/runPreload.ts";

test("the first video of each story is loaded behind the loading screen", () => {
  assert.deepEqual([...FIRST_VIDEO_SCENES], ["01-prologue", "11-tiger-home", "21-saiga-home", "31-seal-home", "finale"]);
  assert.deepEqual(firstVideoUrls(), [
    "/story/leopard/01-prologue.mp4", "/story/turan-tiger/11-tiger-home.mp4", "/story/saiga/21-saiga-home.mp4",
    "/story/caspian-seal/31-seal-home.mp4", "/story/finale/finale.mp4",
  ]);
});

test("the other videos wait for the background pass: none twice, none missing", () => {
  const first = new Set(firstVideoUrls());
  const rest = remainingVideoUrls();
  assert.ok(rest.length > 0);
  assert.equal(new Set(rest).size, rest.length);
  for (const url of rest) assert.ok(!first.has(url) && url.endsWith(".mp4"));
  const all = allScenes().flatMap((s) => (s.video ? [s.video] : []));
  assert.equal(first.size + rest.length, new Set(all).size);
});

test("all story .webp images are loaded before the opening, with the models and the fonts", () => {
  const images = storyImageUrls();
  // The same set as the .webp files on disk: none forgotten, none invented.
  const onDisk = readdirSync(new URL("../public/story", import.meta.url), { recursive: true })
    .map(String)
    .filter((f) => f.endsWith(".webp"))
    .map((f) => `/story/${f}`);
  assert.deepEqual([...images].sort(), onDisk.sort());
  assert.ok(images.every((u) => u.endsWith(".webp")));
  const assets = blockingAssets(true);
  assert.equal(assets.filter((a) => a.kind === "model").length, 4);
  assert.equal(assets.filter((a) => a.kind === "video").length, 5);
  assert.ok(assets.filter((a) => a.kind === "font").length >= 2);
  assert.equal(assets.filter((a) => a.kind === "image").length, images.length);
});

test("on data saver, 2g and 3g (or reduced motion) no video is preloaded", () => {
  assert.equal(videoPreloadAllowed(undefined), true);
  assert.equal(videoPreloadAllowed({ effectiveType: "4g" }), true);
  assert.equal(videoPreloadAllowed({ saveData: true, effectiveType: "4g" }), false);
  for (const t of ["slow-2g", "2g", "3g"]) assert.equal(videoPreloadAllowed({ effectiveType: t }), false, t);
  assert.equal(videoPreloadAllowed(undefined, true), false);
  assert.equal(blockingAssets(false).filter((a) => a.kind === "video").length, 0);
});

test("percent is a whole number from 0 to 100", () => {
  assert.equal(percent(0, 10), 0);
  assert.equal(percent(63, 100), 63);
  assert.equal(percent(1, 3), 33);
  assert.equal(percent(10, 10), 100);
  assert.equal(percent(12, 10), 100);
  assert.equal(percent(1, 0), 0);
  assert.equal(percent(NaN, 5), 0);
});

const assets = (n: number): Asset[] => Array.from({ length: n }, (_, i) => ({ kind: "image", url: `/a${i}`, weight: 1 }));

test("the loader reports a growing percent and ends on 100", async () => {
  const seen: number[] = [];
  const result = await runPreload(assets(8), async () => undefined, (p) => seen.push(p), 5000, 3);
  assert.equal(result.timedOut, false);
  assert.equal(seen.at(-1), 100);
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b));
  assert.ok(seen.every((p) => p >= 0 && p <= 100));
});

test("an asset that fails to load does not stop the opening", async () => {
  const seen: number[] = [];
  const result = await runPreload(assets(4), async (a) => { if (a.url === "/a1") throw new Error("404"); }, (p) => seen.push(p), 5000);
  assert.equal(result.timedOut, false);
  assert.equal(seen.at(-1), 100);
});

test("after the deadline the opening starts anyway", async () => {
  assert.equal(LOAD_DEADLINE_MS, 15000);
  const seen: number[] = [];
  const never = () => new Promise<void>(() => undefined);
  const started = Date.now();
  const result = await runPreload(assets(3), never, (p) => seen.push(p), 40);
  assert.equal(result.timedOut, true);
  assert.ok(Date.now() - started < 1000);
  assert.ok(!seen.includes(100));
});

test("nothing to load: done at once", async () => {
  const seen: number[] = [];
  assert.equal((await runPreload([], async () => undefined, (p) => seen.push(p), 1000)).timedOut, false);
  assert.deepEqual(seen, [100]);
});
