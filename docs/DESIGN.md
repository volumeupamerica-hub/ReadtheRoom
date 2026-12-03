# Cold Approach: Design Reference

_Last updated: Dec 2, 2026. Renamed to Cold Approach; adds the temperature theme, ask-anytime controls and new endings. Existing canvas mockups predate these changes. Where they differ, this doc and `docs/HANDOFF.md` win._

## Links
| What | Link |
|---|---|
| Design canvas (directions, screens, early art tests) | https://claude.ai/artifact/DJrytNG6ZYCLS81rKJxpuq |
| Pixel character template (live, WebGL) | https://claude.ai/artifact/MhsrJVSJ4qUPdpXyepPici |
| Original game prototype (still the old "Digits" look) | https://claude.ai/artifact/7mJ4VNfFxSqJgDKSt38hv3 |
| Template source code | `reference/character-template.html` in this repo |

---

## 1. Name
**Cold Approach** (replaces Read the Room, Digits, Flirtago).
- Tagline: *Get the number. Don't be weird about it.*
- Wordmark: lowercase `cold / approach.` over two lines, Space Grotesk 700, lime period.

## 2. Visual direction: "Group Chat" (direction B)
We compared three directions: A Riso Zine, B Group Chat, C Sitcom Card. **B was chosen.** The game already plays like a chat log, and the group chat recap on Results (§3.5) leans into it.

**Tokens**
| Token | Value | Use |
|---|---|---|
| bg | `#0E0E12` | App background |
| bg-deep | `#08080B` | Intro and The Moment screens |
| surface | `#1A1A22` | Cards and panels |
| surface-2 | `#23232D` | Her chat bubbles, option buttons |
| reply panel | `#15151B` | Choice tray |
| border | `#2A2A35` / `#2F2F3C` | Dividers, button borders |
| text | `#F2F2F5` | Primary text |
| muted | `#9A9AAB` | Secondary text (meets 4.5:1 contrast on bg) |
| lime (primary) | `#C6F432` | CTAs, progress, "good" tags, brand, good-outcome hero |
| lilac | `#B69CFF` | The player's bubbles, "the ask", AI tag |
| coral | `#FF8A5B` | "Miss" and "creep" tags |

**Temperature theme** (proposed colors; results hero, temperature chip, timeline, share card):

| Temperature | Color |
|---|---|
| Ice Cold | `#6FC8FF` |
| Cool | `#9DB4FF` |
| Warm | `#FF8A5B` |
| Hot | `#FF5C7A` |

Always pair color with the word. Use dark text on all four. Lime stays the brand and CTA color. No live thermometer during play: she is the readout.

- **Type:** Space Grotesk 500/700 for headings and the wordmark; Inter 400/500/600 for UI and body.
- **Shape:** large radii (cards 26px, panels 18–22px, pill buttons and chips). Touch targets are at least 44px.
- **Chat language:** her bubbles are on the left (`surface-2`, tail at bottom left, small avatar dot). The player's bubbles are on the right (lilac, dark text). Narration is centered italic muted text. Body language is a small italic line under her bubble.
- **Actions vs speech:** action options have a dashed border, italic text and an icon.

## 3. Screens (core loop, designed)
Canvas page "Screens". All are 390×844 mobile frames using real Maya content.

1. **Home:** wordmark, settings button, chips (Day N, streak, best score), a "Today's room" hero card with an Enter button, an "All rooms" list styled as chat threads (best score or a New tag), and the AI-voiced reactions toggle.
   - Still to design: states for "already played today" (countdown), first visit, and AI unavailable.
2. **Intro:** near-black background. Lines fade in one at a time: shown lines are bright and upcoming lines are dimmed. Skip intro link. Begin button locked until the last line.
   - Goal line reworded: "Your goal: read her. If the moment's there, ask."
