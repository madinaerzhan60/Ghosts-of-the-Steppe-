# Requirements Document

## Introduction

The Tiger Room is the Turan tiger's story room. After the tiger has awakened in the hall, the "Hear his story" button in the awake panel opens the room and replaces the current "His story is coming soon." note. The room is a night tugai forest on the Ili river. The tiger is a fire-orange particle ghost. The visitor reads a four-beat first-person story as subtitles, presses Continue after each beat (or Skips), and then reaches a facts screen with three dated, sourced facts and two buttons: "Keep him here" and "Back to the hall".

The room reuses the structure of the snow leopard room (`src/room/`: `roomFlow.ts` reducer pattern, `DecisionRoom.tsx` as director, `RoomScene.tsx`, `LeopardLine.tsx` subtitles, `room.css` Continue and Skip buttons, `storyLive.ts` live targets) where it fits. Integration points: `src/awaken/AwakePanel.tsx` (the "Hear his story" button, currently calling `setNote('His story is coming soon.')`) and `src/App.tsx` (`roomOpen` state and `<DecisionRoom onExit>` mount). The room follows the workspace steering rules in `.kiro/steering/look.md`, `three.md` and `facts.md`.

### Source gaps that block display

`facts.md` forbids showing a fact without a source URL and forbids inventing numbers, dates or quotes. The turan-tiger entry in `src/content/animals.json` currently holds three sourced facts (1948, 2018, 2026). The story lines below state facts that are not yet backed by a sourced entry. Each such line MUST NOT be shown until a sourced entry exists (see Requirement 8).

| Story line | Status |
|---|---|
| "The last of us was killed in 1948." | Backed by the 1948 fact (official data, Kazakhstan). Wording must stay within "in Kazakhstan, official data". |
| "For seventy years, there was silence." | Derived from the 1948 and 2026 facts. Needs a sourced entry or a sourced "70 years" reading. |
| "In 2026, a tigress walked free here — the first in seventy years." | Backed by the 2026 fact (released into the wild). The word "walked free here" and the location (Ili) need to match the source. |
| "Her name is Umit." | Backed by the 2026 fact (tigress Umit). |
| "It means hope." | No source. Blocked. |
| "I lived here, in the tugai along the Ili, and on the shore of Balkhash." | No source. Blocked. |
| "People cut my forests and hunted me, and the animals I ate." | No source. Blocked. |
| "Then people made this land a reserve and planted the forest again." | The reserve (2018, Ile-Balkhash) is sourced. "Planted the forest again" has no source. Blocked. |
| "I smell the river. I'm home." and "Maybe I am coming home." | First-person feeling, not a factual claim. No source needed. |

## Glossary

- **Tiger_Room**: The Turan tiger story room, a React Three Fiber scene plus its subtitle and button overlay.
- **Awake_Panel**: The hall panel in `src/awaken/AwakePanel.tsx` shown after an animal has awakened.
- **Story_Flow**: The reducer-driven state machine that moves the visitor through the Tiger_Room phases.
- **Beat**: One numbered part of the story (beats 1 to 4), made of one or more subtitle lines.
- **Subtitle_Line**: One line of first-person text shown on screen in the tiger's color.
- **Continue_Control**: The button shown after the last Subtitle_Line of a Beat that moves to the next phase.
- **Skip_Control**: The button that jumps from the current Beat to the Facts_Screen.
- **Facts_Screen**: The final screen with three dated facts, their source links, and the two buttons.
- **Fact**: An entry in the `facts` array of the turan-tiger record in `src/content/animals.json`, with `year`, `text.en` and `source`.
- **Tiger_Ghost**: The Turan tiger as a particle ghost in its own color (`#ff8a3d` from `animals.json` `"color"`).
- **Umit_Light**: The second warm light in Beat 4 that stands for the tigress Umit.
- **Palette**: The colors exported by `src/theme/palette.ts`.
- **Light_Mode**: The `LIGHT_MODE` flag in `src/config/quality.ts`.
- **Fund_URL**: The `fund.url` value of the turan-tiger record in `animals.json`.
- **Hall**: The museum hall scene the visitor returns to.
- **Remembered_State**: The animal state in which the animal is a glowing particle ghost in its own color.

