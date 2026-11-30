import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { loadAnimals } from "../src/content/loadAnimals.ts";
import script from "../src/content/script.en.json" with { type: "json" };
import { CASES } from "../src/scene/layout.ts";
import { STAGES } from "../src/opening/openingStore.ts";
import { NAME_MAX, NAME_STORAGE_KEY, fillName, loadSavedName, sanitizeName, saveName, setVisitorName, getVisitorName } from "../src/name/visitorName.ts";
import { getLeopardEnding, setLeopardEnding } from "../src/postcard/endingStore.ts";
import {
  CARD_SIDE, ENDINGS, MAX_LEAN_DEG, PNG_SIZE, STAMPS, endingTitle, footerText, leanAngles, letterFor, postcardData,
  postcardDate, postcardFileName, salutation, stampStates,
  siteUrl,
} from "../src/postcard/postcardModel.ts";
import { BACK_RECT, FRONT_RECT, renderPostcard, type Deps } from "../src/postcard/postcardImage.ts";
import { waxSealSvg } from "../src/postcard/waxSeal.ts";
import { PAW_PATH } from "../src/postcard/pawPrint.ts";
import { SITE_URL } from "../src/config/site.ts";

const animals = loadAnimals();
const caseOf = (animalId: string) => CASES.find((c) => c.animal === animalId)!.id;

// ---- the name ----

test("name: trimmed, white space squeezed, at most 20 characters, optional", () => {
  assert.equal(sanitizeName("  Aigerim  "), "Aigerim");
  assert.equal(sanitizeName("Anna   Maria\t\nLee"), "Anna Maria Lee");
  assert.equal(sanitizeName(""), "");
  assert.equal(sanitizeName("    "), "");
  assert.equal(sanitizeName(undefined), "");
  assert.equal(sanitizeName(42), "");
  assert.equal(NAME_MAX, 20);
  assert.equal(sanitizeName("a".repeat(20)).length, 20);
  assert.equal(sanitizeName("a".repeat(35)), "a".repeat(20));
  assert.equal(sanitizeName("abcdefghij klmnopqrstuvwxyz"), "abcdefghij klmnopqrs"); // cut, then trimmed
});

test("name: control and invisible characters go, whole characters are kept", () => {
  assert.equal(sanitizeName("Ai\u0000ge\u0007rim"), "Ai ge rim");
  assert.equal(sanitizeName("\u200bNur\u200b"), "Nur");
  const emoji = "🐯".repeat(25);
  assert.equal(Array.from(sanitizeName(emoji)).length, 20, "an emoji is one character, never cut in half");
  assert.equal(sanitizeName("Әсел Жанар"), "Әсел Жанар", "Kazakh and Russian letters stay");
  assert.equal(sanitizeName("<b>Ann</b>"), "<b>Ann</b>", "no HTML is ever interpreted: it is only drawn as text");
});

test("name: saved in localStorage, and every failure is swallowed", () => {
  const data = new Map<string, string>();
  const fake = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
  assert.equal(saveName("  Dana ", fake), true);
  assert.equal(data.get(NAME_STORAGE_KEY), "Dana");
  assert.equal(loadSavedName(fake), "Dana");
  assert.equal(saveName("", fake), true, "an empty name forgets the saved one");
  assert.equal(loadSavedName(fake), "");

  const broken = {
    getItem: () => { throw new Error("blocked"); },
    setItem: () => { throw new Error("quota"); },
    removeItem: () => { throw new Error("blocked"); },
  };
  assert.equal(saveName("Dana", broken), false);
  assert.equal(loadSavedName(broken), "");
  assert.equal(saveName("Dana", null), false);
  assert.equal(loadSavedName(null), "");
});

test("name for this visit: Skip gives no name, Enter gives a clean one", () => {
  const none = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
  assert.equal(setVisitorName("  Dana  ", none), "Dana");
  assert.equal(getVisitorName(), "Dana");
  assert.equal(setVisitorName("", none), "");
  assert.equal(getVisitorName(), "");
});

test("Üki's lines: 'Come, {name}.' with a name, 'Come.' without; the letter says 'Dear human,' without a name", () => {
  assert.equal(fillName(script.hall.comeNamed, "Dana"), "Come, Dana.");
  assert.equal(script.hall.come, "Come.");
  assert.equal(fillName(script.finale.unlockNamed, "Dana"), "You remembered all of them. Come, Dana.");
  assert.equal(script.finale.unlock, "You remembered all of them. Come.");
  assert.equal(salutation("Dana"), "Dear Dana,");
  assert.equal(salutation(""), "Dear human,");
  assert.equal(salutation("   "), "Dear human,");
});

test("the name question comes after the title and before the walk to the facade", () => {
  assert.deepEqual(STAGES.slice(0, 3), ["title", "name", "walk"]);
  assert.equal(script.name.question, "Before we go in… what should the animals call you?");
  assert.deepEqual([script.name.enter, script.name.skip], ["Enter", "Skip"]);
});

