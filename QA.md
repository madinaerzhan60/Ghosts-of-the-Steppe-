# QA review: Ghosts of the Steppe

Date: 2026-11-30. I changed no code. The only new files are this report and `qa-screens/`.

## How it was tested

- **Build under test:** a production build (`vite build` into `/tmp/qa-dist`) of the working tree as it was when the review started. I served it on `localhost:4173` and opened it with `?light=1`.
- **Browser:** headless Google Chrome via puppeteer-core, with WebGL on SwiftShader. Desktop runs used 1280x800. Mobile runs used 390x844 at DPR 2 with touch enabled.
- **Each run:** opening, then Next until the Enter button, then Enter, then walk the hall stop by stop. At each case I woke the animal, opened its story, played it to the end and went back to the hall.
- **Unit tests:** `npm test` passed (102/102) on the current tree.
- **Leopard paths:** I checked all 16 choice combinations with a script that calls the pure functions (`flowReducer`, `decide`, `epilogue`, `storyFor`).
- **Links:** I checked every URL in `src/content/*` with `curl -L`.

> **The working tree changed while I was testing.** Commit `99236fd` landed, and the Üki guide was rewritten: `UkiOwl.tsx`, `UkiTrail.tsx`, `owlShaders.ts` and others were deleted, and `UkiArt.tsx`, `ukiAnimator.ts`, `motion/` and others were added. I did not make these changes. The browser results below come from the earlier build. I re-checked that the code behind finding 1 (`CameraRig.tsx` nearest-case loop, `layout.ts`, `cameraPath.ts`, `WakeButton.tsx`) is the same in the current tree. The Üki visuals in the screenshots may be out of date.

## Summary of checks

| Check | Result |
|---|---|
| Every animal can be opened from the hall | **Partly.** All 4 open by clicking or tapping the glass. With the "Awaken" button (keyboard, screen reader, the on-screen control) the **Caspian seal can never be opened**. See finding 1. |
| Every story path reaches an ending | **Pass.** All 16 leopard combinations reach `ending` in 14 steps (table below). The tiger, saiga and seal stories reach the facts card in the browser, on desktop and mobile. |
| Every image/video path in content exists | **Pass.** All 17 leopard scenes, all 9 animal scenes (`.webp` and `.mp4`) and all 4 `.glb` models exist. No 404s in any browser run. |
| No "TODO" or Russian text visible in the UI | **Pass.** "TODO source" and TODO wake lines only render when `import.meta.env.DEV` is true, and every measure has a source. Russian text only appears with `?lang=ru`. |
| All content links are https | **Pass on scheme:** all 13 content links are `https://`. 4 hosts return 403 to scripted clients. See finding 5. |
| Console errors (opening, hall, leopard, tiger, saiga, seal) | **Pass.** 0 errors, 0 warnings, 0 failed requests, desktop and mobile. The headless renderer crashed in some long runs. See finding 6. |
| Mobile layout 390x844 | **Mostly OK.** The subtitles overlap the Next button, and there is wording and layout polish to do. See findings 3, 4 and 7. |

### Leopard: all 16 combinations (A = harmful, B = protective)

| Choices | Final phase | Epilogue | Leopard | City | Ibex | Missing images |
|---|---|---|---|---|---|---|
| AAAA | ending | faded | 0.00 | 1.00 | 0.00 | - |
| AAAB | ending | faded | 0.24 | 0.76 | 0.20 | - |
| AABA | ending | faded | 0.24 | 0.84 | 0.24 | - |
| AABB | ending | middle | 0.48 | 0.60 | 0.44 | - |
| ABAA | ending | faded | 0.24 | 0.70 | 0.28 | - |
| ABAB | ending | middle | 0.48 | 0.46 | 0.48 | - |
| ABBA | ending | middle | 0.48 | 0.54 | 0.52 | - |
| ABBB | ending | bright | 0.72 | 0.30 | 0.72 | - |
| BAAA | ending | faded | 0.28 | 0.70 | 0.28 | - |
| BAAB | ending | middle | 0.52 | 0.46 | 0.48 | - |
| BABA | ending | middle | 0.52 | 0.54 | 0.52 | - |
| BABB | ending | bright | 0.76 | 0.30 | 0.72 | - |
| BBAA | ending | middle | 0.52 | 0.40 | 0.56 | - |
| BBAB | ending | bright | 0.76 | 0.16 | 0.76 | - |
| BBBA | ending | bright | 0.76 | 0.24 | 0.80 | - |
| BBBB | ending | bright | 1.00 | 0.00 | 1.00 | - |

---

## Findings (most severe first)

### 1. HIGH: The "Awaken" button names the previous case, so the Caspian seal can't be woken with it