## Requirements

### Requirement 1: Open the room from the hall

**User Story:** As a visitor, I want the "Hear his story" button to take me into the tiger's room, so that I can hear his story after he awakens.

#### Acceptance Criteria

1. WHEN the visitor activates "Hear his story" in the Awake_Panel for the turan-tiger, THE Awake_Panel SHALL open the Tiger_Room.
2. THE Awake_Panel SHALL NOT display the text "His story is coming soon." for the turan-tiger.
3. WHEN the Tiger_Room opens, THE Tiger_Room SHALL fade the scene in over at least 1.5 seconds.
4. WHEN the Tiger_Room opens, THE Story_Flow SHALL start at Beat 1.
5. WHILE the Tiger_Room is open, THE Hall walking input SHALL stay locked.
6. THE Tiger_Room SHALL be mounted from `src/App.tsx` in the same way as the snow leopard room, through an `onExit` callback.

### Requirement 2: Story beats run in order

**User Story:** As a visitor, I want the story to unfold beat by beat in a fixed order, so that I understand how the tiger was lost and is returning.

#### Acceptance Criteria

1. THE Story_Flow SHALL define the phases `beat1`, `beat2`, `beat3`, `beat4` and `facts`, in that order.
2. WHEN the Tiger_Room opens, THE Story_Flow SHALL start in phase `beat1`.
3. WHEN the visitor activates the Continue_Control during `beatN` with N from 1 to 3, THE Story_Flow SHALL move to `beat(N+1)`.
4. WHEN the visitor activates the Continue_Control during `beat4`, THE Story_Flow SHALL move to `facts`.
5. WHILE the phase is `facts`, THE Story_Flow SHALL ignore Continue actions.
6. FOR ALL sequences of Continue actions applied from the initial state, THE Story_Flow SHALL visit the phases in the order `beat1`, `beat2`, `beat3`, `beat4`, `facts` with no phase repeated and none omitted.
7. WHEN the visitor chooses to restart from the Facts_Screen, THE Story_Flow SHALL return to `beat1`.

### Requirement 3: Subtitles and the Continue control

**User Story:** As a visitor with sound off, I want every story line as a subtitle and a clear Continue button, so that I can read at my own pace.

#### Acceptance Criteria

1. WHILE a Beat is active, THE Tiger_Room SHALL show that Beat's Subtitle_Lines in English, tinted with the tiger's color read from `animals.json`.
2. THE Tiger_Room SHALL show Subtitle_Lines regardless of the sound setting.
3. WHEN a Beat has more than one Subtitle_Line, THE Tiger_Room SHALL reveal the lines one after another with a fade of at least 1 second per line.
4. WHEN the last Subtitle_Line of a Beat has started to appear, THE Tiger_Room SHALL show the Continue_Control within 3 seconds.
5. WHEN the Continue_Control appears, THE Tiger_Room SHALL move keyboard focus to the Continue_Control.
6. WHEN a Beat ends, THE Tiger_Room SHALL fade the Subtitle_Lines out over at least 1 second before the next Beat's lines appear.
7. THE Tiger_Room SHALL carry all information conveyed by audio in the subtitles as well.
8. THE Tiger_Room SHALL render Subtitle_Lines in the Forum font and the Continue_Control and Skip_Control in the Golos Text font.

### Requirement 4: Skip never skips the facts screen

**User Story:** As a visitor in a hurry, I want to skip the story, so that I can get to the facts without watching every beat.

#### Acceptance Criteria

