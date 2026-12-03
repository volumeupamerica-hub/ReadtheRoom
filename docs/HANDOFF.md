# Cold Approach: Project Handoff

_Last updated: Dec 2, 2026. New name (Cold Approach, formerly Read the Room / Digits), timing windows, personality styles, new ending rules and temperature theme. For visuals see `docs/DESIGN.md`. Numbers marked (tunable) are starting proposals, not yet playtested._

## The pitch
A light comedy, mobile-first dialogue game. Each scenario drops you next to a woman who's a stranger to you. You pick from 3–4 options per beat, read her, and choose **when** to ask for her number, or when to head out. Ask in the window and you get it. Too early is forward, too late and the momentum is gone.

**Name:** Cold Approach · **Tagline:** *Get the number. Don't be weird about it.*
**Tone guard:** this is not a pickup-technique game. Reading her and backing off well counts as much as getting the number, persistence never pays, and her group chat gets the last word.

**Links**
- Game prototype (old "Digits" visuals, single file `index.html`): https://claude.ai/artifact/7mJ4VNfFxSqJgDKSt38hv3
- Design canvas (directions, core screens, both Results variants): https://claude.ai/artifact/DJrytNG6ZYCLS81rKJxpuq
- Pixel character template (WebGL, moods + reactions): https://claude.ai/artifact/MhsrJVSJ4qUPdpXyepPici

---

## Design decisions (locked)
| Area | Decision |
|---|---|
| Name | **Cold Approach** (decided Dec 2; replaces Read the Room). |
| Tone | Light comedy. Daily challenge with a new scenario each day. Secondary benefit: practice keeping a conversation going. |
| Win condition | Reading her is the real score. **A well-timed exit is a full win**, level with getting the number (Dec 2). |
| Timing | The player can ask or leave after any beat. Each scenario has a hidden **window** (Dec 2). |
| Endings | A badly timed ask ends the run. After a close-call number refusal, **Instagram is a backup**, and she can refuse that too (Dec 2). |
| Personalities | Each character responds differently to safe, curious, playful and bold lines; stale conversation loses her (Dec 2). |
| Who you approach | **Women only** for now. Varied personalities. |
| Dialogue | 3–4 scripted options per beat. **No free-text input** unless we find a way to do it well. |
| Scripted vs. AI | **Mix.** Scoring and outcomes are always scripted (fair, balanced). The AI only re-voices the scripted reactions and writes the post-game group chat. |
| Feedback to player | Body language, her responses and her **facial reactions** after each pick (decided Nov 30). The interest meter stays **hidden**. **No graph on Results**: a "How you read her" timeline with mood tags replaces it. |
| Results recap | **"What she told the group chat"** replaces "What she was thinking" (decided Nov 30). |
| Lowest title | **"Screenshotted"** replaces "They Told the Group Chat" (decided Nov 30). |
| Launch scenarios | Coffee shop, bookstore, wedding reception. |
| Platform / visuals | Mobile-first web. **UI style: "Group Chat" dark theme** (lime / lilac / coral). **Art: hand-authored pixel template rendered in WebGL**, no image APIs. Details in `DESIGN.md`. |
| End of round | Outcome + temperature (Ice Cold to Hot) + score + group chat recap + "how you read her" timeline with timing explanation. |
| Later | Contact-book collection of "numbers" earned. Not started. |

---

## Current build (what exists in the game prototype)
_The prototype still uses the old cream/serif "Digits" look and placeholder SVG faces. It hasn't yet been restyled to the new designs, and it doesn't have reactions or the group chat yet. (Source is saved in this repo as `reference/prototype-digits.html`.)_
- **Home:** daily challenge card (rotates by local date, `day % 3`), list of all scenarios, AI on/off switch.
- **Intro:** dark text-only screen. Scenario lines fade in one at a time, with reading time based on line length (`1100ms + 38ms × chars`). Tapping reveals the next line early, and a **Begin** button appears after the last line.
- **Play:** scene panel (background + character whose expression changes with mood) with a floating body-language caption; chat-style log; choices pinned at the bottom. 4 beats, then "the moment" (the ask). Options are shuffled each play.
- **Results:** outcome banner, score /100, title, interest sparkline (to be removed), per-choice breakdown, AI "what she was thinking" panel if the AI is on (to be replaced by the group chat).

### Characters
| Scenario | Character | Personality | Start interest | Pixel sheet |
|---|---|---|---|---|
| The Line at Grindhouse (coffee shop) | **Maya** | Brand designer, dry wit, busy (client call in 20 min). Dislikes being crowded or complimented on looks. | 40 | Done: bob, pencil, hoop, bag strap, egg pin |
| Second-Hand Feelings (used bookstore) | **June** | Marine-bio grad student (octopuses), shy, opens up to genuine curiosity. | 35 | Done: bun, glasses, freckles, sweater |
| Plus-One, Minus Plan (wedding) | **Sam** | Friend of the bride, extrovert, theatrical, has an unwritten toast. Hates being grabbed. | 45 | Not started (needs `curly` hair, flower, wedding scene) |

