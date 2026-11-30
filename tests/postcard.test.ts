import { mock, test } from "node:test";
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
import { BACK_RECT, FRONT_RECT, deliverPng, encodePng, renderPostcard, savePostcard, type Deps } from "../src/postcard/postcardImage.ts";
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

// ---- saving the picture ----

/** A fake canvas that records what is drawn onto it, and every picture handed to drawImage. */
function recordingDeps() {
  const loaded: string[] = [];
  const drawn: unknown[] = [];
  const paths: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(target, prop: string) {
      if (prop === "measureText") return (t: string) => ({ width: t.length * 12 });
      if (prop === "createLinearGradient" || prop === "createRadialGradient") return () => ({ addColorStop() {} });
      if (prop === "getImageData") return (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) });
      if (prop === "drawImage") return (image: unknown) => void drawn.push(image);
      return prop in target ? target[prop] : () => undefined;
    },
    set(target, prop: string, v) {
      target[prop] = v;
      return true;
    },
  });
  const createCanvas: Deps["createCanvas"] = (width, height) =>
    ({ width, height, getContext: () => ctx as unknown as CanvasRenderingContext2D }) as never;
  const deps: Deps = {
    createCanvas,
    loadImage: async (src) => {
      loaded.push(src);
      return { src } as never;
    },
    loadFonts: async () => undefined,
  };
  (globalThis as { Path2D?: unknown }).Path2D = class {
    constructor(d: string) {
      paths.push(d);
    }
  };
  return { deps, loaded, drawn, paths };
}

test("the save path never draws an SVG <img>: only same-origin .webp pictures, and the seal is drawn with paths", async () => {
  const { deps, loaded, drawn, paths } = recordingDeps();
  await renderPostcard(sampleData("Dana", "bright", ["turan-tiger", "snow-leopard", "saiga", "caspian-seal"]), deps);
  assert.ok(loaded.length === 5, `the finale and four stamps, got ${loaded.length}`);
  for (const src of loaded) {
    assert.ok(src.startsWith("/") && src.endsWith(".webp"), `${src} is a same-origin .webp`);
    assert.ok(!/svg|^data:/i.test(src), `${src} must not be an SVG or a data URL`);
  }
  for (const image of drawn) assert.ok(loaded.includes((image as { src: string }).src), "every drawn picture was loaded first");
  assert.equal(new Set(drawn.map((i) => (i as { src: string }).src)).size, 5, "the finale and four stamps are the only pictures drawn");
  assert.ok(paths.length >= 12, `the seal's wax, rim and face are Path2D paths (${paths.length})`);
  const code = readFileSync(new URL("../src/postcard/postcardImage.ts", import.meta.url), "utf8");
  assert.ok(!/waxSealSvg|image\/svg|\.svg/.test(code), "postcardImage.ts has no SVG picture");
});