1. WHILE the phase is `beat1`, `beat2`, `beat3` or `beat4`, THE Tiger_Room SHALL show the Skip_Control.
2. WHEN the visitor activates the Skip_Control during a Beat, THE Story_Flow SHALL move directly to `facts`.
3. THE Story_Flow SHALL provide no transition that leaves the Tiger_Room from a Beat without passing through `facts`.
4. WHILE the phase is `facts`, THE Tiger_Room SHALL hide the Skip_Control.
5. FOR ALL sequences of Continue and Skip actions, THE Story_Flow SHALL pass through phase `facts` before any exit to the Hall that comes from the story path.
6. IF the visitor presses Escape during a Beat, THEN THE Tiger_Room SHALL move to `facts` and SHALL NOT exit to the Hall.

### Requirement 5: The tugai forest world

**User Story:** As a visitor, I want a dreamy night forest by the Ili river, so that the story feels like a real place.

#### Acceptance Criteria

1. THE Tiger_Room SHALL render a night tugai forest with tall reeds and turanga poplars as dark silhouettes.
2. THE Tiger_Room SHALL render a river that reflects a large moon.
3. THE Tiger_Room SHALL render warm fireflies drifting over the river and the reeds.
4. THE Tiger_Room SHALL take every scene color from the Palette, except the tiger's own color, which comes from `animals.json`.
5. THE Tiger_Room SHALL keep the scene background at the Palette `background` color and SHALL NOT render any pure black or grey surface.
6. THE Tiger_Room SHALL use only procedural geometry, particles and shaders for the forest, river, moon and fireflies, apart from the existing `public/models/tiger.glb`.
7. THE Tiger_Room SHALL keep the exposure high enough that the silhouettes, river and moon are distinguishable on a laptop screen.
8. THE Tiger_Room SHALL be implemented as React Three Fiber components, one component per file.

### Requirement 6: The tiger ghost and the story's scenes

**User Story:** As a visitor, I want the scene to change with each beat, so that I can see the loss and the return, not only read them.

#### Acceptance Criteria

1. THE Tiger_Room SHALL render the Tiger_Ghost as a particle ghost in the color `#ff8a3d` read from `animals.json`.
2. THE Tiger_Ghost SHALL be built from the points of `public/models/tiger.glb`.
3. WHEN Beat 1 is active, THE Tiger_Room SHALL show the full forest with the Tiger_Ghost standing at the river's edge.
4. WHEN Beat 2 begins, THE Tiger_Room SHALL remove the trees one by one, each fading out over at least 1.5 seconds, until the shore is empty.
5. WHILE Beat 2 is active, THE Tiger_Ghost SHALL walk slowly along the empty shore.
6. WHEN Beat 3 begins, THE Tiger_Room SHALL grow young trees along the river one by one, each growing over at least 2 seconds.
7. WHEN Beat 4 begins, THE Tiger_Room SHALL fade in the Umit_Light in the distance and move it toward the river.
8. THE Umit_Light SHALL use a warm color from the Palette or the tiger's own color, and SHALL NOT introduce a new color.
9. THE Tiger_Room SHALL change the camera only with slow, continuous moves and SHALL use no jump scares: no sudden loud sound, no flash, no abrupt camera move.
10. WHEN the visitor reaches the Facts_Screen, THE Tiger_Room SHALL keep the final forest image behind the facts and SHALL fade the story lines out.

### Requirement 7: Story text content

**User Story:** As the author, I want the story lines kept as data, so that every line can be reviewed against its source.

#### Acceptance Criteria

1. THE Tiger_Room SHALL hold all story lines as English text in a single content file under `src/content/` or `src/room/`.
2. THE content file SHALL give each Subtitle_Line a `kind` of either `feeling` or `fact`.
3. THE content file SHALL give each Subtitle_Line of kind `fact` a `sourceFactYear` or `source` URL that points to a Fact in `animals.json`.
4. WHERE a Russian line is provided, THE Tiger_Room SHALL show it only when the visitor's language is Russian, and SHALL show English otherwise.
5. THE Tiger_Room SHALL use the following text for the beats, subject to Requirement 8:
   - Beat 1: "I smell the river. I'm home." and "I lived here, in the tugai along the Ili, and on the shore of Balkhash."
   - Beat 2: "People cut my forests and hunted me, and the animals I ate." and "The last of us was killed in 1948. For seventy years, there was silence."
   - Beat 3: "Then people made this land a reserve and planted the forest again."
   - Beat 4: "In 2026, a tigress walked free here — the first in seventy years.", "Her name is Umit. It means hope." and "Maybe I am coming home."