3. **Play:** header shows her name, with no fixed beat count (the player decides when it ends). A quiet **Ask now** and **Head out** row sits under the reply options from beat 1. Scene panel with a body-language pill on top. Chat log. Choices in a bottom "Reply with…" tray. After each pick she plays a **reaction** (§4) before settling into her new mood.
4. **The Moment (the ask):** opens when the player taps Ask now, or is forced after the last beat. Enlarged scene with vignette, ask narration, "No meter. Trust your read." Cards: number, Instagram, blunt, head out (equal weight). No countdown bar unless it reflects a real rule. She holds **thinking** before answering.
4b. **Backup choice** (close-call no only): her reaction stays on screen with two cards, "Instagram instead?" and "Bow out".
5. **Results:** two artboards now: "5 · Results — got the number" and "5b · Results — polite no". In this order:
   1. Hero card: her final line as a bubble, then the outcome, title chip and score out of 100. **Card color follows the temperature**, with temperature and outcome as chips.
   2. **"What [name] told the group chat"** (AI). Replaces "What [name] was thinking". A mini group chat: a header with stacked friend avatars, the group name, members and a timestamp. Her texts are on the right (white bubbles, since this is her phone). Two recurring friends reply on the left with colored name labels. Lowercase texting voice.
      - Good example: "ok so a guy in line at grindhouse let me cut ahead…" / "he also remembered the dentist client??? i gave him my number" → Dee: "if his first text is "hey" you're legally allowed to block him".
      - Bad example: "a guy in line at grindhouse just told me i'm "too pretty to be stressed"" / "ugh. men." → Dee: "sending you a muffin in solidarity".
      - This is the most shareable part of the run, so the share card (still to design) should probably be a crop of it.
   3. **"How you read her" timeline**: each step shows your line, her reaction in italics, a tag (*Hotter*, *Cooler*, *Holding*), and a one-line reason. It marks where the window opened and closed and explains the timing, e.g. "Your window was right after the egg pin. You stayed two beats too long."
   4. One plain-language score line naming the ending and what moved the score. No raw interest.
   5. Buttons: Share result (primary), Try again, Home.
   - **Decision: no interest graph.** Tags are relative, and raw interest numbers are never shown.
   - **Decision: the lowest title "They Told the Group Chat" is renamed "Screenshotted"**, because every run now ends with what she told the group chat.
   - Still to design: clean exit, missed window, left early, both Instagram endings, second no.

**Screens still to design:** onboarding / how to play, pause / quit confirmation, share card, contact book, stats / history, settings.

**Decided:** reading her is the real score; a well-timed exit is a full win.

## 4. Character and scene art: pixel template in WebGL
**Path taken:** flat, ink-and-cel and painterly SVG sketches, then a painterly WebGL filter, then a vector face rig, then procedural pixel art, then **hand-authored pixel template (chosen)**.
- We skip image-generation APIs to avoid cost. Everything is code.
- Style reference: detailed pixel portraits in the vein of Stardew Valley. That's a reference for the style only; we don't copy its characters.

### Rendering
- The whole scene renders at **180 × 100** and is scaled up by a **whole-number factor** with nearest-neighbor scaling (2× is the play-screen size, 362×200 CSS).
- **JS** composes the character into a palette-indexed buffer (one byte per pixel). **WebGL** draws the procedural background, looks up the character's colors from a 64-entry palette texture, and applies mood lighting (cool and slightly desaturated when Closed, golden when Happy).
- The character occupies a **64 × 76 sprite space** at screen offset (58, 24): face from y12 to y41, eyes at y22–26, mouth at y33–36, shoulders from y47.

### Shared template (written once)
- **Base body:** fixed face shapes (`oval`, `round`), ears, neck, shoulders with a crew neckline (tops: `crew`, `sweater`, and `blazer` in `index.html`).
- **Face sprites:** eyes (`open`, `warm`, `happy`, `closed`, `blink`, `wince`), brows (`neutral`, `raised`, `low`, `furrow`, `confused`, `amused`, `thinking`), mouths (`closed`, `neutral`, `warm`, `happy`, `smirk`, `grimace`, `squiggle`, `pressed`). Eyes and brows are written for the viewer's-left side and mirrored. **Asymmetric sprites** use `{l:…, r:…}`; both halves are written in left-side orientation and `r` is mirrored. The iris is drawn separately so gaze can shift by 1px.
- **Extras:** small overlays a reaction can switch on: `noseScrunch`, `sweatDrop` (drop is ready for an "uncomfortable" reaction).
- **Base moods** (persistent, driven by hidden interest):

| Mood | Eyes | Brows | Mouth | Blush | Lighting |
|---|---|---|---|---|---|
| Closed | closed (looking down) | low | closed | 0 | cool |
| Neutral | open | neutral | neutral | 0 | neutral |
| Warm | warm (soft lower lid) | neutral | warm | light | warm |
| Happy | happy (laughing) | raised | happy (open) | full | golden |

- **Reaction layer** (short-lived, triggered by a choice). A reaction overrides the mood's face for `hold` seconds, then a forced blink returns her to her mood, or to a new mood if one was passed in.

