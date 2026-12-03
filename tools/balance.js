#!/usr/bin/env node
/* Balance report for a scenario, on the real engine (src/engine.js).
   Usage: node tools/balance.js [data/maya.json ...]      (default: every data/*.json)
          node tools/balance.js --json data/maya.json      (machine-readable, used by tests)

   Part 1 ports tools/check.py's line and timing stats and compares them with check.py's own output.
   Part 2 adds endings and scores: every route × every point you can decide × every decision
   (number, Instagram, blunt, head out; a close-call no branches into Instagram backup / bow out),
   plus random play. It reports; it never changes data. */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const E = require("../src/engine.js");

const ROOT = path.join(__dirname, "..");
const args = process.argv.slice(2), asJSON = args.includes("--json");
const files = args.filter(a => !a.startsWith("--"));
const targets = files.length ? files : fs.readdirSync(path.join(ROOT, "data")).filter(f => f.endsWith(".json")).map(f => "data/" + f);

const DECISIONS = ["number", "insta", "blunt", "exit"];
const decideOne = (sc, s, k) => (k === "exit" ? E.headOut(sc, s) : E.ask(sc, s, k));
/* every final state from one decision (a close-call no branches into backup / bow out) */
function outcomes(sc, s, k) {
  const n = decideOne(sc, s, k);
  if (n.phase === "backup") return [["backup", E.backup(sc, n, "insta")], ["bow", E.backup(sc, n, "bow")]];
  return [[null, n]];
}
/* the state at the moment the player decides after `s`: the next beat (with its opener) is on screen */
const atDecision = (sc, s) => (s.beatsPlayed < sc.beats.length ? E.present(sc, s) : s);

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pct = x => (100 * x).toFixed(1) + "%";

/* ---------- part 1: check.py's stats, recomputed on the engine ---------- */
function checkStats(sc) {
  const N = sc.beats.length, W = sc.profile.window;
  const reach = {}, openat = {}, add = (k, v = 1) => (reach[k] = (reach[k] || 0) + v);
  let routes = 0, maxi = 0, ever = 0, num = 0, safeNum = 0, blunt = 0;
  const rec = (s, k, p, allSafe, wasOpen) => {
    const list = sc.beats[k].choices;
    list.forEach(c => {
      const s2 = E.choose(sc, E.present(sc, s), c), q = p / list.length, a = allSafe && c.style === "safe";
      maxi = Math.max(maxi, s2.interest);
      const t = E.timingClass(sc, s2);
      if (t === "open") { add("number"); if (a) safeNum++; if (s2.interest >= sc.profile.bluntMin) { blunt++; add("blunt"); } }
      if (t === "close") { add("close"); add(s2.interest >= sc.profile.instaMin && s2.lastSpark !== null ? "backupYes" : "secondNo"); }
      if (t === "off") add("politeNo");
      if (s2.open && !wasOpen) openat[k + 1] = (openat[k + 1] || 0) + q;
      if (k + 1 < N) rec(s2, k + 1, q, a, wasOpen || s2.open);
      else { routes++; if (wasOpen || s2.open) ever += q; }
      num += q * (t === "open") / N;                 // random line, random ask beat
      if (s2.creep >= 2) add("screenshotted");
    });
  };
  rec(E.newRun(sc), 0, 1, true, false);
  const round1 = x => Math.round(1000 * x) / 10;
  const byBeat = {}; Object.keys(openat).sort((a, b) => a - b).forEach(k => (byBeat[k] = round1(openat[k])));
  return {
    lines: [
      `routes ${routes} max interest ${maxi}`,
      `random player (random lines, random ask beat) gets number: ${(100 * num).toFixed(1)}%`,
      `routes where a window ever opens: ${(100 * ever).toFixed(1)}%`,
      `first window by beat ${pyDict(byBeat)}`,
      `safe-only number states ${safeNum} blunt successes ${blunt}`,
      pyDict(reach, true)
    ]
  };
}
/* print like Python's dict repr so the two outputs can be compared line for line */
function pyDict(o, quoteKeys) {
  return "{" + Object.entries(o).map(([k, v]) => (quoteKeys ? `'${k}'` : k) + ": " + (Number.isInteger(v) && !quoteKeys ? v.toFixed(1) : v)).join(", ") + "}";
}
function checkPy(file) {
  try { return execFileSync("python3", [path.join(ROOT, "tools/check.py"), path.join(ROOT, file)]).toString().trim().split("\n"); }
  catch (e) { return null; }
}

