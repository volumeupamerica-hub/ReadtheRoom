# Read the Room (formerly "Digits"): Project Handoff

_Last updated: Dec 1, 2026. For visual design, screens and the art system, see `docs/DESIGN.md`._

## The pitch
A light comedy, mobile-first dialogue game. Each scenario drops you into an everyday setting next to a woman you'd like to get to know. You pick from 3–4 dialogue options per beat, read her reactions, and decide when (or whether) to ask for her contact info. Play well and you get the number. Misread her and you get a polite no, and you hear about it in her group chat.

**Name:** Read the Room · **Tagline:** *Get the number. Don't be weird about it.*

**Links**
- Game prototype (old "Digits" visuals, single file `index.html`): https://claude.ai/artifact/7mJ4VNfFxSqJgDKSt38hv3
- Design canvas (directions, core screens, both Results variants): https://claude.ai/artifact/DJrytNG6ZYCLS81rKJxpuq
- Pixel character template (WebGL, moods + reactions): https://claude.ai/artifact/MhsrJVSJ4qUPdpXyepPici

---

## Design decisions (locked)
| Area | Decision |
|---|---|
| Name | **Read the Room** (decided Nov 30). |
| Tone | Light comedy. Daily challenge with a new scenario each day. Secondary benefit: practice keeping a conversation going. |
| Win condition | Reading the other person matters more than clever lines. The real goal is **not coming off like a creep**. "She's not interested today" is a legitimate outcome, and bowing out gracefully scores well. (The exact definition of a win is still open; see below.) |
| Who you approach | **Women only** for now. Varied personalities. |
| Dialogue | 3–4 scripted options per beat. **No free-text input** unless we find a way to do it well. |
| Scripted vs. AI | **Mix.** Scoring and outcomes are always scripted (fair, balanced). The AI only re-voices the scripted reactions and writes the post-game group chat. |
| Feedback to player | Body language, her responses and her **facial reactions** after each pick (decided Nov 30). The interest meter stays **hidden**. **No graph on Results**: a "How you read her" timeline with mood tags replaces it. |
| Results recap | **"What she told the group chat"** replaces "What she was thinking" (decided Nov 30). |
| Lowest title | **"Screenshotted"** replaces "They Told the Group Chat" (decided Nov 30). |
| Launch scenarios | Coffee shop, bookstore, wedding reception. |
| Platform / visuals | Mobile-first web. **UI style: "Group Chat" dark theme** (lime / lilac / coral). **Art: hand-authored pixel template rendered in WebGL**, no image APIs. Details in `DESIGN.md`. |
| End of round | Score + funny title + group chat recap + a "how you read her" breakdown. |
| Platform | **Single-file HTML** for now (`index.html`), AI through the artifact `sample` capability (decided Dec 1). Next.js stays the path for accounts, a server-side daily challenge and the contact book. |
| Win | **Outcome tiers** (decided Dec 1): Got the number / Clean exit / Misread it / Screenshotted, shown on the Results hero card. The score formula is unchanged. Screenshotted overrides the others. |
| Group chat friends | **Shared:** Priya and Dee for every character (decided Dec 1). Each character has her own group name. |
| Later | Contact-book collection of "numbers" earned. Not started. |

---

## Current build (`index.html`, Dec 1)
The prototype has been restyled and ported:
- **Group Chat** dark theme, Space Grotesk + Inter, 44px+ touch targets, `prefers-reduced-motion` respected (no transitions, no breathing, blinks or glances).
- **Pixel renderer** from `reference/character-template.html`, now in the game as `window.RTR`. One offscreen WebGL canvas renders the 180×100 scene, and each visible stage copies it at a whole-number scale (cropped when the screen is narrower). There's a flat-background 2D fallback when WebGL is missing.
- **Reactions:** `RTR.react(reactionForChoice(choice), {thenMood})` after each pick; `thinking` held through the ask. A yes plays `amused` and a blunt no plays `cringe` as the answer lands (visual only).
- **Sam's sheet:** `curly` hair, `flowerInHair`, a `blazer` top (purple suit) and a procedural **wedding** scene (draped wall, lime/warm string lights, dessert table with a tiered cake and the last mini cheesecake).
- **The Moment** is its own screen: a 3× close-up with vignette, a decorative lime time bar, and four equal-weight ask cards.
- **Results:** a lime or coral hero card with her last line, the outcome, score, title and tier strip; then "What [name] told the group chat" (AI with scripted fallback); then the "How you read her" timeline; then the score line; then Share / Try again / Home. Share uses the Web Share API or copies text (no share card yet).
- **Home:** Day N, streak (daily room only) and best score chips, Today's room hero, All rooms as chat threads (best score or New). Stored in `localStorage` per browser.