### Requirement 8: Every fact has a source

**User Story:** As a visitor, I want to trust what I read, so that every claim comes with a source I can open.

#### Acceptance Criteria

1. THE Tiger_Room SHALL show a Subtitle_Line of kind `fact` only IF a Fact or a sourced entry in the turan-tiger record in `animals.json` backs it with a non-empty `source` URL.
2. IF a Subtitle_Line of kind `fact` has no backing sourced entry, THEN THE Tiger_Room SHALL omit that line from the Beat.
3. IF all Subtitle_Lines of a Beat are omitted, THEN THE Story_Flow SHALL skip that Beat.
4. THE Tiger_Room SHALL show every number, date and name only as it appears in a sourced entry of `animals.json`.
5. THE turan-tiger record SHALL receive a sourced entry for each blocked line listed in "Source gaps that block display" before that line is shown.
6. WHILE a sourced entry for the lines "It means hope.", "I lived here, in the tugai along the Ili, and on the shore of Balkhash.", "People cut my forests and hunted me, and the animals I ate." or "planted the forest again" is missing, THE Tiger_Room SHALL omit the corresponding line or the corresponding clause.
7. THE Tiger_Room SHALL NOT invent a quote, number or date that is not in `animals.json`.
8. FOR ALL Facts shown in the Tiger_Room, THE Tiger_Room SHALL have a non-empty `source` that is a valid `https` URL.

### Requirement 9: The facts screen

**User Story:** As a visitor, I want a closing screen with the real facts and their sources, so that I can check what I heard and act on it.

#### Acceptance Criteria

1. WHEN the phase becomes `facts`, THE Tiger_Room SHALL show the Facts_Screen with exactly three dated Facts from the turan-tiger record in `animals.json`.
2. THE Facts_Screen SHALL show each Fact's `year`, its English `text` and a link to its `source`.
3. THE Facts_Screen SHALL open each source link in a new tab with `rel="noopener noreferrer"`.
4. THE Facts_Screen SHALL show the three Facts in ascending order of `year`.
5. IF a Fact in `animals.json` has no `source`, THEN THE Facts_Screen SHALL omit that Fact.
6. IF fewer than three sourced Facts exist, THEN THE Facts_Screen SHALL show only the sourced Facts and SHALL NOT show a placeholder in production builds.
7. THE Facts_Screen SHALL show a button labeled "Keep him here" and a button labeled "Back to the hall".
8. WHEN the Facts_Screen appears, THE Tiger_Room SHALL move keyboard focus to the first button.
9. THE Facts_Screen SHALL tint its title, fact years and buttons with the tiger's color read from `animals.json`.

### Requirement 10: Keep him here

**User Story:** As a visitor, I want to support the real tiger program, so that I can help keep him here.

#### Acceptance Criteria

1. WHEN the visitor activates "Keep him here", THE Tiger_Room SHALL open the Fund_URL from the turan-tiger record in a new tab with `rel="noopener noreferrer"`.
2. WHEN the visitor activates "Keep him here", THE Tiger_Room SHALL stay on the Facts_Screen.
3. IF the turan-tiger record has no `fund.url`, THEN THE Facts_Screen SHALL hide the "Keep him here" button.

### Requirement 11: Return to the hall

**User Story:** As a visitor, I want to go back to the hall with the tiger still glowing, so that his awakening is not lost.

#### Acceptance Criteria