- **Where:** `src/scene/CameraRig.tsx` (the nearest-case loop at the end of `useFrame`), read by `src/awaken/WakeButton.tsx`. The same value drives `CaseLamp.tsx` (which lamp counts as nearest) and `UkiGuide.tsx` (which side Üki looks toward).
- **What happens:** `nearestCase` is the case closest to the camera in the x/z plane. At each stop the camera stands 3.5 m in front of its case and 0.6 m toward the opposite wall. That puts the *previous* case, which the camera has just passed, closer than the case it faces:
  - At the saiga stop (camera at x −0.6, z −9.5), the tiger is 2.05 m away and the saiga 4.36 m.
  - The leopard and seal stops have the same geometry.

  The button is therefore always one case behind:

  | Stop | Case on screen | Button label |
  |---|---|---|
  | 1 | Turan tiger | "Awaken: Turan tiger" (correct) |
  | 2 | Saiga | "Awaken: Turan tiger" |
  | 3 | Snow leopard | "Awaken: Saiga" |
  | 4 | Caspian seal | "Awaken: Snow leopard" |

  Pressing the button wakes a case that isn't on screen. Keyboard, screen-reader and button-only visitors can never reach the seal. Clicking or tapping the seal's glass still works (`12-seal-opened-by-glass-click-d.png`).
- **How to reproduce:** Enter the hall. Press Next 4 times, waiting for the camera each time. The seal is centred on screen, but the button reads "Awaken: Snow leopard" (`11-wake-button-wrong-case-d.png` and `-m.png`). Note that the `04-hall-<name>` screenshots are named after the button label, so they show the previous case. For example, `04-hall-saiga-m.png` shows the tiger.
- **Suggested fix:** Pick the case the visitor is facing, not just the closest one. Options:
  - Measure distance from the camera's look target instead of its position.
  - Only count cases ahead of the camera (`c.z < pos.z`).
  - Score each case by the dot product of the view direction and the direction to the case.

  Add a unit test: at every hall `WALK_STOP`, the chosen case is the one that stop belongs to.

### 2. MEDIUM: Facts shown in story captions are not in `animals.json`, or are not supported by their source

The content rule says every fact shown lives in `animals.json` with a source, and unsourced facts are not shown.

- **Where:** `src/content/stories.en.json`, `src/content/animals.json`, `src/content/script.en.json`.
- **What happens:** These claims appear on screen:
  - **Tiger, scene 1:** "This was my home for thousands of years." This is not in `animals.json` and has no source. "Along the Ili river and the shores of Balkhash" also has no source.
  - **Seal, scene 1:** "We live only here, in the Caspian Sea" and "Our pups are born white, on the winter ice." Neither is in `animals.json`. The seal fact in `animals.json` also says "lives only in the Caspian Sea", but its source (caspianpost.com) only covers the ~2,000 dead seals (Oct–Nov 2024) and the planned reserve.
  - **Saiga:** "In the early 2000s … listed as critically endangered" appears both in the caption and in the `animals.json` fact. The cited Astana Times article says "once-critical endangered" and gives no date. "Won the Earthshot Prize in 2024" is supported: the 2025 article says "November last year".
  - **Snow leopard measure:** "Where this was tried in the Himalayas, attacks dropped by up to 90%." The source says partner communities "in India" reported "up to 90% fewer predation incidents".
  - **Üki's owl-feather custom:** this line is in `script.en.json`, not `animals.json`. It does have a source.
- **How to reproduce:** Play the tiger and seal stories, or read the `stories.en.json` scenes next to each `source` page.
- **Suggested fix:**
  - Either add sourced facts to `animals.json` and write the captions from them, or rephrase the captions so they make no factual claim.
  - Add a source for "only in the Caspian Sea" (endemic species) and for the early-2000s listing, or drop those parts.
  - Change "Himalayas" to "India", or cite a Himalaya-wide source.
  - Consider a test that every year or number in `stories.en.json` also appears in a sourced fact.

### 3. MEDIUM: On mobile, the hall subtitles run under the Next button

- **Where:** `src/ui/subtitles.css` (bottom `max(5vh, 24px)`, full width) and `src/ui/nextButton.css` (bottom-right `max(4vh, 18px)`). The hall at 390x844.
- **What happens:** Üki's two-line subtitle ("This one has turned to stone. Touch the glass to remember it.") is centred across the full width, so its right end runs under the "Next ›" button. The wake button label also wraps to two lines ("Awaken: Turan / tiger") right above the subtitle. The bottom of the screen gets crowded, and with sound off the subtitles are the only way to get Üki's lines.
- **How to reproduce:** Open at 390x844 and enter the hall (`04-hall-turan-tiger-m.png`, `11-wake-button-wrong-case-m.png`).
- **Suggested fix:** Under 640 px:
  - Add right padding to the subtitles at least the width of the Next button, or move the Next button above the subtitles.
  - Let the wake button grow to fit its label instead of wrapping (`white-space: nowrap; max-width: 90vw`).

### 4. LOW: Touch devices are told to "scroll to walk"

