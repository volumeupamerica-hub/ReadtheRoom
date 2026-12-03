// Run: node --test test/
const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../src/engine.js");

/* fixture: Maya's profile, simple choices so each rule can be tested on its own */
const PROFILE = {
  styleMult: { safe: 1, curious: 1, playful: 1.25, bold: 1.25 },
  boldMin: 50, staleness: ["full", "half", -4],
  window: { min: 55, length: 2, reopens: false }, instaMin: 50, bluntMin: 70
};
const line = (style, d, tag, extra = {}) => ({ t: `${style} ${d} ${tag}`, style, d, tag, r: "", c: "c", why: "w", ...extra });
const C = {
  safe5: line("safe", 5, "ok"),
  safe10: line("safe", 10, "good"),
  curious10: line("curious", 10, "good"),
  spark: line("curious", 4, "good", { spark: true }),
  sparkMiss: line("curious", -3, "miss", { spark: true }),
  playful8: line("playful", 8, "good"),
  miss: line("playful", -6, "miss"),
  creep: line("bold", -10, "creep"),
  none: line("curious", 0, "ok"),
  bold: line("bold", 8, "good", { spark: true, lo: { d: -5, r: "", c: "lo", why: "lo" } }),
  cond: { t: "cond", style: "safe", spark: true, dIf: { min: 50, hi: 6, lo: -4 }, rHi: "", cHi: "hi", whyHi: "hi", rLo: "", cLo: "lo", whyLo: "lo" }
};
const beat = (signal) => ({ npc: "x", signal, choices: [C.safe5, C.curious10, C.miss] });
const END = {
  number: { yes: ["n-yes", ""], close: { warm: ["close-warm", ""], cool: ["close-cool", ""] }, no: ["n-no", ""] },
  insta: { yes: ["i-yes", ""], no: ["i-no", ""] }, blunt: { yes: ["b-yes", ""], no: ["b-no", ""] },
  exit: { clean: ["clean", ""], missed: ["missed", ""], leftEarly: ["early", ""], bowedOut: ["bow", ""] }
};
const sc = (start, over = {}) => ({ id: "t", start, profile: { ...PROFILE, ...over.profile },
  beats: over.beats || [beat(), beat(), beat(), beat(), beat(), beat()], end: END });
const play = (s0, scn, ...cs) => cs.reduce((s, c) => E.choose(scn, s, c), s0);

test("mood and temperature buckets use 65 / 50 / 35", () => {
  assert.deepEqual([34, 35, 49, 50, 64, 65].map(E.bucket), [0, 1, 1, 2, 2, 3]);
});

test("style multiplier applies to positive deltas only, rounded down", () => {
  const s = sc(40), r = E.newRun(s);
  assert.equal(E.resolve(s, r, C.playful8).d, 10);          // 8 × 1.25
  assert.equal(E.resolve(s, r, line("playful", 7, "good")).d, 8); // 8.75 → 8
  assert.equal(E.resolve(s, r, C.miss).d, -6);              // negatives untouched
});

test("staleness: full, half, then fixed −4; resets on a non-safe line", () => {
  const s = sc(40);
  let r = E.newRun(s);
  r = E.choose(s, r, C.safe10); assert.equal(r.interest, 50);   // full
  r = E.choose(s, r, C.safe10); assert.equal(r.interest, 55);   // half
  r = E.choose(s, r, C.safe10); assert.equal(r.interest, 51);   // −4
  r = E.choose(s, r, C.safe10); assert.equal(r.interest, 47);   // still −4
  r = E.choose(s, r, C.none);   assert.equal(r.safeStreak, 0);
  r = E.choose(s, r, C.safe10); assert.equal(r.interest, 57);   // full again
});

test("staleness leaves negative safe deltas alone", () => {
  const s = sc(40);
  const r = play(E.newRun(s), s, C.safe5, C.safe5, C.safe5);
  const neg = line("safe", -3, "miss");
  assert.equal(E.resolve(s, r, neg).d, -3);
});