/* ---------- part 2: endings and scores ---------- */
function endingStats(sc) {
  const per = {}, firstFull = [], afterBeat = {};
  let total = 0, bluntYes = 0, safeOnlyNumber = 0, safeOnlyDecisions = 0;
  Object.keys(E.BANDS).forEach(e => (per[e] = { n: 0, min: Infinity, max: -Infinity, sum: 0, ex: null, temps: [0, 0, 0, 0] }));
  const visit = (end, route, how) => {
    total++;
    const r = end.result, p = per[r.ending];
    p.n++; p.sum += r.score; p.min = Math.min(p.min, r.score); p.max = Math.max(p.max, r.score); p.temps[r.temperature]++;
    if (!p.ex || route.length < p.ex.route.length) p.ex = { route: route.slice(), how, score: r.score };
    const k = end.beatsPlayed;
    (afterBeat[k] = afterBeat[k] || {})[r.ending] = (afterBeat[k][r.ending] || 0) + 1;
    if (how.startsWith("blunt") && r.ending === "number") bluntYes++;
    if (end.picks.every(x => x.style === "safe")) { safeOnlyDecisions++; if (r.ending === "number") safeOnlyNumber++; }
    if (k === 1 && (r.ending === "number" || r.ending === "cleanExit")) firstFull.push(`[${route.map(i => i + 1)}] ${how} → ${r.ending}`);
  };
  const rec = (s, route) => {
    if (E.canDecide(sc, s)) {
      const d = atDecision(sc, s);
      DECISIONS.forEach(k => outcomes(sc, d, k).forEach(([b, end]) => visit(end, route, k + (b ? " → " + b : ""))));
    }
    if (E.mustDecide(sc, s)) return;
    const shown = E.present(sc, s);
    sc.beats[s.beatsPlayed].choices.forEach((c, i) => rec(E.choose(sc, shown, c), [...route, i]));
  };
  rec(E.newRun(sc), []);
  return { per, total, bluntYes, safeOnlyNumber, safeOnlyDecisions, firstFull, afterBeat };
}
/* random play: uniform lines; after each beat decide with probability 1/3 (forced after the last);
   uniform decision; backup 50/50 */
function randomPlay(sc, N = 200000, seed = 7) {
  const rng = mulberry(seed), out = {};
  for (let i = 0; i < N; i++) {
    let s = E.newRun(sc);
    for (;;) {
      if (E.canDecide(sc, s) && (E.mustDecide(sc, s) || rng() < 1 / 3)) {
        s = decideOne(sc, atDecision(sc, s), DECISIONS[Math.floor(rng() * 4)]);
        if (s.phase === "backup") s = E.backup(sc, s, rng() < .5 ? "insta" : "bow");
        break;
      }
      s = E.present(sc, s);
      const ch = sc.beats[s.beatsPlayed].choices;
      s = E.choose(sc, s, ch[Math.floor(rng() * ch.length)]);
    }
    out[s.result.ending] = (out[s.result.ending] || 0) + 1;
  }
  Object.keys(out).forEach(k => (out[k] /= N));
  return out;
}
/* a good-faith player: best-reading line each beat (most good, then largest delta), asks for the number
   the first time she shows the open signal, else heads out at the end */
function attentivePlayer(sc) {
  let s = E.newRun(sc);
  while (!E.mustDecide(sc, s)) {
    s = E.present(sc, s);
    if (s.beatsPlayed && s.shown[s.beatsPlayed] && s.shown[s.beatsPlayed].kind === "open") return E.ask(sc, s, "number");
    const best = E.choicesFor(sc, s).map(c => ({ c, r: E.resolve(sc, s, c) }))
      .sort((a, b) => (b.r.tag === "good") - (a.r.tag === "good") || b.r.d - a.r.d)[0].c;
    s = E.choose(sc, s, sc.beats[s.beatsPlayed].choices.find(x => x.id === best.id));
  }
  return E.headOut(sc, s);
}