// ---- the postcard's words ----

test("title and letter follow the leopard's ending", () => {
  assert.equal(endingTitle("bright"), "Guardian of the Mountains");
  assert.equal(endingTitle("middle"), "Keeper of Hope");
  assert.equal(endingTitle("faded"), "Keeper of Memories");
  const letters = ENDINGS.map((e) => letterFor(e, "Dana"));
  for (const l of letters) {
    assert.equal(l.salutation, "Dear Dana,");
    assert.ok(l.paragraphs.length >= 2 && l.paragraphs.every((p) => p.trim() !== ""));
    assert.ok(!/\d/.test(l.paragraphs.join(" ")), "no invented numbers in a letter");
    assert.ok(!l.paragraphs.join(" ").includes("{"), "no placeholder left");
  }
  assert.equal(new Set(letters.map((l) => l.paragraphs.join("|"))).size, 3, "three different letters");
  assert.equal(letterFor("middle", "").salutation, "Dear human,");
});

test("the leopard's ending is remembered for the postcard (the middle one if she was never met)", () => {
  assert.equal(getLeopardEnding(), "middle");
  setLeopardEnding("faded");
  assert.equal(getLeopardEnding(), "faded");
  setLeopardEnding("middle");
});

// ---- stamps ----

test("stamps: four, in the order tiger, leopard, saiga, seal, only .webp", () => {
  assert.deepEqual(STAMPS.map((s) => s.id), ["tiger", "leopard", "saiga", "seal"]);
  for (const s of STAMPS) {
    assert.ok(s.src.endsWith(".webp"));
    assert.ok(existsSync(new URL(`../public${s.src}`, import.meta.url)), s.src);
  }
  const files = readdirSync(new URL("../public/postcard/", import.meta.url));
  assert.deepEqual(files.filter((f) => f.endsWith(".png")), [], "the .png copies are gone (originals are in source-art/)");
  assert.equal(new Set(STAMPS.map((s) => s.animalId)).size, 4);
});

test("a stamp is lit exactly when its animal's lantern is lit", () => {
  const lit = (ids: string[]) => stampStates(ids.map(caseOf), animals).map((s) => s.lit);
  assert.deepEqual(lit([]), [false, false, false, false]);
  assert.deepEqual(lit(["turan-tiger", "snow-leopard", "saiga", "caspian-seal"]), [true, true, true, true]);
  assert.deepEqual(lit(["snow-leopard"]), [false, true, false, false]);
  assert.deepEqual(lit(["caspian-seal", "turan-tiger"]), [true, false, false, true]);
  assert.deepEqual(stampStates(["nonsense", "case-99"], animals).map((s) => s.lit), [false, false, false, false]);
  for (const s of stampStates([], animals)) assert.equal(s.color, animals.find((a) => a.id === s.animalId)!.color);
});

// ---- small things ----

test("date line, file name and lean", () => {
  const d = new Date(2026, 10, 30);
  assert.equal(postcardDate(d), "30 November 2026");
  assert.equal(footerText(d), "Night Museum of the Steppe · 30 November 2026");
  assert.equal(postcardFileName("Dana"), "ghosts-of-the-steppe-Dana.png");
  assert.equal(postcardFileName("Anna Maria"), "ghosts-of-the-steppe-Anna-Maria.png");
  assert.equal(postcardFileName("a/b\\c:d"), "ghosts-of-the-steppe-abcd.png");
  assert.equal(postcardFileName(""), "ghosts-of-the-steppe.png");
  assert.equal(MAX_LEAN_DEG, 8);
  for (const [x, y] of [[1, 1], [-1, -1], [9, -9], [Infinity, NaN], [0, 0]] as const) {
    const a = leanAngles(x, y);
    assert.ok(Math.abs(a.rotateX) <= 8 && Math.abs(a.rotateY) <= 8);
  }
  assert.deepEqual(leanAngles(1, 0), { rotateX: -0, rotateY: 8 });
});

test("Üki's wax seal and the paw print are drawn in code", () => {
  const svg = waxSealSvg(200);
  assert.ok(svg.startsWith("<svg") && svg.includes('viewBox="0 0 200 200"'));
  assert.ok(svg.includes("#c4452f"), "amber-red wax");
  assert.ok(svg.split("<path").length > 6, "the wax, its rim and the embossed owl");
  assert.ok(PAW_PATH.split("M").length - 1 === 5, "a pad and four toes");
  const css = readFileSync(new URL("../src/postcard/postcard.css", import.meta.url), "utf8");
  assert.ok(css.includes("rotate(-8deg)"), "the seal is turned -8 degrees on screen");
  const image = readFileSync(new URL("../src/postcard/postcardImage.ts", import.meta.url), "utf8");
  assert.ok(image.includes("(-8 * Math.PI) / 180"), "and in the saved picture");
});