test("June-style staleness: full, full, half, then −2", () => {
  const s = sc(30, { profile: { staleness: ["full", "full", "half", -2] } });
  const r = play(E.newRun(s), s, C.safe10, C.safe10, C.safe10, C.safe10);
  assert.equal(r.interest, 30 + 10 + 10 + 5 - 2);
});

test("bold below boldMin misfires to its low branch as a miss", () => {
  const s = sc(45), r = E.newRun(s);
  const lo = E.resolve(s, r, C.bold);
  assert.equal(lo.tag, "miss"); assert.equal(lo.d, -5); assert.equal(lo.spark, false); assert.ok(lo.boldMisfire);
  const hi = E.resolve(s, { ...r, interest: 50 }, C.bold);
  assert.equal(hi.tag, "good"); assert.equal(hi.d, 10); assert.equal(hi.spark, true);
});

test("dIf lines branch on interest; only the good branch sparks", () => {
  const s = sc(49);
  assert.equal(E.resolve(s, E.newRun(s), C.cond).tag, "miss");
  assert.equal(E.resolve(s, E.newRun(s), C.cond).spark, false);
  const s2 = sc(50);
  assert.equal(E.resolve(s2, E.newRun(s2), C.cond).tag, "good");
  assert.equal(E.resolve(s2, E.newRun(s2), C.cond).spark, true);
});

test("a spark on a line that resolves as a miss doesn't count", () => {
  const s = sc(60);
  const r = play(E.newRun(s), s, C.sparkMiss);
  assert.equal(r.hadSpark, false); assert.equal(r.windowOpen, false);
});

test("window: needs spark + interest ≥ min, lasts `length` beats counting the spark beat as 0", () => {
  const s = sc(52);
  let r = play(E.newRun(s), s, C.spark);          // 56, spark at beat 1
  assert.equal(r.windowOpen, true); assert.equal(r.picks[0].windowEvent, "opened");
  r = E.choose(s, r, C.none);                     // 1 beat since spark
  assert.equal(r.windowOpen, true);
  r = E.choose(s, r, C.none);                     // 2 beats since: closed (length 2)
  assert.equal(r.windowOpen, false); assert.equal(r.windowExpired, true); assert.equal(r.expiredAtBeat, 3);
  assert.equal(r.picks[2].windowEvent, "closed");
});

test("window: interest below min keeps it shut even with a spark", () => {
  const s = sc(40);
  const r = play(E.newRun(s), s, C.spark);
  assert.equal(r.hadSpark, true); assert.equal(r.windowOpen, false);
});

test("window: a creep pick shuts it for good", () => {
  const s = sc(70);
  const r = play(E.newRun(s), s, C.creep, C.spark);
  assert.equal(r.windowOpen, false); assert.equal(E.timingClass(s, r), "off");
});

test("window: reopens:false means a second spark can't reopen it; reopens:true can", () => {
  const no = sc(52);
  let r = play(E.newRun(no), no, C.spark, C.none, C.none, C.spark);
  assert.equal(r.windowOpen, false);
  const yes = sc(52, { profile: { window: { min: 55, length: 2, reopens: true } } });
  r = play(E.newRun(yes), yes, C.spark, C.none, C.none, C.spark);
  assert.equal(r.windowOpen, true);
});

test("timing: open / close-early / close-late / off", () => {
  const s = sc(52);
  // close (early): interest ≥ 47 and no spark yet
  let r = play(E.newRun(s), s, C.none);
  assert.equal(E.timingClass(s, r), "close"); assert.equal(E.timingDetail(s, r), "slightlyEarly");
  // open
  r = play(E.newRun(s), s, C.spark);
  assert.equal(E.timingClass(s, r), "open");
  // close (late): expired exactly one beat ago
  r = play(E.newRun(s), s, C.spark, C.none, C.none);
  assert.equal(E.timingClass(s, r), "close"); assert.equal(E.timingDetail(s, r), "slightlyLate");
  // off: expired two beats ago
  r = E.choose(s, r, C.none);
  assert.equal(E.timingClass(s, r), "off"); assert.equal(E.timingDetail(s, r), "late");
  // off: too cold, no spark
  const cold = sc(40);
  assert.equal(E.timingClass(cold, play(E.newRun(cold), cold, C.none)), "off");
});

