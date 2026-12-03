# Cold Approach

*Get the number. Don't be weird about it.*

A light-comedy, mobile-first dialogue game. Each daily scenario puts you next to a stranger. Pick your lines, read her, and choose when to ask for her number, or when to walk away. Misread her and you'll hear about it in her group chat.

## Play
Open `index.html` in a browser. It's one static file with no server and no backend.

## Develop
| Command | What it does |
|---|---|
| `node tools/build.js` | Rebuilds `index.html` from `src/*.js` and `data/*.json` (always run after editing them) |
| `node --test test/*.test.js` | Engine tests (every Maya route checked against `tools/check.py`), balance checks, build freshness |
| `node tools/balance.js` | Balance report: `check.py`'s stats plus endings, scores and temperatures |
| `python3 tools/check.py data/maya.json` | Reference route and timing check |

## Repo layout
| Path | What it is |
|---|---|
| `index.html` | The game (built file: don't edit the generated blocks by hand). |
| `src/engine.js` | Rules engine: pure functions over the scenario data. |
| `src/ui.js` | Screens: Home, Intro, Play, The Moment, backup, Results. |
| `src/renderer.js` | WebGL pixel renderer (`window.RTR`), ported from the character template. |
| `src/voice.js` | Where AI re-voicing plugs in later. Scripted text for now. |
| `data/maya.json` | Maya's script and numbers, the only source for her content. |
| `tools/` | `build.js`, `balance.js`, `check.py` (reference), `routes.py` (route dump for tests). |
| `CLAUDE.md` | Instructions and guardrails for Claude Code. Start here when building. |
| `docs/HANDOFF.md` | Product decisions, game logic, scenario data shape, AI layer, open questions. |
| `docs/DESIGN.md` | Visual design, "Group Chat" UI tokens, screens, pixel art system. |
| `reference/prototype-digits.html` | Original single-file prototype (old "Digits" look). Holds all scenario scripts. Open it in a browser to play. |
| `reference/character-template.html` | WebGL pixel character template with moods and reactions. Open it in a browser. |

## Status
Maya is playable end to end (Dec 3, 2026). June and Sam are next. See the build plan in `docs/HANDOFF.md`.