/* ---------- checks ---------- */
function report(file) {
  const sc = JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
  const errs = E.validate(sc);
  const R = { file, name: sc.char.name, title: sc.title, errors: errs, checks: [] };
  if (errs.length) return R;
  const ok = (pass, label, detail) => R.checks.push({ pass, label, detail: detail || "" });

  const js = checkStats(sc).lines, py = checkPy(file);
  R.checkPy = { js, py };
  ok(!!py && py.join("\n") === js.join("\n"), "engine reproduces tools/check.py's stats exactly", py ? "" : "python3 not available");

  const st = endingStats(sc), rp = randomPlay(sc);
  R.endings = st; R.random = rp;
  const missing = Object.keys(E.BANDS).filter(e => !st.per[e].n);
  ok(!missing.length, "every ending is reachable", missing.length ? "missing: " + missing.join(", ") : "");
  ok(st.bluntYes > 0, "a blunt ask can succeed", `${st.bluntYes} route × decision outcomes`);
  ok(st.safeOnlyNumber === 0, "only-safe play never gets the number", `${st.safeOnlyDecisions} all-safe outcomes, ${st.safeOnlyNumber} got it`);
  ok(!st.firstFull.length, "no full win (number or clean exit) after only beat 1", st.firstFull.slice(0, 3).join("; "));
  const bandOK = Object.entries(st.per).every(([e, p]) => !p.n || (p.min >= E.BANDS[e][0] && p.max <= E.BANDS[e][1]));
  ok(bandOK, "every score stays inside its ending's band");
  ok((rp.number || 0) < .25, "random play gets the number well under 25%", pct(rp.number || 0));
  const att = attentivePlayer(sc);
  R.attentive = att;
  ok(att.result.ending === "number", "a player who reads her and asks on the open signal gets the number",
     `[${att.picks.map(p => p.id).join(", ")}] → ${att.result.name} ${att.result.score}`);
  return R;
}

function text(R) {
  const out = [`## ${R.name} · ${R.title}  (${R.file})`];
  if (R.errors.length) return out.concat(["Data errors:", ...R.errors.map(e => "  - " + e)]).join("\n");
  R.checks.forEach(c => out.push(`${c.pass ? "PASS" : "FAIL"}  ${c.label}${c.detail ? " — " + c.detail : ""}`));
  out.push("", "Lines and timing (same stats as tools/check.py):", ...R.checkPy.js.map(l => "  " + l));
  if (R.checkPy.py && R.checkPy.py.join("\n") !== R.checkPy.js.join("\n")) out.push("  check.py says:", ...R.checkPy.py.map(l => "  " + l));
  const st = R.endings;
  out.push("", `Endings across every route × decision point × decision (${st.total.toLocaleString()} outcomes):`,
    "  ending               outcomes   share   score min–avg–max   band     Ice/Cool/Warm/Hot   shortest example");
  Object.entries(st.per).forEach(([e, p]) => {
    const ex = p.ex ? `picks [${p.ex.route.map(i => i + 1).join(" ")}] then ${p.ex.how} (${p.ex.score})` : "UNREACHABLE";
    out.push("  " + E.ENDING_NAMES[e].padEnd(20) + String(p.n).padStart(9) + pct(p.n / st.total).padStart(8) +
      (p.n ? `   ${p.min}–${Math.round(p.sum / p.n)}–${p.max}` : "   –").padEnd(20) + `${E.BANDS[e].join("–")}`.padEnd(9) +
      p.temps.join("/").padEnd(20) + ex);
  });
  out.push("", "Endings by when you decide (after beat N):");
  Object.keys(st.afterBeat).forEach(k => {
    const row = st.afterBeat[k], n = Object.values(row).reduce((a, b) => a + b, 0);
    out.push(`  beat ${k}: ` + Object.entries(row).sort((a, b) => b[1] - a[1]).map(([e, c]) => `${E.ENDING_NAMES[e]} ${pct(c / n)}`).join(" · "));
  });
  out.push("", "Random play (uniform lines, 1/3 chance to decide after each beat, uniform decision, backup 50/50):",
    "  " + Object.entries(R.random).sort((a, b) => b[1] - a[1]).map(([e, v]) => `${E.ENDING_NAMES[e]} ${pct(v)}`).join(" · "));
  return out.join("\n");
}

const reports = targets.map(report);
if (asJSON) console.log(JSON.stringify(reports.map(r => ({ file: r.file, errors: r.errors, checks: r.checks,
  endings: r.endings && Object.fromEntries(Object.entries(r.endings.per).map(([e, p]) => [e, { n: p.n, min: p.min, max: p.max }])) }))));
else console.log(reports.map(text).join("\n\n"));
process.exitCode = reports.some(r => r.errors.length || r.checks.some(c => !c.pass)) ? 1 : 0;