---

## How the game logic works (new, replaces the prototype's ask and score rules)

### Hidden state
`interest` (0–100), `lastSparkBeat`, `safeStreak`, `creepCount`, `beatsPlayed`. None of it is ever shown as a number.

### Scenario data shape
`data/maya.json` is the reference example and the **source of truth for Maya's script and numbers**.
```js
{
  id, title, place, start,
  char: { name, pronouns, personality },            // pixel sheet: DESIGN.md §4
  profile: { styleMult, boldMin, staleness, window: { min, length, reopens, maxOpenBeats }, instaMin, bluntMin },
  groupChat: { name, friends },
  introLines, intro, cues, askNarr,
  signals: { open, closing },                       // replace the mood opener
  beats: [{ id, narr, openers: { warm?, neutral, closed? },
    choices: [
      { id, t, act?, style, spark?, sets?, d, tag, r, c, why,
        alt?: { needs, t, d, r, c, why } },         // callback: replaces this choice if the tag is set
      { id, t, act?, style, spark?, sets?, dIf: { min, hi, lo }, rHi, cHi, whyHi, rLo, cLo, whyLo }
    ]}],
  endings: { <key>: [herLine, groupChatLines | "use:<key>"] }
}
```

### Openers, memory and callbacks
- Each beat shows `narr`, then one opener. Priority: closing signal (window has expired) > open signal (window open) > mood (warm 50+, neutral 35–49, closed under 35). Each signal shows **once**, on the first beat after the window closes or opens; later beats go back to mood openers (decided Dec 3). A missing mood opener falls back to neutral. Openers written as stage directions ("She puts one earbud in.") render as narration.
- A closing signal, or a closed opener on beats 5–6, counts as her showing a closing signal for the Clean exit rule.
- `sets` adds a memory tag. `alt` replaces its choice when `needs` is set, keeping fields it doesn't override. Always 3–4 choices.

### Styles and personalities (tunable)
| | Maya (dry, busy) | June (shy, nerdy) | Sam (theatrical) |
|---|---|---|---|
| safe / curious / playful / bold multiplier | 1.0 / 1.0 / 1.25 / 1.25 | 1.0 / 1.4 / 1.0 / 0.75 | 0.5 / 0.75 / 1.25 / 1.4 |
| boldMin | 50 | 60 | 35 |
| Safe streak 1st / 2nd / 3rd+ | full / half / −4 | full / full / half (4th+ −2) | full / zero / −4 |
| Window min / length (beats) / reopens | 55 / 2 / no | 52 / 3 / yes | 58 / 1 / yes |
| Max beats a window stays open | 3 | to set | to set |
| instaMin / bluntMin | 50 / 70 | 45 / 65 | 50 / 70 |

- Bold means confident, never pushy. Grabbing, following or commenting on her body is a `creep` pick for everyone.
- A bold line below `boldMin` resolves as its low branch (tag `miss`).
- Staleness changes only positive safe deltas. Any non-safe line resets the streak. Round multiplied and halved deltas down.

### The window
A **spark** is a choice marked `spark: true` that resolves as `good`. The window is **open** when `interest ≥ window.min`, there is a spark, fewer than `window.length` beats have passed since the latest one (the spark beat counts as 0), and no creep pick has happened. If `reopens` is false, only the first window counts. A new spark while the window is open extends it, but it never stays open more than `maxOpenBeats` beats from when it first opened. `tools/check.py` is the reference implementation of this timing logic.

### Asking and leaving
- "Ask now" and "Head out" are available after every beat from beat 1. Up to 6 beats; after the last one The Moment is forced. (Existing scripts have 4.)
- She must **show** timing: warm signals when the window opens (asks you something, lingers, mentions next time) and closing signals when it ends (checks the time, "anyway…").

Timing class, checked in this order:
1. **Off:** any creep pick earlier.
2. **Open:** the window is open.
3. **Close call:** `interest ≥ window.min − 8`, and either no spark yet (slightly early) or the window expired exactly one beat ago (slightly late).
4. **Off:** everything else.

| Ask | Open | Close call | Off |
|---|---|---|---|
| Number | Yes | No, then choose **Instagram backup** or **bow out** | No, run ends |
| Instagram (first ask) | Yes if `interest ≥ instaMin` | Yes if `interest ≥ instaMin` and there was a spark | No, run ends |
| Blunt | Yes if `interest ≥ bluntMin` | No, run ends | No, run ends |

**Instagram backup:** she says yes only if `interest ≥ instaMin` and there was at least one spark. A second no ends the run. Her reaction to the first no is the player's clue (a regretful smile versus a step back). For now the clue is her face and caption only, with the single `numberCloseNo` line (decided Dec 3). A blunt ask or a creep pick never gets a backup.