// ---- the saved picture ----

type Call = { fn: string; args: unknown[] };

function fakeDeps() {
  const canvases: { width: number; height: number; texts: Call[]; images: number }[] = [];
  const createCanvas: Deps["createCanvas"] = (width, height) => {
    const rec = { width, height, texts: [] as Call[], images: 0 };
    canvases.push(rec);
    const ctx = new Proxy({} as Record<string, unknown>, {
      get(target, prop: string) {
        if (prop === "measureText") return (s: string) => ({ width: s.length * 12 });
        if (prop === "createLinearGradient" || prop === "createRadialGradient") return () => ({ addColorStop() {} });
        if (prop === "getImageData") return (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) });
        if (prop === "fillText") return (...args: unknown[]) => rec.texts.push({ fn: prop, args });
        if (prop === "drawImage") return () => void rec.images++;
        return prop in target ? target[prop] : () => undefined;
      },
      set(target, prop: string, v) {
        target[prop] = v;
        return true;
      },
    });
    return Object.assign(rec, { getContext: () => ctx as unknown as CanvasRenderingContext2D }) as never;
  };
  const deps: Deps = { createCanvas, loadImage: async () => ({}) as never, loadFonts: async () => undefined };
  return { deps, canvases };
}

function sampleData(name: string, ending: "bright" | "middle" | "faded", litAnimals: string[]) {
  return postcardData({
    name,
    ending,
    litCaseIds: litAnimals.map(caseOf),
    animals,
    date: new Date(2026, 10, 30),
  });
}

test("the saved picture is 1080 x 1920 with the front on top and the back below", async () => {
  assert.deepEqual(PNG_SIZE, { width: 1080, height: 1920 });
  (globalThis as { Path2D?: unknown }).Path2D = class {};
  const { deps, canvases } = fakeDeps();
  const data = sampleData("Dana", "bright", ["turan-tiger", "snow-leopard", "saiga", "caspian-seal"]);
  const canvas = await renderPostcard(data, deps);
  assert.equal(canvas.width, 1080);
  assert.equal(canvas.height, 1920);
  assert.equal(canvases[0]!.width, 1080);

  // Both sides fit inside the picture, the front above the back, not touching.
  for (const r of [FRONT_RECT, BACK_RECT]) {
    assert.ok(r.x >= 0 && r.x + r.width <= 1080 && r.y >= 0 && r.y + r.height <= 1920);
    assert.deepEqual({ width: r.width, height: r.height }, CARD_SIDE);
  }
  assert.ok(FRONT_RECT.y + FRONT_RECT.height < BACK_RECT.y);

  // What was written, and where.
  const texts = canvases[0]!.texts.map((c) => ({ text: c.args[0] as string, y: c.args[2] as number }));
  const at = (s: string) => texts.find((t) => t.text === s);
  assert.ok(at("Dana") && at("Dana")!.y > FRONT_RECT.y && at("Dana")!.y < FRONT_RECT.y + FRONT_RECT.height, "the name is on the front");
  assert.ok(at("Guardian of the Mountains"), "the ending's title is on the front");
  assert.ok(at("Dear Dana,") && at("Dear Dana,")!.y > BACK_RECT.y, "the letter's greeting is on the back");
  assert.ok(texts.some((t) => t.text.startsWith("Night Museum")), "the small print is on the back");
  assert.equal(texts.some((t) => t.text === SITE_URL.trim()), SITE_URL.trim() !== "", "and the fixed site address, when there is one");
  assert.equal(canvases.length, 1, "all four stamps are lit: nothing needed to be turned grey");
});

test("unlit stamps are turned grey on a small canvas of their own; no name uses the game's name and 'Dear human,'", async () => {
  (globalThis as { Path2D?: unknown }).Path2D = class {};
  const { deps, canvases } = fakeDeps();
  const data = sampleData("", "faded", ["snow-leopard"]);
  await renderPostcard(data, deps);
  assert.equal(canvases.length, 1 + 3, "three stamps are not lit");
  const texts = canvases[0]!.texts.map((c) => c.args[0] as string);
  assert.ok(texts.includes("Dear human,"));
  assert.ok(texts.includes("Keeper of Memories"));
  assert.ok(texts.filter((t) => t === "Ghosts of the Steppe").length >= 2, "the headline and, with no name, the big handwriting");
});

test("the address on the back is the fixed site address, not the page the visitor is on", () => {
  const data = sampleData("Dana", "bright", ["turan-tiger"]);
  assert.equal(data.url, SITE_URL.trim());
  assert.equal(siteUrl(), SITE_URL.trim());
  const model = readFileSync(new URL("../src/postcard/postcardModel.ts", import.meta.url), "utf8");
  const card = readFileSync(new URL("../src/postcard/Postcard.tsx", import.meta.url), "utf8");
  assert.ok(!/window\.location|location\??\.host/.test(model + card), "no page address on the card");
});
