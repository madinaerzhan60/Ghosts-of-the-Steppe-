# Requirements Document

## Introduction

Two changes make the museum personal and physical.

1. **Personal name.** After Üki's three welcome lines at the doors, Üki asks "Who comes to wake them?". The visitor types a name or stays nameless. Üki and the animals then use the name.
2. **Hold to wake.** A click or tap on a case no longer wakes the animal. The visitor presses and holds the glass (mouse, touch, or Space/Enter) until the cracks complete, about 1.6 seconds. Releasing early heals the cracks and the statue stays stone.

Both ideas come from `DESIGN_REFERENCE.md` section 3 ("Make it personal", "Commit with your body"). We copy the pattern only: no wording, layout or assets from the reference sites.

All user-facing text is English only. The feature follows `.kiro/steering/look.md`, `three.md` and `facts.md`.

Integration points: `src/guide/useWelcomeDialogue.ts` (welcome lines, stage `speak` to `fly`), `src/content/script.en.json` (Üki's lines), `src/content/animals.json` (`wakeLine`), `src/content/loadAnimals.ts` (`loadWakeLine`), `src/awaken/wake.ts`, `src/awaken/WakeButton.tsx`, `src/awaken/caseProgress.ts`, `src/awaken/timeline.ts`, `src/scene/DisplayCase.tsx` (`onClick`), `src/walk/walkInput.ts` (Space/Enter handling), `src/audio/ambience.ts`.

### Content gaps (nothing is invented)

| Item | Status |
|---|---|
| "Who comes to wake them?", "Follow me, {name}.", "Press and hold the glass", button labels "Enter" and "Stay nameless" | Wording given by the product owner. These are UI/guide lines, not facts, so no source is needed. |
| Snow leopard `wakeLine`: "{name}... you came for me." | Given by the product owner. |
| `wakeLine` of the other five animals | Still `TODO:` placeholders in `animals.json`. They stay hidden from visitors (existing `loadWakeLine` rule) until the owner supplies text. This feature does not write them. |
| The existing case line "Touch the glass to remember it." and the doors line "Touch the glass, and they will remember." | Say "touch", which no longer matches the interaction. Wording change needs the owner's approval (see Open questions). |

## Glossary

- **Visitor_Name**: The sanitized name for this visit, or `null` when the visitor stayed nameless.
- **Name_Prompt**: The overlay at the doors with the text field, "Enter" and "Stay nameless".
- **Sanitizer**: The pure function `sanitizeName(raw)` that turns raw input into a Visitor_Name or `null`.
- **Name_Template**: A string that may contain the placeholder `{name}`.
- **Hold_Progress**: A number from 0 to 1 per case. 0 is intact glass, 1 is fully cracked.
- **Hold_Gesture**: Pointer down on a case (mouse or touch), or Space/Enter held while a case is in front of the visitor.
- **Hold_Duration**: 1.6 seconds of continuous holding from 0 to 1.
- **Heal_Rate**: 1.25 per second, so a fully cracked case heals in 0.8 seconds.
- **Hold_Hint**: The text "Press and hold the glass".
- **Case**: A display case in the hall, as in `src/scene/layout.ts`.
- **Awaken**: `startAwake` is called for the case and the existing wake timeline plays.

## Requirements

### Requirement 1: Ask the visitor's name at the doors

**User Story:** As a visitor, I want Üki to ask who I am, so that the museum feels like it is speaking to me.

#### Acceptance Criteria

1. WHEN the visitor advances past the last welcome line, THE Name_Prompt SHALL appear and Üki SHALL show the line "Who comes to wake them?" before the stage moves to `fly`.
2. THE Name_Prompt SHALL contain one text input, one button labelled "Enter" and one button labelled "Stay nameless".
3. THE text input SHALL use the Forum font and a glowing underline in Üki's ice-blue (`#bfe3ec`), taken from `src/theme/palette.ts`. No new colors.
4. THE text input SHALL have `maxLength` 20, an accessible label "Your name", `autocomplete="off"` and autofocus when the prompt opens.
5. WHEN the visitor presses "Enter" or the Enter key in the field, THE Name_Prompt SHALL store the Sanitizer result and continue to `fly`.
6. WHEN the Sanitizer result is `null` (empty after sanitizing), THE Name_Prompt SHALL treat the submit as "Stay nameless".
7. WHEN the visitor presses "Stay nameless", THE Name_Prompt SHALL store no name and continue to `fly`.
8. WHILE the Name_Prompt is open, THE walk input (scroll, Space, Next, click-to-advance) SHALL NOT advance the stage, and typing in the field SHALL NOT trigger any hall shortcut.
9. THE Name_Prompt SHALL fade in and out over at least 0.6 seconds, with no sudden movement or sound.
10. THE Name_Prompt SHALL be readable with sound off, and the prompt line SHALL also appear as a subtitle.

### Requirement 2: Sanitize and store the name

**User Story:** As a visitor, I want my name kept safe and simple, so that nothing odd appears on screen.

#### Acceptance Criteria

1. THE Sanitizer SHALL remove HTML tags and the characters `<`, `>` and `&`, remove control characters, collapse runs of whitespace to one space, and trim.
2. THE Sanitizer SHALL cut the result to at most 20 characters, counting Unicode code points (not UTF-16 units), and trim again after cutting.
3. THE Sanitizer SHALL return `null` for non-string input and for an empty result.
4. THE Sanitizer SHALL keep letters of any script, digits, spaces, hyphens and apostrophes, so names such as "Aigerim", "Анна-Мария" and "O'Neil" survive.
5. THE Sanitizer SHALL be idempotent: `sanitizeName(sanitizeName(x))` equals `sanitizeName(x)`.
6. THE app SHALL render the name only as React text, never through `innerHTML`, and never write it to a canvas texture without the Sanitizer result.
7. THE name store SHALL write to `localStorage` key `ghosts.visitorName` inside `try/catch`, and read from it inside `try/catch`. IF `localStorage` throws (private mode, quota, disabled), THEN THE store SHALL keep the name in memory for the visit and show no error.
8. WHEN a stored value is read, THE store SHALL run it through the Sanitizer again, because storage is untrusted.
9. WHEN the visitor chooses "Stay nameless", THE store SHALL remove the stored key (in `try/catch`) so an earlier name is not used.
10. THE name SHALL NOT be sent over the network or logged.
11. IF a name was stored on an earlier visit, THEN THE Name_Prompt SHALL pre-fill the field with it. The visitor still has to press "Enter" or "Stay nameless".

### Requirement 3: Üki uses the name

**User Story:** As a visitor, I want Üki to call me by name, so that the guide feels personal.

#### Acceptance Criteria

1. WHEN a name is set, Üki's line after the prompt SHALL read "Follow me, {name}." with the name filled in.
2. WHEN no name is set, that line SHALL read "Follow me."
3. THE app SHALL fill Name_Templates with one function `fillName(template, name)`.
4. THE script file `script.en.json` SHALL hold the prompt line and the follow line as Name_Templates, not hard-coded strings in components.

### Requirement 4: Animals use the name

**User Story:** As a visitor, I want the awakened animal to speak to me, so that waking it feels like a meeting.

#### Acceptance Criteria

1. THE `wakeLine.en` of an animal MAY contain `{name}`. `wake.ts` SHALL pass the line through `fillName` with the current Visitor_Name when the awakening starts.
2. THE snow leopard `wakeLine.en` SHALL be "{name}... you came for me."
3. WHEN a name is set, THE snow leopard line SHALL read, for example, "Aigerim... you came for me."
4. WHEN no name is set, THE snow leopard line SHALL read "You came for me."
5. THE `fillName` function SHALL, when the name is `null`, remove the placeholder together with the punctuation and spaces around it that only existed to introduce the name, and capitalize the first letter of the sentence if the removal changed it. Rules, applied in this order:
   1. `", {name}"` (comma before the placeholder) is removed: "Follow me, {name}." gives "Follow me."
   2. `"{name}"` followed by `...`, `…`, `,`, `:`, `!`, `?` or `.` and spaces is removed from the start of the text: "{name}... you came for me." gives "you came for me.", then capitalized to "You came for me."
   3. Any other `{name}` is removed and the doubled spaces are collapsed.
6. THE `fillName` function SHALL replace every `{name}` in one pass, and SHALL NOT treat `$` sequences or a name containing `{name}` as patterns.
7. WHEN the filled line is empty after removal, THE animal SHALL show no wake line, as for a `TODO` line today.
8. THE `TODO:` placeholders of the other five animals SHALL stay hidden from visitors as today. THE spec SHALL NOT invent their text.
9. THE wake line SHALL keep the animal's own color and subtitles-always-on behavior.
10. THE visitor name MAY also appear on a card or plaque later (DESIGN_REFERENCE.md section 3), but that is out of scope here.

### Requirement 5: Hold to wake

**User Story:** As a visitor, I want to press and hold the glass until it cracks open, so that waking an animal feels like an effort I chose.

#### Acceptance Criteria

1. THE Case SHALL NOT awaken on a plain click, tap or single key press.
2. WHILE a Hold_Gesture is active on a stone Case, THE Hold_Progress of that Case SHALL rise at 1 / 1.6 per second.
3. WHEN Hold_Progress reaches 1 while the Hold_Gesture is still active, THE app SHALL Awaken the Case exactly once.
4. WHEN the Hold_Gesture ends before Hold_Progress reaches 1, THE Hold_Progress SHALL fall back to 0 at 1.25 per second, THE Case SHALL stay in phase `stone`, and `startAwake` SHALL NOT be called.
5. THE Hold_Progress SHALL always stay between 0 and 1 inclusive, for any time step, including zero, very large and negative values (negative steps are treated as 0).
6. THE crack lines on the glass SHALL be drawn from Hold_Progress, so they grow while holding and shrink while healing, smoothly, with no flash.
7. WHEN the Hold_Gesture is pointer based, THE hold SHALL be cancelled (as a release) on pointer up, pointer cancel, pointer leaving the Case, and window blur.
8. WHEN the Hold_Gesture is keyboard based, THE hold SHALL start on keydown of Space or Enter on the focused wake control, ignore auto-repeat events, and end on keyup or blur.
9. THE hold SHALL work with touch: touch-drag to scroll SHALL cancel the hold, and the page SHALL NOT select text or open a context menu during the hold (`touch-action` and `user-select` handled).
10. WHILE one Case is being held, THE other Cases SHALL ignore Hold_Gestures. A second pointer SHALL NOT start a second hold.
11. WHILE any awakening or visit is active (`awake.active !== null`), THE app SHALL ignore Hold_Gestures, as clicks are ignored today.
12. THE hold SHALL only apply to stone Cases. For a Case already awake (`ghost`), a click or tap SHALL still visit it as today, and the "Visit" button keeps its single-press behavior.
13. WHEN Hold_Progress reaches 1, THE wake timeline SHALL start from the finished cracks: the 1-second crack step of `timeline.ts` is removed, and the order after the camera glide becomes glass fade, shatter, gather. The cracks SHALL NOT replay or jump.
14. THE hold step SHALL be driven by frame delta time clamped to at most 0.1 seconds, so a slow frame cannot skip the hold.

### Requirement 6: Hold feedback, hint and sound

**User Story:** As a visitor, I want clear feedback while I hold, so that I know it is working and how to do it.

#### Acceptance Criteria

1. WHEN the visitor is in the hall and no Case has been awakened yet, THE hall SHALL show the Hold_Hint "Press and hold the glass" when a stone Case is within the existing near distance. It SHALL fade in and out slowly.
2. THE Hold_Hint SHALL hide while a hold is active, and SHALL stop showing after the visitor has completed one wake (it is learned).
3. THE Hold_Hint SHALL use Golos Text or PT Mono, the palette, and an `aria-live="polite"` region. It SHALL be a subtitle-style text, so it works with sound off.
4. WHEN sound is on, WHILE holding, THE app SHALL play a soft rising tone whose pitch and volume follow Hold_Progress. The tone SHALL start and end with a fade of at least 0.15 seconds.
5. WHEN the hold is released early, THE tone SHALL fade out within 0.3 seconds and no other sound SHALL play.
6. WHEN sound is off or muted, THE app SHALL play nothing. The cracks and the hint carry the whole meaning (nothing is conveyed by audio alone).
7. THE Case's light on the floor MAY brighten slightly with Hold_Progress, in the animal's own color. No flashes.
8. THE keyboard wake control (`WakeButton`) SHALL be labelled so a screen reader hears "Hold Space or Enter to awaken: {animal}". While holding, an `aria-valuenow`-style progress SHALL be exposed (`role="progressbar"`, 0 to 100), updated at most 5 times per second.
9. IF the visitor has `prefers-reduced-motion`, THEN THE cracks SHALL still grow with Hold_Progress, but the camera shake or pulse effects (if any) SHALL be off.

### Requirement 7: Compatibility with existing flow

#### Acceptance Criteria

1. THE existing guards SHALL stay: wake is ignored while another awakening runs, a `waking` Case is not re-triggered, and a Case never goes from stone to ghost without waking.
2. THE walk input SHALL NOT treat a held Space or Enter on the wake control as a page-advance (`walkInput.ts` already skips focused controls; the hold control SHALL use that path).
3. WHERE `LIGHT_MODE` is on, THE crack rendering SHALL use the cheaper path of the existing awakening and add no particles.
4. THE feature SHALL add no new asset, font, sound file or color. The rising tone is synthesized with Web Audio like `playCreak`. No `CREDITS.md` entry is needed unless a file is added.
5. THE copy "Touch the glass, and they will remember." (`welcome[2]`) and "Touch the glass to remember it." (`case`) SHALL be updated to say "Press and hold" once the owner approves the wording.

### Requirement 8: Tests

#### Acceptance Criteria

1. THE test suite SHALL cover `sanitizeName`: tags removed, `<script>` content handling, `<`, `>`, `&` removed, control characters removed, whitespace collapsed and trimmed, 20 code point cap (including an emoji or surrogate pair at the cut), empty and non-string input gives `null`, unicode names survive, idempotence.
2. THE test suite SHALL cover `fillName`: with name, without name (all three rule cases), several placeholders, `$&` and `{name}` inside the name, no placeholder, the snow leopard line, and an empty result.
3. THE test suite SHALL cover the name store with a throwing `localStorage` (get, set and remove all throw) and with a tampered stored value.
4. THE test suite SHALL cover the hold model:
   1. Progress never goes above 1 or below 0 for any sequence of steps, including 0, negative, `NaN`, huge, and the clamp of dt.
   2. Holding for 1.6 seconds in total completes; holding for 1.59 does not.
   3. Releasing at any time before completion never wakes: for every release moment from 0 to 1.59 seconds, the final phase is `stone` and `startAwake` was not called, and progress returns to 0.
   4. Completion fires once even if the hold continues.
   5. A second hold after a healed one starts from the current (healing) progress, not from 1.
   6. Auto-repeat keydown events do not restart or double count.
5. THE test suite SHALL keep the existing `tests/awaken.test.ts` property tests passing after the timeline change, with the crack step removed (R5.13).
6. THE tests SHALL be run with `npm test` (node test runner, same style as `tests/*.test.ts`) and be deterministic (no real timers, no real `localStorage`).

## Open questions

1. Update "Touch the glass..." lines (R7.5)? Proposed: "Press and hold the glass, and they will remember." and "This one has turned to stone. Press and hold the glass to remember it."
2. Should the name be remembered across visits (the current proposal, with the field pre-filled), or cleared when the tab closes (`sessionStorage`)? The request says "for the visit" and "localStorage"; we follow it and pre-fill.
3. The wake lines of the five other animals are still TODO. Please supply them (with `{name}` where wanted).
