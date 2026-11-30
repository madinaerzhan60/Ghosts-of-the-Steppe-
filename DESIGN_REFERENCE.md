# Design reference

Studied on 29 Nov 2026 to find principles for Ghosts of the Steppe.
We take ideas and patterns only — no branding, characters, models, copy or assets.

## 1. RSPCA — Animal Futures
https://www.rspca.org.uk/webContent/animalfutures/

**What it is:** "It's 2050..." — five possible futures for animals (Tech-centric, Eco carnage,
Blinkered world, One planet, Animals speak up), shaped by the decisions we make today.

**Visual identity**
- One saturated brand blue (sky + clouds) with a warm orange accent; white condensed display type
  (custom serif/condensed families) and a plain sans for body.
- Low-poly, toy-like 3D: each future is a floating island diorama seen from 3/4 above.
- Clean flat UI on top of 3D: big pill buttons, rounded cards, small icon buttons top-right.

**Story structure**
1. Text-only intro on solid color ("It's 2050...") while assets load — sets stakes in 3 lines.
2. Title over drifting clouds; "Begin your journey" + "Enter without audio".
3. Choose a companion: three trading-style cards (name, animal, personality line, category tag).
4. Lobby: carousel of five world islands, progress "0% completed", Explore button.
5. The companion (bottom-left) talks in a speech bubble: "Tap to continue..."
6. Inside a world: hotspots open short stories; each story has a "this already exists" box with a real
   fact and source (e.g. robot pets study).
7. "Hold to heal this world!" — press-and-hold interaction.
8. Collectible fact cards ("New rewards unlocked — Collect them all!"), share a card, copy link.
9. Ending: "Thanks for helping build a better world" + learn more.

**Interaction & motion**
- Camera flies through clouds between screens; slow, eased transitions.
- Swipe/click card carousel; press-and-hold to commit an action.
- Progress made visible (percent, unlocked cards).

**Tech (observed)** Three.js r167 (3 canvases), Rive animations (.riv), GLB models per world,
a star texture, short MP4 clips, custom webfonts.

## 2. Media.Monks — The Empathy Experiment
https://www.empathyexperiment.com/

**What it is:** three workplace scenarios; your choices "color the conversation".

**Visual identity**
- Soft pastel gradient background (lilac → periwinkle) that shifts color with the mood of the scene.
- Glossy, toy-like 3D characters built from simple primitives (capsules, spheres) in red, yellow,
  blue, green; lots of empty space.
- Typography mix: wide geometric display, a handwritten script word inside titles
  ("What's the name of your *closest* colleague?"), plain sans for body.

**Story structure**
1. Loader counting to 100 inside a hand-drawn circle.
2. 3D typographic title made of objects; cookie choice written in a friendly voice.
3. One-sentence definition of empathy + "How will you respond?" round button.
4. Personalisation: "What's the name of your closest colleague?" — that name is used in every scene.
5. Each scenario opens with a big chapter title card in 3D ("The JOKE"), then cinematic shots:
   wide establishing shot → close-ups / over-the-shoulder POV.
6. Story text in a big rounded bottom sheet; one round black "Next" button; chapter dots on the left.

**Interaction & motion**
- Camera cuts like film; background hue changes per beat.
- One primary action at a time, always in the same place.
- Sound toggle bottom-right.

**Tech (observed)** Three.js r125, single canvas, custom bundle; fonts Manrope + a script + a wide display.

## 3. Principles we adopt (adapted, original)

| Principle | Seen in | Our version |
| --- | --- | --- |
| Make it personal | Empathy (friend's name), RSPCA (companion) | Ask the visitor's name at the doors; Üki and the animals use it; it appears on their card |
| Commit with your body | RSPCA "Hold to heal" | "Hold to wake": press and hold the glass; cracks grow while you hold; let go early and it stays stone |
| Chapter title cards | Empathy "The JOKE" | Each season in the leopard story and each beat of the tiger story opens with a big glowing title in 3D |
| Collect and share | RSPCA cards | Every awakened animal gives a collectible "spirit card": its color, one real fact with source, the visitor's name; download/share |
| Visible progress | RSPCA % completed | Planned: six oil lamps above the far door (not built yet). For now a 2D counter in the hall: "N of 6 spirits kept" |
| Mood = color | Empathy background shifts | Leopard room sky warms with protective choices and cools with harmful ones |
| One action, one place | Empathy round Next button | Keep a single primary button bottom-center; Continue/Skip always in the same spot |
| Facts that "already exist" | RSPCA real-fact boxes | Already ours: every fact has a source link |

## 4. What we will NOT copy
Brand colors, logos, characters (fox/cow/dog, capsule people), 3D models, Rive files, wording,
the five-futures structure, the card layout. Our identity stays: blue-hour Kazakh steppe night,
particle ghosts in each animal's color, Üki the owl, Forum/Golos/PT Mono.