test("number ask: open = yes; close = backup choice; off = polite no", () => {
  const s = sc(52);
  let r = E.ask(s, play(E.newRun(s), s, C.spark), "number");
  assert.equal(r.result.ending, "number");
  r = E.ask(s, play(E.newRun(s), s, C.none), "number");
  assert.equal(r.phase, "backup"); assert.equal(r.firstNo, "cool");      // no spark → backup will fail
  assert.equal(E.endLine(s, r)[0], "close-cool");
  const cold = sc(40);
  r = E.ask(cold, play(E.newRun(cold), cold, C.none), "number");
  assert.equal(r.result.ending, "no");
});

test("instagram backup: yes only with a spark and interest ≥ instaMin; bow out always available", () => {
  const s = sc(52);
  const late = play(E.newRun(s), s, C.spark, C.none, C.none);           // close-late, 56, had spark
  let r = E.ask(s, late, "number");
  assert.equal(r.firstNo, "warm"); assert.equal(E.endLine(s, r)[0], "close-warm");
  assert.equal(E.backup(s, r, "insta").result.ending, "instaBackup");
  assert.equal(E.backup(s, r, "bow").result.ending, "bowedOut");
  const early = E.ask(s, play(E.newRun(s), s, C.none), "number");       // close-early, no spark
  const second = E.backup(s, early, "insta");
  assert.equal(second.result.ending, "secondNo"); assert.equal(second.result.temperature, 0);
});

test("instagram first ask: open needs instaMin; close needs instaMin and a spark", () => {
  const s = sc(52);
  assert.equal(E.ask(s, play(E.newRun(s), s, C.spark), "insta").result.ending, "insta");
  assert.equal(E.ask(s, play(E.newRun(s), s, C.none), "insta").result.ending, "no");             // close, no spark
  assert.equal(E.ask(s, play(E.newRun(s), s, C.spark, C.none, C.none), "insta").result.ending, "insta"); // close-late
  const hiMin = sc(52, { profile: { instaMin: 60 } });
  assert.equal(E.ask(hiMin, play(E.newRun(hiMin), hiMin, C.spark), "insta").result.ending, "no");
});

test("blunt: only open and ≥ bluntMin; close call is a no with no backup", () => {
  const s = sc(66);
  let r = E.ask(s, play(E.newRun(s), s, C.spark), "blunt");       // 70, open
  assert.equal(r.result.ending, "number"); assert.equal(r.result.blunt, true);
  const s2 = sc(60);
  r = E.ask(s2, play(E.newRun(s2), s2, C.spark), "blunt");        // 64, open but < 70
  assert.equal(r.result.ending, "no");
  r = E.ask(s2, play(E.newRun(s2), s2, C.none), "blunt");         // close
  assert.equal(r.phase, "over"); assert.equal(r.result.ending, "no");
});

test("head out: open = missed; 3+ beats, expired window or closing signal = clean; else left early", () => {
  const s = sc(52);
  assert.equal(E.headOut(s, play(E.newRun(s), s, C.spark)).result.ending, "missed");
  assert.equal(E.headOut(s, play(E.newRun(s), s, C.none)).result.ending, "leftEarly");
  assert.equal(E.headOut(s, play(E.newRun(s), s, C.none, C.none)).result.ending, "leftEarly");
  assert.equal(E.headOut(s, play(E.newRun(s), s, C.none, C.none, C.none)).result.ending, "cleanExit");
  // expired window after 2 beats (length-1 window)
  const short = sc(52, { profile: { window: { min: 55, length: 1, reopens: true } } });
  assert.equal(E.headOut(short, play(E.newRun(short), short, C.spark, C.none)).result.ending, "cleanExit");
  // closing signal seen on the beat being shown
  const sig = sc(52, { beats: [beat(), beat("closing"), beat(), beat()] });
  let r = play(E.newRun(sig), sig, C.none);
  r = E.present(sig, r, 1);
  assert.equal(E.headOut(sig, r).result.ending, "cleanExit");
});

