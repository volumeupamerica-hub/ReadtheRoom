#!/usr/bin/env node
/* Balance report: walks every route (every choice on every beat, and every
   ask / head-out decision at every point) and runs random play.
   Usage: node tools/balance.js [scenario ...]   (default: every file in src/scenarios) */
const fs = require("fs"), path = require("path");
const E = require("../src/engine.js");

const dir = path.join(__dirname, "../src/scenarios");
const names = process.argv.slice(2).length ? process.argv.slice(2)
  : fs.readdirSync(dir).filter(f => f.endsWith(".js")).map(f => f.replace(/\.js$/, ""));

const DECISIONS = [
  ["number", (sc, s) => E.ask(sc, s, "number")],
  ["insta", (sc, s) => E.ask(sc, s, "insta")],
  ["blunt", (sc, s) => E.ask(sc, s, "blunt")],
  ["exit", (sc, s) => E.headOut(sc, s)]
];
/* resolve a decision into final states (a close-call no branches into backup / bow out) */
function decide(sc, s, fn) {
  const n = fn(sc, s);
  if (n.phase === "backup") return [["backup", E.backup(sc, n, "insta")], ["bow", E.backup(sc, n, "bow")]];
  return [[null, n]];
}

function walk(sc, visit) {
  const rec = (s, path) => {
    if (E.canDecide(sc, s)) {
      const shown = s.beatsPlayed < sc.beats.length ? E.present(sc, s, s.beatsPlayed) : s;
      DECISIONS.forEach(([k, fn]) => decide(sc, shown, fn).forEach(([b, end]) =>
        visit(end, path, k + (b ? "→" + b : ""))));
    }
    if (E.mustDecide(sc, s)) return;
    const shown = E.present(sc, s, s.beatsPlayed);
    sc.beats[s.beatsPlayed].choices.forEach((c, i) => rec(E.choose(sc, shown, c), [...path, i]));
  };
  rec(E.newRun(sc), []);
}

function random(sc, rng, decideP = 1 / 3) {
  let s = E.newRun(sc);
  for (;;) {
    if (E.canDecide(sc, s) && (E.mustDecide(sc, s) || rng() < decideP)) {
      if (s.beatsPlayed < sc.beats.length) s = E.present(sc, s, s.beatsPlayed);
      const [, fn] = DECISIONS[Math.floor(rng() * DECISIONS.length)];
      s = fn(sc, s);
      if (s.phase === "backup") s = E.backup(sc, s, rng() < .5 ? "insta" : "bow");
      return s;
    }
    s = E.present(sc, s, s.beatsPlayed);
    const ch = sc.beats[s.beatsPlayed].choices;
    s = E.choose(sc, s, ch[Math.floor(rng() * ch.length)]);
  }
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pct = x => (100 * x).toFixed(1) + "%";

function report(name) {
  const sc = require(path.join(dir, name + ".js"));
  const out = [], ok = (pass, label, detail) => out.push(`${pass ? "PASS" : "FAIL"}  ${label}${detail ? " — " + detail : ""}`);
  const errs = E.validate(sc);
  out.push(`## ${sc.char.name} · ${sc.title}`);
  if (errs.length) { out.push("Script errors:", ...errs.map(e => "  - " + e)); return out.join("\n"); }

  const counts = {}, examples = {}, styleWins = {}, styleRoutes = {};
  let bluntYes = 0, safeOnlyNumber = 0, safeOnlyRoutes = 0, beat1Wins = [], total = 0;
  const bestByRoute = new Map();
  walk(sc, (s, p, k) => {
    total++;
    const r = s.result, e = r.ending;
    counts[e] = (counts[e] || 0) + 1;
    if (!examples[e]) examples[e] = { p: p.slice(), k, score: r.score };
    if (k === "blunt" && e === "number") bluntYes++;
    const styles = s.picks.map(x => x.style);
    if (styles.every(x => x === "safe")) { safeOnlyRoutes++; if (e === "number") safeOnlyNumber++; }
    if (s.beatsPlayed === 1 && (e === "number" || e === "cleanExit")) beat1Wins.push(`${k} after [${p}] → ${e}`);
    const key = p.join(",");
    if (!bestByRoute.has(key) || bestByRoute.get(key).score < r.score) bestByRoute.set(key, { score: r.score, e, styles, s });
  });
  /* style dominance: routes where one style is at least half the picks; how often their best decision is the number */
  bestByRoute.forEach(v => {
    const cnt = {}; v.styles.forEach(x => cnt[x] = (cnt[x] || 0) + 1);
    Object.entries(cnt).forEach(([st, n]) => { if (n * 2 >= v.styles.length && v.styles.length >= 3) {
      styleRoutes[st] = (styleRoutes[st] || 0) + 1; if (v.e === "number") styleWins[st] = (styleWins[st] || 0) + 1; } });
  });

  const all = Object.keys(E.BANDS);
  const missing = all.filter(e => !counts[e]);
  ok(!missing.length, "every ending is reachable", missing.length ? "missing: " + missing.join(", ") : "");
  ok(bluntYes > 0, "a blunt ask can succeed", `${bluntYes} routes`);
  ok(safeOnlyNumber === 0, "only-safe play never gets the number", `${safeOnlyRoutes} all-safe routes, ${safeOnlyNumber} got it`);
  ok(beat1Wins.length === 0, "nothing after beat 1 is a full win", beat1Wins.slice(0, 3).join("; "));

  const N = 200000, rng = mulberry(7), rc = {};
  for (let i = 0; i < N; i++) { const e = random(sc, rng).result.ending; rc[e] = (rc[e] || 0) + 1; }
  ok((rc.number || 0) / N < .25, "random play gets the number well under 25%", pct((rc.number || 0) / N));

  out.push("", "Endings across every route × decision (" + total.toLocaleString() + " total):");
  all.forEach(e => {
    const ex = examples[e];
    out.push(`  ${E.ENDING_NAMES[e].padEnd(18)} ${String(counts[e] || 0).padStart(7)}` +
      (ex ? `   e.g. picks [${ex.p.map(i => i + 1).join(" ")}] then ${ex.k}` : ""));
  });
  out.push("", "Random play (uniform picks, 1/3 chance to decide after each beat, uniform decision):");
  out.push("  " + all.filter(e => rc[e]).map(e => `${E.ENDING_NAMES[e]} ${pct(rc[e] / N)}`).join(" · "));
  out.push("", "Style-led routes (≥ half the picks one style) whose best decision is the number:");
  E.STYLES.forEach(st => out.push(`  ${st.padEnd(8)} ${styleRoutes[st] ? pct((styleWins[st] || 0) / styleRoutes[st]) : "n/a"} of ${styleRoutes[st] || 0} routes`));

  /* best line: the highest-scoring route */
  let best = null; bestByRoute.forEach((v, k) => { if (!best || v.score > best.v.score) best = { k, v }; });
  out.push("", `Best route: picks [${best.k.split(",").map(i => +i + 1).join(" ")}] → ${E.ENDING_NAMES[best.v.e]} ${best.v.score}`);
  return out.join("\n");
}

const text = names.map(report).join("\n\n");
console.log(text);
module.exports = { walk, random };