| Reaction | Default for | Face | Extra | Hold |
|---|---|---|---|---|
| Cringe | `creep` | one eye squeezed (wince), furrowed brows, lopsided sneer, leans away 1px | nose scrunch, lighting cools | 1.5s |
| Confused | `miss` | one brow high, one flat, squiggle mouth, glances up, head tilts 1px | none | 1.4s |
| Amused | `good` | warm eyes, one brow up, smirk | lighting warms slightly | 1.4s |
| Thinking | the ask | side glance, one brow up, pressed mouth off-center | none | 2.2s, or held until the answer |

  - `ok` picks get no reaction; she just moves to her new mood.
  - A choice can set its own `react` to override the default for its tag.
  - Characters can tweak a reaction in `reactionOverrides` (June's amused smirk looks at the floor).
  - Reaction cues ("winces, leans away") are defaults for the demo; in the game the scripted `c` line is the caption.
  - **Game API** (on `window.RTR` in the template): `react(name, {hold, thenMood})`, `endReaction()`, `setMood(i)`, `reactionForChoice(choice)`.
  - **Next reactions** (data only now that asymmetry works): Intrigued (wide eyes, "o" mouth), Unimpressed (half lids, flat mouth), Uncomfortable (tight smile, eyes away, sweat drop), Flustered (extra blush, eyes down).
- **Automatic rules:** light comes from the left. Hair casts a 1px shadow on skin below it and to its right. Outlines are selective: each edge pixel takes the darkest shade of its own color ramp.
- **Palette ramps:** each base color expands to 3–5 hue-shifted shades (shadows shift toward red, highlights toward yellow).
- **Life:** blinks every 2.4–5.8s, a forced blink on every mood or reaction change (hides the sprite swap), 1px eye glances (paused during reactions), and a 1px breathing bob. All of it is off under reduced motion.
- **Hair styles so far:** `bob` (side part, sweeping bang, left lock, tucked behind the right ear) and `bun` (center-part curtain bangs, top bun, loose face-framing strands). `index.html` adds `curly` (shoulder-length curls from a staggered 4×4 curl texture lit from the left, scalloped silhouette, curly fringe).
- **Details so far:** `pencilBehindEar`, `hoopRight`, `bagStrap`, `eggPin`, `glasses`, `freckles`; `index.html` adds `flowerInHair`.
- The template page now has an **expression sheet**: every mood and reaction for the selected character, unlit.

### Character sheet (per person)
```js
maya: {
  name:'Maya', scene:'coffee',
  skin:'#c78a60', hair:{style:'bob', color:'#3b2519'}, eyes:'#5a3a24', lips:'#b05c4a', blush:'#d9705e',
  face:'oval', top:{style:'crew', color:'#3f6f8f'},
  details:['pencilBehindEar','hoopRight','bagStrap','eggPin'],
  accent:['#211e24','#3a3640','#5c5864'],
  cues:[/* 4 body-language lines, Closed → Happy */],
  moodOverrides:{0:{gaze:[-1,1],headDy:1}}   // looks down at her phone
},
june: {
  name:'June', scene:'bookstore',
  skin:'#efc6a2', hair:{style:'bun', color:'#8b4a26'}, eyes:'#56785a', lips:'#c47262', blush:'#e48a7a',
  face:'round', top:{style:'sweater', color:'#6b8f4e'},
  details:['glasses','freckles'],
  accent:['#2b211d','#4a3a32','#6a564a'],
  moodOverrides:{0:{gaze:[-1,0]}, 2:{gaze:[0,1]}, 3:{eyes:'warm'}},   // shy: smiles at the floor
  reactionOverrides:{amused:{gaze:[0,1],blush:1}}                     // smirks at the floor
}
```
**Adding a character** means writing a sheet. A new hair style or detail is a small function, written once and then reusable by every character. Optional `reactionCues` and `reactionOverrides` tune reactions per person.

### Scenes (procedural, in the shader)
- **Coffee shop:** plank wall, window with dithered light and a plant, chalkboard menu with lime dots, counter, espresso machine with cups, two lime pendant lamps with dithered glow.
- **Bookstore:** three rows of procedural book spines (seven muted colors, varied heights, occasional gaps), shelf uprights, a "SCI-FI" sign in a 3×5 pixel font with a lime border, two warm bulbs.
- **Wedding reception** (in `index.html`): plum draped wall with a fabric valance, a sagging string of warm and lime bulbs, parquet dance floor, dessert table with a lime runner, a three-tier cake and the last mini cheesecake, and a side table with flowers.
- Brand tie-in: lime appears in every scene (lamps, chalk dots, sign border, string lights).

### Next art steps
1. **Arm poses** in the base (crossed arms for Closed, holding a cup or book, talking with hands for Happy). Body language is half of what the player reads.
2. **Second batch of reactions:** intrigued, unimpressed, uncomfortable, flustered.
3. **Sam:** a `curly` hair style, a `flowerInHair` detail and a wedding-reception scene. _(Built in `index.html` on Dec 1; to be carried into the Cold Approach build.)_
4. A slight three-quarter head turn variant, and more hair styles as the cast grows.
5. Port to the game: replace the placeholder SVG characters in `index.html` with this renderer. If the game moves to Next.js, it becomes a React component that takes `character`, `mood` and `reaction` as props.
