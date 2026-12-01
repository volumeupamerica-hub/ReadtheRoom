# Read the Room

*Get the number. Don't be weird about it.*

A light-comedy, mobile-first dialogue game. Each daily scenario drops you next to someone you'd like to get to know. Pick your lines, read her reactions, and decide when (or whether) to ask for her number. Misread her and you'll hear about it in her group chat.

## Repo layout
| Path | What it is |
|---|---|
| `index.html` | **The game.** Single-file build in the Group Chat theme with the WebGL pixel renderer. Open it in a browser to play. |
| `CLAUDE.md` | Instructions and guardrails for Claude Code. Start here when building. |
| `docs/HANDOFF.md` | Product decisions, game logic, scenario data shape, AI layer, open questions. |
| `docs/DESIGN.md` | Visual design, "Group Chat" UI tokens, screens, pixel art system. |
| `reference/prototype-digits.html` | Original single-file prototype (old "Digits" look). Holds all scenario scripts. Open it in a browser to play. |
| `reference/character-template.html` | WebGL pixel character template with moods and reactions. Open it in a browser. |

## Status
The game is playable end to end in `index.html` for all three launch rooms (Maya, June, Sam): Home → Intro → Play (pixel character with moods and reactions) → The Moment → Results (outcome tier, group chat, "How you read her" timeline).

AI re-voicing and the AI group chat use the claude.ai artifact `sample` capability. Opened anywhere else, the game uses the scripted lines and the scripted group chat automatically.

See `docs/HANDOFF.md` for what's next.
