# Character template

Every character uses the same six-beat spine. `data/maya.json` is the worked example.

| Beat | Job | What it tests |
|---|---|---|
| 1. Opener | React to something you both see | Noticing the room, not her looks |
| 2. Her problem | She mentions a pressure | Helping or listening |
| 3. The mishap | Something small goes wrong for her | Playing along without embarrassing her |
| 4. The detail | A chance to notice something about her | Specific attention |
| 5. The turn | She lingers or pulls back | Giving short answers, leaving room |
| 6. The door | She is about to go | Letting her leave |

Per character: profile numbers, up to three openers per beat, open and closing signals, 3–4 choices per beat (at most one state-dependent), 2–3 callbacks, and a line plus fallback group chat for each ending.

## Adding a character
1. Write a one-paragraph brief: who she is, her pressure, what bores her, what delights her.
2. Pick profile numbers.
3. Draft six beats with AI, using Maya as the example.
4. Run `python3 tools/check.py data/<name>.json` and tune.
5. A person reads and approves every line before it ships.

Drafting happens at build time. Play stays fully scripted.
