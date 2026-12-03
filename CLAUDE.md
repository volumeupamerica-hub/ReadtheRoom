# Cold Approach: instructions for Claude Code

A light-comedy, mobile-first dialogue game (formerly Read the Room / Digits). The player talks with a woman who's a stranger, picks from 3–4 scripted options per beat, and chooses when to ask for her number or head out. Tagline: *Get the number. Don't be weird about it.* It is not a pickup-technique game: reading her well, including walking away, is the point.

## Read these first
1. `docs/HANDOFF.md`: decisions, **game rules** (styles, window, endings, score, temperature), AI layer, build plan.
2. `docs/DESIGN.md`: UI tokens, temperature theme, screens, pixel art system.
3. `reference/prototype-digits.html`: existing scenario lines and AI prompts. **Its ask thresholds, bonuses, score formula, titles and look are obsolete.**
4. `data/maya.json` (Maya's current script), `docs/CHARACTER_TEMPLATE.md` and `tools/check.py`.
5. `reference/character-template.html`: WebGL pixel renderer. Exposes `window.RTR` (keep the API; change visible "read the room" titles to Cold Approach).

## First task
Follow the build plan in HANDOFF: engine with tests using `data/maya.json`, extend the balance check to endings and score, then the UI for Maya end to end.

## Rules that must not change
- Scoring and outcomes are always **scripted**. AI only re-voices reactions and writes the group chat.
- Interest and other hidden values are never shown as numbers or meters.
- 3–4 scripted dialogue options per beat (Ask now and Head out are extra controls). **No free text.**
- A well-timed exit is a full win. A badly timed ask ends the run. Instagram backup only after a close-call number refusal.
- Grabbing, following or body comments are creep picks for every character. Persistence never pays.
- AI falls back to scripted text on error, bad JSON or timeout (8s per reaction, 12s group chat).
- Group chat guardrails: light comedy, mild language, nothing about the player's body or looks, no threats.
- Pixel scene renders at 180×100, whole-number nearest-neighbor scaling. No image-generation APIs.
- Touch targets at least 44px. Respect `prefers-reduced-motion`.

## Ask the user, don't assume
Platform (single-file HTML or Next.js; if Next.js, call the Claude API from a server route with the key server-side), group chat friends (shared or per character), daily mood modifiers, and any change to the rules beyond tuning numbers marked (tunable), which you should also propose first.
