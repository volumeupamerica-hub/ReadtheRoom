#!/usr/bin/env node
/* Renders a scenario file as a readable Markdown script for review.
   Usage: node tools/render-script.js maya > docs/scripts/maya.md */
const path = require("path");
const sc = require(path.join(__dirname, "../src/scenarios", process.argv[2] + ".js"));
const p = sc.profile, L = [];
const q = s => s ? `“${s}”` : "_(says nothing)_";
const delta = d => (d > 0 ? "+" : "") + d;
L.push(`# ${sc.char.name} · ${sc.title} (script draft)`, "",
  `_Generated from \`src/scenarios/${process.argv[2]}.js\` by \`tools/render-script.js\`. Edit the .js file, not this one._`, "",
  `**Setting:** ${sc.place} · **Start interest:** ${sc.start} · **Personality:** ${sc.char.personality}`, "",
  "| safe / curious / playful / bold | boldMin | safe streak | window min / length / reopens | instaMin / bluntMin |",
  "|---|---|---|---|---|",
  `| ${["safe", "curious", "playful", "bold"].map(k => p.styleMult[k]).join(" / ")} | ${p.boldMin} | ${p.staleness.join(" / ")} | ${p.window.min} / ${p.window.length} / ${p.window.reopens ? "yes" : "no"} | ${p.instaMin} / ${p.bluntMin} |`, "",
  "Deltas are before the style multiplier and staleness. ✦ = spark (counts only if the line resolves as good).", "",
  "## Intro", "", ...sc.introLines.map(l => `> ${l}`), "");
if (sc.windowCues) L.push("**Window cues (proposed):** when the window opens she _" + sc.windowCues.opened + "_; when it closes she _" + sc.windowCues.closed + "_.", "");
sc.beats.forEach((b, i) => {
  L.push(`## Beat ${i + 1}${b.signal ? ` · signal: ${b.signal}` : ""}`, "");
  if (b.narr) L.push(`_${b.narr}_`, "");
  if (b.npc) L.push(`**${sc.char.name}:** ${q(b.npc)}`, "");
  L.push("| Option | Style | Effect | Her reply | Why |", "|---|---|---|---|---|");
  b.choices.forEach(c => {
    const opt = (c.act ? `_${c.t}_ (action)` : q(c.t)) + (c.spark ? " ✦" : "");
    if (c.dIf) {
      L.push(`| ${opt} | ${c.style} | if interest ≥ ${c.dIf.min}${c.style === "bold" ? ` (and ≥ boldMin ${p.boldMin})` : ""}: **${delta(c.dIf.hi)} good** | ${q(c.rHi)} _(${c.cHi})_ | ${c.whyHi} |`);
      L.push(`| ↳ otherwise | | **${delta(c.dIf.lo)} miss** | ${q(c.rLo)} _(${c.cLo})_ | ${c.whyLo} |`);
    } else {
      L.push(`| ${opt} | ${c.style} | ${c.lo ? `if interest ≥ ${p.boldMin}: ` : ""}**${delta(c.d)} ${c.tag}** | ${q(c.r)} _(${c.c})_ | ${c.why} |`);
      if (c.lo) L.push(`| ↳ below boldMin | | **${delta(c.lo.d)} miss** | ${q(c.lo.r)} _(${c.lo.c})_ | ${c.lo.why} |`);
    }
  });
  L.push("");
});
const e = sc.end, line = ([a, b]) => `${q(a)} _(${b})_`;
L.push("## The Moment (forced after the last beat)", "", `_${sc.askNarr}_`, "", "## Ending lines", "",
  "| When | She says |", "|---|---|",
  `| Number: yes | ${line(e.number.yes)} |`,
  `| Number: close-call no, backup would work | ${line(e.number.close.warm)} |`,
  `| Number: close-call no, backup won't work | ${line(e.number.close.cool)} |`,
  `| Number: no | ${line(e.number.no)} |`,
  `| Instagram: yes | ${line(e.insta.yes)} |`, `| Instagram: no | ${line(e.insta.no)} |`,
  `| Blunt: yes | ${line(e.blunt.yes)} |`, `| Blunt: no | ${line(e.blunt.no)} |`,
  `| Head out: clean exit | ${line(e.exit.clean)} |`, `| Head out: missed window | ${line(e.exit.missed)} |`,
  `| Head out: left early | ${line(e.exit.leftEarly)} |`, `| Bow out after a no | ${line(e.exit.bowedOut)} |`, "",
  "## Group chat fallbacks", "", "_`{line}` is replaced by something the player said; `alt` lines show only when there's nothing to quote._", "");
Object.entries(sc.groupChatFallback).forEach(([k, msgs]) => {
  L.push(`**${k}**`, "", ...msgs.map(m => `- ${m.from === "me" ? sc.char.name : m.from}${m.alt ? " (alt)" : ""}: ${m.text}`), "");
});
console.log(L.join("\n"));