_The old prototype is kept as `reference/prototype-digits.html` and is still the reference for scenario content._

### What the old prototype had
- **Home:** daily challenge card (rotates by local date, `day % 3`), list of all scenarios, AI on/off switch.
- **Intro:** dark text-only screen. Scenario lines fade in one at a time, with reading time based on line length (`1100ms + 38ms × chars`). Tapping reveals the next line early, and a **Begin** button appears after the last line.
- **Play:** scene panel (background + character whose expression changes with mood) with a floating body-language caption; chat-style log; choices pinned at the bottom. 4 beats, then "the moment" (the ask). Options are shuffled each play.
- **Results:** outcome banner, score /100, title, interest sparkline (to be removed), per-choice breakdown, AI "what she was thinking" panel if the AI is on (to be replaced by the group chat).

### Characters
| Scenario | Character | Personality | Start interest | Pixel sheet |
|---|---|---|---|---|
| The Line at Grindhouse (coffee shop) | **Maya** | Brand designer, dry wit, busy (client call in 20 min). Dislikes being crowded or complimented on looks. | 40 | Done: bob, pencil, hoop, bag strap, egg pin |
| Second-Hand Feelings (used bookstore) | **June** | Marine-bio grad student (octopuses), shy, opens up to genuine curiosity. | 35 | Done: bun, glasses, freckles, sweater |
| Plus-One, Minus Plan (wedding) | **Sam** | Friend of the bride, extrovert, theatrical, has an unwritten toast. Hates being grabbed. | 45 | Done: curly, flower in hair, blazer, wedding scene |

---

## How the game logic works

### Scenario data shape
```js
{
  id, title, place, start,            // start = initial hidden interest (0–100)
  char: { name, pronouns, skin, hair, style: "bob"|"messy"|"curly", bun?, glasses?, flower?, shirt, accent, personality },
  groupChat: { name: "coffee & chaos", friends: ["Priya", "Dee"] },   // NEW: who she texts after
  introLines: [...],                  // intro screen, one line at a time
  intro: "...",                       // one-sentence summary, fed to the AI as context
  cues: [closed, neutral, warm, happy],   // default body-language caption per mood
  beats: [{ narr?, npc?, choices: [
    { t, act?, d, tag: "good"|"ok"|"miss"|"creep", react?, r, c, why }
    // or a conditional option (depends on current interest):
    { t, act?, dIf:{min,hi,lo}, rHi, cHi, whyHi, rLo, cLo, whyLo }
  ]}],
  askNarr: "...",
  end: { number:{yes,no}, insta:{yes,no}, blunt:{yes,no}, exit:{high,low} },  // each = [line, bodyLanguage]
  groupChatFallback: { good: [...], exit: [...], bad: [...] }   // NEW: scripted texts if the AI is off
}
```
In `index.html` each fallback message is `{from: "me"|friend, text, alt?}`. `{line}` is replaced with a line the player actually said (their best good line for `good`, their creep or worst miss line for `bad`), and `{got}` with "my number" or "my insta". Messages with `{line}` are skipped when there's nothing to quote, and `alt: true` messages appear only then. The tone is `good` for a yes, `exit` for a graceful exit, and `bad` for a polite no or a Screenshotted run.
AI group chat output that fails the word filter or the shape check (4–6 messages, at least 2 from her and 1 from a friend), or that arrives after 12s, is replaced by the fallback.

`t` = option text, `act` = an action rather than speech (shown in italics), `d` = interest delta, `react` = optional facial reaction (defaults from the tag), `r` = her line, `c` = her body language, `why` = explanation shown on the results screen.
_When porting the art: `char` should become a pixel character sheet (see `DESIGN.md` §4)._

### Mood buckets (drive the face, lighting and default caption)
`≥65` happy · `≥50` warm · `≥35` neutral · below that, closed.

### Reactions (new)
After a pick: `RTR.react(choice.react || defaultFor(choice.tag), { thenMood: newMoodBucket })`. Defaults: `creep` → cringe, `miss` → confused, `good` → amused, `ok` → none. During the ask she holds `thinking` until the outcome resolves. Purely visual; reactions never change the score.