test("can't ask or leave before beat 1; must decide after the last beat", () => {
  const s = sc(52, { beats: [beat(), beat()] });
  const r0 = E.newRun(s);
  assert.equal(E.canDecide(s, r0), false);
  assert.throws(() => E.ask(s, r0, "number"));
  const r2 = play(r0, s, C.none, C.none);
  assert.equal(E.mustDecide(s, r2), true);
  assert.throws(() => E.choose(s, r2, C.none));
});

test("2+ creep picks: Screenshotted overrides any ending, Ice Cold, band 0–15", () => {
  const s = sc(90);
  const r = E.ask(s, play(E.newRun(s), s, C.creep, C.creep), "number");
  assert.equal(r.result.ending, "screenshotted"); assert.equal(r.result.temperature, 0);
  assert.ok(r.result.score >= 0 && r.result.score <= 15);
  const one = E.headOut(s, play(E.newRun(s), s, C.creep, C.none, C.none));
  assert.equal(one.result.ending, "leftEarly");   // a creep pick turns a clean exit into left early
});

test("score formula: floor + clamp(round(range/2) + 5g − 5m − 12c, 0, range)", () => {
  assert.equal(E.score("number", { good: 0, miss: 0, creepCount: 0 }), 90);
  assert.equal(E.score("number", { good: 3, miss: 0, creepCount: 0 }), 100);   // capped at top
  assert.equal(E.score("insta", { good: 1, miss: 1, creepCount: 0 }), 75);
  assert.equal(E.score("bowedOut", { good: 0, miss: 0, creepCount: 0 }), 53);  // round(7.5) = 8
  assert.equal(E.score("no", { good: 0, miss: 1, creepCount: 1 }), 15);        // floored
});

test("temperature: interest buckets; polite no caps at Cool; second no is Ice Cold", () => {
  assert.equal(E.temperature("number", 70), 3);
  assert.equal(E.temperature("cleanExit", 52), 2);
  assert.equal(E.temperature("no", 70), 1);
  assert.equal(E.temperature("no", 20), 0);
  assert.equal(E.temperature("secondNo", 80), 0);
});

test("functions don't mutate the state they're given", () => {
  const s = sc(52), r = E.newRun(s), snap = JSON.stringify(r);
  E.choose(s, r, C.spark); E.headOut(s, E.choose(s, r, C.spark));
  assert.equal(JSON.stringify(r), snap);
});

test("timeline tags are relative: Hotter / Cooler / Holding", () => {
  const s = sc(50);
  const r = play(E.newRun(s), s, C.curious10, C.miss, C.none);
  assert.deepEqual(r.picks.map(E.pickTag), ["Hotter", "Cooler", "Holding"]);
});

test("timing story: in window, too late by N beats, early, after a creep", () => {
  const s = sc(52);
  const lab = { ...C.spark, label: "the egg pin" };
  let r = E.ask(s, play(E.newRun(s), s, lab), "number");
  assert.equal(E.timingStory(s, r).kind, "inWindow");
  assert.match(E.timingStory(s, r).text, /right after the egg pin/);
  r = E.ask(s, play(E.newRun(s), s, lab, C.none, C.none, C.none), "number");   // open after 1–2, closed at 3, asked after 4
  const st = E.timingStory(s, r);
  assert.equal(st.kind, "late"); assert.equal(st.openedAfter, 1); assert.equal(st.closedAfter, 2); assert.equal(st.beatsLate, 2);
  assert.match(st.text, /You stayed two beats too long/);
  assert.equal(E.timingStory(s, E.ask(s, play(E.newRun(s), s, C.none), "number")).kind, "early");
  assert.equal(E.timingStory(s, E.headOut(s, play(E.newRun(s), s, C.creep, C.none, C.none))).kind, "creep");
});
