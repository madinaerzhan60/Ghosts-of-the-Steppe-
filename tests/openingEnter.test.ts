import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { advanceStage, getEntered, getStage, requestEnter } from "../src/opening/openingStore.ts";
import { IMAGE_ZOOM_MAX, IMAGE_ZOOM_MIN, LEAN_PX, MAX_DPR } from "../src/room/story/storyMotion.ts";

const source = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");

test("the walk input has no global click or pointer handler that could skip the opening", () => {
  const walk = source("walk/walkInput.ts");
  for (const event of ["pointerdown", "pointerup", "click", "mousedown", "mouseup"]) {
    assert.ok(!walk.includes(`'${event}'`), `walkInput listens to ${event} again`);
  }
});

test("only requestEnter (the Enter button or the open door) lets the visitor in, and only once the doors are open", () => {
  assert.equal(getEntered(), false);
  requestEnter(); // too early: the title is still showing
  assert.equal(getEntered(), false);
  for (const stage of ["walk", "arrive", "speak", "fly", "open"] as const) {
    advanceStage(stage);
    requestEnter();
    assert.equal(getEntered(), false, `entered during ${stage}`);
  }
  advanceStage("enter");
  assert.equal(getStage(), "enter");
  assert.equal(getEntered(), false, "opening the doors alone does not send the visitor in");
  requestEnter();
  assert.equal(getEntered(), true);
});

test("clicking the museum from outside cannot wake a case behind its walls (the real cause of the jump into the hall)", () => {
  const wake = source("awaken/wake.ts");
  assert.ok(/if \(!stageAtLeast\(getStage\(\), 'hall'\)\) return false/.test(wake));
  assert.ok(wake.indexOf("stageAtLeast(getStage()") < wake.indexOf("startAwake("));
});

test("the camera only walks past the doors once the visitor has entered", () => {
  const rig = source("scene/CameraRig.tsx");
  assert.ok(/getEntered\(\) \? TOTAL_PAGES : doors/.test(rig));
});

test("the door slit is faded out and removed, and no dark plane stays in the doorway", () => {
  const lights = source("opening/MuseumLights.tsx");
  assert.ok(lights.includes("slitGone"), "the slit is unmounted once the doors open");
  assert.ok(/slit\.current\.opacity = slitK/.test(lights), "the slit fades to opacity 0");
  assert.ok(/\{!slitGone && \(/.test(lights));
});

test("story scene motion limits: pictures 1.0 to 1.03 and 6 px, canvas at most DPR 2", () => {
  assert.equal(IMAGE_ZOOM_MIN, 1.0);
  assert.equal(IMAGE_ZOOM_MAX, 1.03);
  assert.equal(LEAN_PX, 6);
  assert.equal(MAX_DPR, 2);
});
