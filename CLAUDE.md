# Read the Room: instructions for Claude Code

A light-comedy, mobile-first dialogue game. The player chats with a woman in an everyday setting, picks from 3–4 scripted options per beat, reads her reactions, and decides whether to ask for her number. Tagline: *Get the number. Don't be weird about it.* The real goal is not coming off as a creep.

## Read these first
1. `docs/HANDOFF.md`: locked decisions, scenario data shape, scoring, AI layer, open questions, next steps.
2. `docs/DESIGN.md`: "Group Chat" dark UI tokens, screens, and the pixel art system.
3. `reference/prototype-digits.html`: the old single-file prototype. **Source of truth for all scenario content** (Maya, June, Sam: beats, choices, deltas, endings) and the game loop. Uses the old cream/serif look and SVG faces; do not copy its visuals.
4. `reference/character-template.html`: the WebGL pixel character renderer (moods, reactions, character sheets, procedural coffee-shop and bookstore scenes). Exposes `window.RTR`.

## What the build is
Restyle and port the prototype to the new design:
- Replace the old look with the **Group Chat** dark theme (tokens in `docs/DESIGN.md` §2).
- Replace the SVG avatars with the pixel renderer from `reference/character-template.html`. Ideally a component taking `character`, `mood` and `reaction`.
- Add the **reaction layer**: after each pick, `react(choice.react || defaultFor(choice.tag), { thenMood })`. `creep`→cringe, `miss`→confused, `good`→amused, `ok`→none. During the ask she holds `thinking`. Reactions are visual only and never change the score.
- Replace the Results "what she was thinking" panel with **"What [name] told the group chat"**, and replace the interest sparkline with the **"How you read her"** timeline (mood tags, no raw numbers).
- Rename the lowest title to **"Screenshotted"**.

## Rules that must not change
- Scoring and outcomes are always **scripted**. AI only re-voices reactions and writes the group chat; it never changes the score or the meaning of a line.
- The interest meter stays **hidden**. Never show raw interest numbers to the player.
- 3–4 scripted options per beat. **No free-text input.**
- Mood buckets: `≥65` happy · `≥50` warm · `≥35` neutral · below that closed.
- Ask thresholds: number 60, Instagram 52, blunt 78. Graceful exit bonus +22 below 60, +12 at or above.
- Score: `round(interest × 0.6) + 6×good − 4×miss − 12×creep + outcome bonus`, clamped 0–100.
- AI must fall back to scripted lines/group chat on error, bad JSON or timeout (8s per reaction, 12s for the group chat).
- Group chat guardrails: light comedy, mild language only, nothing about the player's body or looks, no threats.
- Pixel art: the scene renders at 180×100 and scales by a **whole-number** factor with nearest-neighbor. No image-generation APIs; everything is code.
- Touch targets at least 44px. Respect `prefers-reduced-motion`.

## Decided (Dec 1)
- Platform: single-file HTML (`index.html`) for now.
- Win: outcome tiers (Got the number / Clean exit / Misread it / Screenshotted).
- Group-chat friends: Priya and Dee, shared across characters.

## Open decisions: ask the user, don't assume
- **Platform (later):** the handoff leaves this open (stay a single-file HTML prototype, or move to Next.js for accounts, a server-side daily challenge and a contact book). If the user picks Next.js, swap the artifact `sample()` calls for a server route that calls the Claude API with the same prompts (see HANDOFF "AI layer"). Keep the API key server-side.

## Not built yet (don't invent without asking)
Arm poses, the second batch of reactions (intrigued, unimpressed, uncomfortable, flustered), onboarding, pause/quit, share card, contact book, settings, and the graceful-exit and swapped-Instagram Results designs.

## Suggested first milestone
One playable scenario end to end (Maya, coffee shop): Home → Intro → Play (pixel Maya with mood and reactions) → The Moment → Results with the scripted group-chat fallback. Then add June, then Sam.