**Head out:** window open = *Missed window*. Otherwise *Clean exit* if 3+ beats were played, a window already expired, or she showed a closing signal. Otherwise *Left early* (so leaving at once isn't a free win). Any creep pick turns a later Clean exit into *Left early* (decided Dec 3).

### Endings and score (tunable)
| Ending | Score band |
|---|---|
| Got the number | 80–100 |
| Clean exit | 80–100 |
| Swapped Instagrams (first ask) | 65–85 |
| Instagram backup | 55–75 |
| Missed window | 45–65 |
| Bowed out after a no | 45–60 |
| Left early | 35–50 |
| Polite no | 15–40 |
| Second no | 5–25 |
| Screenshotted (2+ creep picks, overrides everything) | 0–15 |

`score = floor + clamp(round((top − floor) / 2) + 5×good − 5×miss − 12×creep, 0, top − floor)`. The ask itself doesn't count as good or miss.

### Temperature (result theme)
From her final interest: below 35 **Ice Cold**, 35+ **Cool**, 50+ **Warm**, 65+ **Hot**. A polite no caps at Cool; a second no or Screenshotted is Ice Cold. Temperature plus outcome replaces the old score titles (Main Character Energy etc.); only "Screenshotted" survives.

### Mood buckets and reactions
Moods use the same cutoffs as temperature (happy / warm / neutral / closed). After a pick: `RTR.react(choice.react || defaultFor(tag), { thenMood })`. `creep` → cringe, `miss` → confused, `good` → amused, `ok` → none. During an ask she holds `thinking`. Reactions never change the score.

---

## AI layer
- Uses the artifact's `sample` capability (`claude.use("sample")`, `modelTier: "quick"`). Falls back to scripted lines if the AI is unavailable, returns bad JSON, or takes more than 8s (12s for the group chat).
- **Per reaction:** the prompt includes her personality, the setting, the last 10 transcript lines, the player's choice, and the scripted line and body language. It asks for JSON `{line, body}` that **keeps the same meaning and warmth**, so the AI never changes the score's story.
- **Post-game group chat (replaces "what she was thinking"):**
  - Input: her personality, the setting, the full transcript with tags, the ending (see the table above), the temperature, the timing class, and her friends' names.
  - Output JSON: `{ messages: [{ from: "me" | friendName, text }] }`, 4–6 messages, 2–3 from her and 1–2 friend replies. Each under ~140 characters.
  - Voice: lowercase texting, specific to what actually happened (quote or call back to one of the player's lines). The friends react, tease or back her up.
  - Warmth must match the outcome. Got the number: excited or hopeful ("i hope he actually texts"). Clean exit: neutral to fond ("he was sweet, just bad timing"). Polite no / creep picks: venting ("ugh. men.").
  - Guardrails: light comedy only. No slurs, no profanity beyond mild ("ugh"), nothing about the player's body or looks, no threats. If the output breaks a rule or the JSON fails, use the scripted fallback for that outcome.
- If we move off claude.ai artifacts (e.g., a Next.js app), swap `sample()` for a server route calling the Claude API with the same prompts.

---

## Open questions
1. **Replayability.** A daily mood modifier (bad sleep, cancelled call) was suggested; not decided.
2. **Daily challenge.** 3 scenarios repeat every 3 days.
3. **Platform.** Single-file HTML or Next.js.
4. **Group chat friends.** Shared or per character.
5. **Free text.** Parked.
6. **Contact book.** Needs persistence.

## Build plan
1. **Engine first**, as pure functions separate from UI: styles, staleness, window, timing class, endings, score, temperature. Unit test it.
2. **Maya script: written** (`data/maya.json`, six beats). Use it as is; propose line changes instead of making them. New characters follow `docs/CHARACTER_TEMPLATE.md`.
3. **Balance check:** `python3 tools/check.py data/maya.json` covers lines and timing (random play gets the number 17%, safe-only never opens a window). Port the logic to the engine and add checks for endings and score.
4. **UI** for Maya end to end: Home → Intro → Play with Ask now / Head out → The Moment → backup choice → Results with scripted group chat.
5. June, then Sam (needs pixel sheet, `curly` hair, flower, wedding scene).
6. Later: arm poses, more reactions (intrigued, unimpressed, uncomfortable, flustered), onboarding, pause, share card, contact book.

Cancel any pending turn when the player quits or restarts (the prototype doesn't, so a late reply can leak into the next run). Don't show point changes or an interest graph.

## Files (in this repo)
- `docs/HANDOFF.md`: this doc.
- `docs/CHARACTER_TEMPLATE.md`: six-beat spine and how to add a character.
- `data/maya.json`: Maya's script.
- `tools/check.py`: route and timing check.
- `docs/DESIGN.md`: UI, temperature theme, pixel art system.
- `reference/character-template.html`: WebGL pixel renderer.
- `reference/prototype-digits.html`: old prototype. Source for the existing scenario lines and AI prompts only; its ask and score rules are replaced.