### The ask
| Option | Needs interest ≥ | Bonus if yes | If no |
|---|---|---|---|
| "Could I get your number?" | 60 | +30 | 0 |
| "Want to swap Instagrams?" | 52 | +22 | 0 |
| "So. Your number. Let's have it." (blunt) | 78 | +15 | −10 |
| Graceful exit | n/a | +22 if interest <60 ("Read the room"), +12 if ≥60 ("you had a shot") | n/a |

### Score
`round(interest × 0.6) + 6×good − 4×miss − 12×creep + outcome bonus`, clamped to 0–100.
Titles: ≥85 *Main Character Energy* · ≥70 *Genuinely Charming* · ≥55 *Pleasant Stranger* · ≥40 *Awkward but Harmless* · below that, or 2+ creep picks, *Screenshotted*.

### Only conditional option so far
Sam, beat 3, "Hold out your hand: one song?" works only if interest ≥55 (+9); otherwise −5.

---

## AI layer
- Uses the artifact's `sample` capability (`claude.use("sample")`, `modelTier: "quick"`). Falls back to scripted lines if the AI is unavailable, returns bad JSON, or takes more than 8s (12s for the group chat).
- **Per reaction:** the prompt includes her personality, the setting, the last 10 transcript lines, the player's choice, and the scripted line and body language. It asks for JSON `{line, body}` that **keeps the same meaning and warmth**, so the AI never changes the score's story.
- **Post-game group chat (replaces "what she was thinking"):**
  - Input: her personality, the setting, the full transcript with tags, the outcome (number / Instagram / polite no / graceful exit), the title, and her friends' names.
  - Output JSON: `{ messages: [{ from: "me" | friendName, text }] }`, 4–6 messages, 2–3 from her and 1–2 friend replies. Each under ~140 characters.
  - Voice: lowercase texting, specific to what actually happened (quote or call back to one of the player's lines). The friends react, tease or back her up.
  - Warmth must match the outcome. Got the number: excited or hopeful ("i hope he actually texts"). Graceful exit: neutral to fond ("he was sweet, just bad timing"). Polite no / creep picks: venting ("ugh. men.").
  - Guardrails: light comedy only. No slurs, no profanity beyond mild ("ugh"), nothing about the player's body or looks, no threats. If the output breaks a rule or the JSON fails, use the scripted fallback for that outcome.
- If we move off claude.ai artifacts (e.g., a Next.js app), swap `sample()` for a server route calling the Claude API with the same prompts.

---

## Open questions
1. ~~What exactly is a win?~~ **Decided (Dec 1): outcome tiers.** Original question: Is the number the goal, or is "didn't come off creepy" the real score? Should a graceful exit ever beat a successful ask? _Recommendation on file: outcome tiers (Got the number / Clean exit / Misread it / Screenshotted), with read-the-room as the real score._
2. ~~Art style~~: **decided**, pixel template in WebGL.
3. ~~Name~~: **decided**, Read the Room.
4. **Replayability.** Beats are linear. Worth adding branching beats, more conditional options, or randomized personality/mood per playthrough?
5. **Daily challenge.** With 3 scenarios it repeats every 3 days. Need more scenarios, or variants per scenario. (The pixel template makes new characters cheap.)
6. **Free text.** Parked. Revisit only if the AI can grade typed lines consistently.
7. **Contact book.** Needs persistence (artifact `db` / localStorage, or a backend). The pixel portraits could double as contact photos.
8. ~~Group chat friends~~: **decided**, Priya and Dee for everyone.

## Suggested next steps
1. **Arm poses** in the pixel base (crossed arms, holding cup or book, talking with hands).
2. **Second batch of reactions:** intrigued, unimpressed, uncomfortable, flustered.
3. ~~Sam: curly hair, flower detail, wedding scene.~~ Done.
4. ~~Restyle the prototype~~ Done in `index.html`.
5. Design the remaining Results endings (graceful exit, swapped Instagrams), then onboarding, pause and the share card (likely a crop of the group chat).
6. Playtest and tune deltas and thresholds so a "good" run lands around 65–75 interest.
7. Add more conditional (`dIf`) options so reading the room matters in every scenario.
8. Decide the platform path: stay a claude.ai artifact or move to Next.js (accounts, a server-side daily challenge, the contact book).

## Files (in this repo)
- `index.html`: the game.
- `docs/HANDOFF.md`: this doc.
- `docs/DESIGN.md`: visual design, screens, the pixel art system (moods + reactions) and character sheets.
- `reference/character-template.html`: full source of the WebGL pixel character template.
- `reference/prototype-digits.html`: the old single-file "Digits" prototype. All scenario scripts (Maya, June, Sam), game logic and the AI prompts live here.
