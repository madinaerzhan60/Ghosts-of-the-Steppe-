import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import opening from "../src/content/opening.json" with { type: "json" };
import en from "../src/content/script.en.json" with { type: "json" };
import { FIRST_MOVE_PAGES, dismissHallHint, hasMoved, isHallHintDismissed, resetHallHint } from "../src/ui/hallHintState.ts";

const source = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");

beforeEach(() => resetHallHint());

test("the hint texts are the agreed ones (English, Russian optional)", () => {
  assert.equal(opening.hallHint.en, "Scroll or press → to walk");
  assert.equal(opening.hallHintTouch.en, "Swipe up to walk");
  assert.ok(opening.hallHint.ru.trim() !== "" && opening.hallHintTouch.ru.trim() !== "");
});

test("Üki says it once, in his own words", () => {
  assert.equal(en.hall.walk, "Scroll to walk with me. I'll stop at every case.");
  const app = source("App.tsx");
  assert.ok(app.includes("HALL_LINES.walk"));
  assert.ok(/saidWalk\.current = true/.test(app), "a flag makes sure he says it once");
});

test("the first move hides the hint, and it never returns", () => {
  assert.equal(isHallHintDismissed(), false);
  assert.equal(hasMoved(5, 5), false, "standing still is not a move");
  assert.equal(hasMoved(5, 5 + FIRST_MOVE_PAGES / 2), false, "a tiny wobble is not a move");
  assert.equal(hasMoved(5, 5.3), true, "a step forward is");
  assert.equal(hasMoved(5, 4.7), true, "so is a step back");
  assert.equal(hasMoved(null, 9), false, "no baseline yet");
  assert.equal(hasMoved(5, NaN), false);
  dismissHallHint();
  assert.equal(isHallHintDismissed(), true);
  dismissHallHint();
  assert.equal(isHallHintDismissed(), true, "still gone");
});

test("the hint component shows only in the hall, and only until dismissed, at the bottom centre", () => {
  const hint = source("ui/HallHint.tsx");
  assert.ok(/if \(!inHall \|\| dismissed\) return null/.test(hint));
  assert.ok(hint.includes("MouseIcon") && hint.includes("SwipeIcon"));
  assert.ok(hint.includes("hall-hint__wheel") && hint.includes("hall-hint__finger"));
  const css = source("ui/hallHint.css");
  assert.ok(/left: 0;\s*right: 0;/.test(css) && /align-items: center/.test(css), "centred");
  assert.ok(/prefers-reduced-motion/.test(css), "the wheel stops with reduced motion");
});