1. WHEN the visitor activates "Back to the hall", THE Tiger_Room SHALL fade out over at least 1 second and call `onExit`.
2. WHEN the Hall is shown again after the Tiger_Room, THE Tiger_Ghost SHALL be glowing in its own color in the Remembered_State.
3. THE Tiger_Room SHALL leave the tiger's saved state unchanged by opening, playing, skipping or leaving the room.
4. WHEN the visitor returns to the Hall, THE Hall walking input SHALL be unlocked.
5. WHEN the visitor returns to the Hall, THE Awake_Panel SHALL offer "Hear his story" again.

### Requirement 12: Performance and light mode

**User Story:** As a visitor on a mid-range laptop or weak device, I want the room to run smoothly, so that the story is not interrupted.

#### Acceptance Criteria

1. WHILE the Tiger_Room is open on a mid-range laptop, THE Tiger_Room SHALL render at an average of at least 60 frames per second.
2. THE Tiger_Ghost SHALL use at most 20,000 points.
3. THE Tiger_Room SHALL read all particle counts from `src/config/quality.ts`.
4. WHILE Light_Mode is on, THE Tiger_Room SHALL use fewer particles for the Tiger_Ghost, fireflies, reeds and mist than in normal mode.
5. WHILE Light_Mode is on, THE Tiger_Room SHALL disable glass transmission.
6. WHILE Light_Mode is on, THE Tiger_Room SHALL render at a device pixel ratio of 1.
7. WHILE the visitor's system requests reduced motion, THE Tiger_Room SHALL slow drifting motion and omit camera sway.
8. WHEN the Tiger_Room closes, THE Tiger_Room SHALL dispose its geometries, materials and textures.

### Requirement 13: Assets and credits

**User Story:** As the maintainer, I want every asset credited, so that licensing stays clean.

#### Acceptance Criteria

1. THE Tiger_Room SHALL reuse `public/models/tiger.glb` and add no new model, sound or font that lacks a `CREDITS.md` entry.
2. WHERE the Tiger_Room adds an asset, THE maintainer SHALL list it in `CREDITS.md` with its author and license before the asset is committed.
3. WHERE a new `.glb` model is added, THE model SHALL be Draco-compressed, at most 3 MB, and stored in `public/models`.
4. THE Tiger_Room SHALL use the existing fonts Forum, Golos Text and PT Mono only.

### Requirement 14: Accessibility

**User Story:** As a visitor using a keyboard or a screen reader, I want to move through the room without a mouse, so that the story is available to me.

#### Acceptance Criteria

1. THE Tiger_Room SHALL make the Continue_Control, Skip_Control and both Facts_Screen buttons reachable and operable by keyboard.
2. THE Tiger_Room SHALL expose the Subtitle_Lines to assistive technology through a live region.
3. THE Facts_Screen SHALL expose its container as a dialog with an accessible label.
4. THE Tiger_Room SHALL show all text in a color with enough contrast on the Palette background to be readable.

### Requirement 15: Required automated tests

**User Story:** As a developer, I want automated tests for the story rules, so that regressions in order, skipping and sourcing are caught.

#### Acceptance Criteria

1. THE project SHALL include a test showing that, for all sequences of Continue actions from the initial state, the Story_Flow visits `beat1`, `beat2`, `beat3`, `beat4`, `facts` in order.
2. THE project SHALL include a test showing that, for all sequences of Continue and Skip actions, the Story_Flow reaches `facts` before the story path can exit, and that Skip from any Beat leads to `facts` and never past it.
3. THE project SHALL include a test showing that every Fact shown by the Facts_Screen has a non-empty `https` `source` URL taken from the turan-tiger record in `animals.json`.
4. THE project SHALL include a test showing that no Subtitle_Line of kind `fact` is rendered without a backing sourced entry.
5. THE project SHALL include a test showing that the Facts_Screen lists the Facts in ascending order of `year`.
6. THE project SHALL include a test showing that the "Keep him here" button targets the `fund.url` of the turan-tiger record.
7. THE project SHALL include a test showing that every particle count for the Tiger_Room is at most 20,000 and is lower in Light_Mode than in normal mode.
8. THE project SHALL include a test showing that the Awake_Panel opens the Tiger_Room from "Hear his story" and no longer shows "His story is coming soon."