test("every picture is decoded and the fonts are waited for before drawing", () => {
  const code = readFileSync(new URL("../src/postcard/postcardImage.ts", import.meta.url), "utf8");
  assert.match(code, /await img\.decode\(\)/);
  assert.match(code, /document\.fonts\.load\(`700 150px Caveat`/);
  assert.match(code, /document\.fonts\.load\(`64px Forum`/);
  assert.match(code, /await document\.fonts\.ready/);
});

test("encodePng waits for toBlob's callback (toBlob itself returns nothing, in every browser)", async () => {
  const blob = new Blob(["png"], { type: "image/png" });
  const canvas = { width: 1, height: 1, getContext: () => null, toBlob: (cb: (b: Blob | null) => void) => void setTimeout(() => cb(blob), 5) };
  assert.equal(await encodePng(canvas as never), blob, "the old code resolved with null before the callback ran");
});

test("encodePng falls back to toDataURL, and throws only when there is no PNG at all", async () => {
  const dataUrl = "data:image/png;base64," + Buffer.from("png-bytes").toString("base64");
  const noBlob = { width: 1, height: 1, getContext: () => null, toBlob: (cb: (b: Blob | null) => void) => cb(null), toDataURL: () => dataUrl };
  const blob = await encodePng(noBlob as never);
  assert.equal(blob.type, "image/png");
  assert.equal(await blob.text(), "png-bytes");
  await assert.rejects(encodePng({ width: 1, height: 1, getContext: () => null, toBlob: (cb: (b: Blob | null) => void) => cb(null) } as never), /no PNG/);
  const tainted = { width: 1, height: 1, getContext: () => null, toDataURL: () => { throw new Error("SecurityError: tainted canvas"); } };
  await assert.rejects(encodePng(tainted as never), /tainted/);
});

test("a failure logs the step that broke with console.error, and only a real failure says 'failed'", async () => {
  const data = sampleData("Dana", "bright", ["turan-tiger"]);
  const logged = mock.method(console, "error", () => undefined);
  try {
    const base = recordingDeps();
    // load
    const loadFails = await savePostcard(data, { ...base.deps, loadImage: async () => { throw new Error("404"); } });
    assert.equal(loadFails, "failed");
    // render
    const renderFails = await savePostcard(data, { ...base.deps, createCanvas: () => ({ width: 1, height: 1, getContext: () => null }) });
    assert.equal(renderFails, "failed");
    // encode
    const encodeFails = await savePostcard(data, { ...base.deps, createCanvas: (w, h) => ({ ...(base.deps.createCanvas(w, h) as object), toBlob: (cb: (b: Blob | null) => void) => cb(null) }) as never });
    assert.equal(encodeFails, "failed");
    const steps = logged.mock.calls.map((c) => String(c.arguments[0]));
    assert.deepEqual(steps, ['[postcard] step "load" failed', '[postcard] step "render" failed', '[postcard] step "encode" failed']);
    assert.ok(logged.mock.calls.every((c) => c.arguments[1] instanceof Error), "the caught exception is logged too");
  } finally {
    logged.mock.restore();
  }
});

/** A page with just enough DOM for `deliverPng`. */
function fakePage(download: boolean) {
  const clicks: { href: string; download: string }[] = [];
  const timers: number[] = [];
  const anchor = () => (download ? { href: "", download: "", click() { clicks.push({ href: this.href, download: this.download }); }, remove() {} } : { href: "" });
  (globalThis as Record<string, unknown>).document = { createElement: anchor, body: { appendChild() {} } };
  (globalThis as Record<string, unknown>).window = { setTimeout: (_f: unknown, ms: number) => void timers.push(ms) };
  return { clicks, timers };
}

test("where links can download: a temporary link is clicked, then the address is let go after 10 s", () => {
  const { clicks, timers } = fakePage(true);
  assert.equal(deliverPng(new Blob(["x"], { type: "image/png" }), "ghosts-of-the-steppe-Dana.png", null), "saved");
  assert.equal(clicks.length, 1);
  assert.equal(clicks[0]!.download, "ghosts-of-the-steppe-Dana.png");
  assert.ok(clicks[0]!.href.startsWith("blob:"));
  assert.deepEqual(timers, [10_000]);
});

test("where downloads are not supported (old iOS Safari): the picture opens in a new tab with 'Long-press' text", () => {
  fakePage(false);
  const body: { children: { tag: string; text?: string; src?: string }[]; style: { cssText: string }; replaceChildren(...n: never[]): void } = {
    children: [],
    style: { cssText: "" },
    replaceChildren(...nodes) {
      this.children = nodes as never;
    },
  };
  const tab = { document: { title: "", body, createElement: (tag: string) => ({ tag, style: { cssText: "" } }) }, close() {} };
  assert.equal(deliverPng(new Blob(["x"], { type: "image/png" }), "card.png", tab as never), "opened");
  const [note, img] = body.children;
  assert.equal((note as { textContent?: string }).textContent, "Long-press the picture to save it.");
  assert.ok(img!.src!.startsWith("blob:"));
  // No tab (a blocked pop-up) is a real failure.
  assert.throws(() => deliverPng(new Blob(["x"]), "card.png", null), /blocked/);
});