- **Where:** `src/content/opening.json` (`hint`: "scroll to walk", `continue`: "scroll or press Next to continue") and `src/ui/WalkHint.tsx`.
- **What happens:** On a phone the visitor swipes or taps Next, but the hint says "scroll". The hint is also faint, and at 390 px it sits close to the Next button (`01-opening-title-m.png`).
- **How to reproduce:** Open at 390x844 with touch.
- **Suggested fix:** When `(pointer: coarse)` matches, show touch wording, for example "swipe up to walk" and "swipe or tap Next to continue" (new strings in `opening.json`). Keep the hint clear of the Next button on narrow screens.

### 5. LOW: Some source links block scripted requests; two links are redirect forms

- **Where:** `src/content/animals.json`, and `CREDITS.md` for meshy.ai.
- **What happens:** All links are https. But intellinews.com, undp.org, tigers.panda.org and meshy.ai answer `403` to curl even with a browser user agent (Cloudflare `cf-mitigated: challenge` on intellinews). They probably open in a real browser, but I couldn't confirm their content. I couldn't check the WWF page at all.

  Two links are short redirect forms:
  - `https://conservewildcats.org/?p=23268` redirects to `/2026/08/25/kazakhstan-tiger-reintroduction/`.
  - `https://astanatimes.com/?p=102616` redirects to a 2025 article.

  These work today but are fragile.
- **How to reproduce:** `curl -sIL -A "Mozilla/5.0" <url>`.
- **Suggested fix:** Open the four blocked links by hand in a browser to confirm they load and support the fact. Replace the `?p=` links with their full article URLs.

### 6. LOW (needs a real device): The headless renderer crashed during long runs

- **Where:** the story scenes (`StoryScene` with 1080p `.mp4`) after a long hall session.
- **What happens:** 4 of about 12 headless runs crashed the page ("Page crashed" / "Target closed"), always while the first or second story scene loaded after an awakening. Shorter runs that went straight to one animal never crashed. This may be a SwiftShader memory limit rather than an app bug. It is still worth a memory check on a mid-range laptop and a phone.
- **How to reproduce:** In one session, wake the tiger, play its story, go back, then open another story. Watch memory in DevTools → Performance monitor.
- **Suggested fix:** Profile memory. Check that `keepOnly` releases videos when a story closes, that the hall's WebGL resources are not duplicated, and consider lower-bitrate videos in light mode.

### 7. LOW: Mobile decision screen: the prompt sits directly on the illustration

- **Where:** `src/room/DecisionCards.tsx` and `room.css` at 390x844.
- **What happens:** The season label and prompt ("The people want a road up the mountain.") have no backdrop, so they overlap bright parts of the image (flowers, the cub's head). They are readable but low-contrast (`08-leopard-choice-1-m.png`, `08-leopard-choice-7-m.png`).
- **How to reproduce:** Open the leopard story at 390x844 and reach a choice.
- **Suggested fix:** Add a soft deep-indigo (`#0f1136`) gradient behind the prompt on narrow screens, as the captions already have.

### 8. LOW (rule compliance): The `.glb` models are not Draco-compressed

- **Where:** `public/models/*.glb`.
- **What happens:** None of the 4 files contains `KHR_draco_mesh_compression`. The 3D rules require Draco. Sizes are under 3 MB (snow leopard 1.8 MB, the others ≤ 230 KB).
- **How to reproduce:** `LC_ALL=C grep -c KHR_draco_mesh_compression public/models/*.glb` prints 0 for each.
- **Suggested fix:** Run `gltf-transform draco` on each file, then check that `useGLTF` can decode them (drei loads the Draco decoder by default).

### 9. INFO

- **Lint:** `npm run lint` reports 8 warnings and 0 errors, from React Compiler immutability rules (uniforms changed inside `useFrame`). They are harmless at runtime.
- **Bundle size:** the production JS is one 1.44 MB chunk (402 KB gzipped). The story and room code could be lazy-loaded.
- **Dev-only text in the bundle:** the strings "TODO source" and the Russian `animals.json` texts are in the bundle but never rendered in production with the default language.
- **Unit test gap:** `storyAssets` / `animalStories` have no test that every animal scene's `.webp` and `.mp4` exist. All 18 files exist today.

## Screenshots (`qa-screens/`)

`-m` = 390x844 mobile, `-d` = 1280x800 desktop.

- **Opening:** `01-opening-title`, `01b-opening-walk`, `02-opening-doors`.
- **Hall:**
  - `03-hall-entrance`.
  - `04-hall-*`: each stop, named after the button label (see finding 1).
  - `05-awake-*`: each animal's panel after waking.
  - `11-wake-button-wrong-case`, `12-seal-opened-by-glass-click`.
- **Animal stories:**
  - `06-story-<animal>-<n>`: scenes. The extra `06-story-turan-tiger-3…5-d` files come from the crashed runs in finding 6.
  - `07-story-<animal>-facts`: the facts card.
- **Leopard:** `08-leopard-*` (prologue and reactions), `08-leopard-choice-*` (the four decisions), `09-leopard-ending`.
