/* node --test test/*.test.js */
const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const E = require("../src/engine.js");
const maya = require("../data/maya.json");

const ROOT = path.join(__dirname, "..");
const B = id => maya.beats.findIndex(b => b.id === id);
const C = (k, id) => maya.beats[k].choices.find(c => c.id === id);
/* play choice ids in order, showing each beat first like the UI does */
function play(sc, ids, s = E.newRun(sc)) {
  ids.forEach(id => {
    s = E.present(sc, s);
    const c = sc.beats[s.beatsPlayed].choices.find(x => x.id === id);
    if (!c) throw new Error("no choice " + id + " on beat " + (s.beatsPlayed + 1));
    s = E.choose(sc, s, c);
  });
  return s;
}
/* a scenario copy with profile/field overrides, for rule tests independent of Maya's numbers */
const tweak = (over = {}) => {
  const sc = JSON.parse(JSON.stringify(maya));
  Object.assign(sc.profile, over.profile || {});
  if (over.window) Object.assign(sc.profile.window, over.window);
  if (over.start != null) sc.start = over.start;
  return sc;
};

test("maya.json passes validation", () => {
  assert.deepEqual(E.validate(maya), []);
});

test("every route matches tools/check.py beat by beat", () => {
  const ref = JSON.parse(execFileSync("python3", [path.join(ROOT, "tools/routes.py"), path.join(ROOT, "data/maya.json")],
    { maxBuffer: 64 << 20 }).toString());
  let n = 0;
  const rec = (s, k, route) => {
    maya.beats[k].choices.forEach((c, ci) => {
      const s2 = E.choose(maya, E.present(maya, s), c);
      const r = route.concat([[ci, s2.interest, s2.lastSpark, s2.open, E.timingClass(maya, s2), s2.opened, s2.expired,
        s2.safeStreak, s2.creep, s2.good, s2.miss]]);
      if (k + 1 < maya.beats.length) rec(s2, k + 1, r);
      else { assert.deepEqual(r, ref[n], "route " + n + " [" + r.map(x => x[0] + 1).join(" ") + "]"); n++; }
    });
  };
  rec(E.newRun(maya), 0, []);
  assert.equal(n, ref.length);
  assert.equal(n, 4096);
});

/* ---- styles and staleness ---- */
test("style multiplier rounds down and applies to positive deltas only", () => {
  const s = play(maya, ["therapy"]);                       // playful 10 × 1.25 = 12.5 → 12
  assert.equal(s.interest, 52);
  const r = E.resolve(maya, E.newRun(maya), C(0, "pretty")); // bold −12 stays −12
  assert.equal(r.d, -12);
});
test("safe streak: full, half, then −4; a non-safe line resets it", () => {
  const sc = tweak();
  let s = play(sc, ["guess"]);                               // safe #1 full: +6
  assert.equal(s.interest, 46); assert.equal(s.safeStreak, 1);
  s = play(sc, ["ahead"], s);                                // safe #2 half: floor(9/2)=4
  assert.equal(s.interest, 50); assert.equal(s.safeStreak, 2);
  s = play(sc, ["name"], s);                                 // safe #3: −4
  assert.equal(s.interest, 46); assert.equal(s.safeStreak, 3);
  s = play(sc, ["pin"], s);                                  // curious resets
  assert.equal(s.safeStreak, 0);
});
test("staleness only changes positive safe deltas (a negative safe line still counts toward the streak)", () => {
  let s = play(maya, ["guess", "rough"]);                    // rough is safe −6: unchanged
  assert.equal(s.interest, 40);
  assert.equal(s.safeStreak, 2);
});
test("staleness 'zero' and longer lists work", () => {
  const sc = tweak({ profile: { staleness: ["full", "zero"] } });
  assert.equal(play(sc, ["guess", "ahead"]).interest, 46);
  const sc2 = tweak({ profile: { staleness: ["full", "full", "half", -2] } });
  const s = play(sc2, ["guess", "ahead", "name", "here"]);    // 6, 9, floor(4/2)=2, −2
  assert.equal(s.interest, 40 + 6 + 9 + 2 - 2);
});

/* ---- state-dependent choices ---- */
test("dIf uses its hi branch at or above min, lo (miss) below", () => {
  const lo = E.resolve(maya, E.newRun(maya), C(0, "recommend"));
  assert.equal(lo.tag, "miss"); assert.equal(lo.d, -5); assert.equal(lo.r, "I'll… read the board.");
  const s = { ...E.newRun(maya), interest: 50 };
  const hi = E.resolve(maya, s, C(0, "recommend"));
  assert.equal(hi.tag, "good"); assert.equal(hi.d, 10); assert.equal(hi.r, "Bossy. Fine, I'll risk it.");
});

/* ---- memory tags and callbacks ---- */
test("sets adds a memory tag once; alt replaces its choice when the tag is set", () => {
  const without = play(maya, ["guess", "ahead"]);
  const plain = E.choicesFor(maya, without).find(c => c.id === "myra");
  assert.equal(plain.t, "Myra. Mysterious. New name, new life.");
  const s = play(maya, ["therapy", "ahead"]);
  assert.deepEqual(s.tags, ["therapy_joke", "let_ahead"]);
  const cb = E.choicesFor(maya, s).find(c => c.id === "myra");
  assert.equal(cb.t, "Is Myra also in therapy, or just the latte?");
  assert.equal(cb.callback, true);
  assert.equal(cb.spark, true);          // kept from the base choice
  assert.equal(cb.sets, "myra");
  assert.equal(cb.needs, undefined);
  const after = E.choose(maya, E.present(maya, s), maya.beats[2].choices[0]);
  const pk = after.picks[2];
  assert.equal(pk.t, cb.t); assert.equal(pk.callback, true);
  assert.equal(pk.r, "Myra's doing great. Myra has boundaries.");
  assert.ok(after.tags.includes("myra"));
});
test("every beat offers 3–4 choices after callbacks", () => {
  const s = play(maya, ["therapy", "call", "myra", "pin", "rename"]);
  maya.beats.forEach((b, k) => assert.ok(E.choicesFor(maya, s, k).length >= 3 && E.choicesFor(maya, s, k).length <= 4));
});

/* ---- openers and signals ---- */
test("opener: mood buckets, neutral fallback, stage directions", () => {
  const s0 = E.newRun(maya);
  assert.deepEqual(E.opener(maya, s0, 0), { kind: "neutral", text: "Okay, what is a “Cloud Velvet Moment”?", stage: false });
  assert.equal(E.opener(maya, { ...s0, interest: 20 }, 0).kind, "neutral");   // beat 1 has only a neutral opener
  assert.equal(E.opener(maya, { ...s0, interest: 52 }, 1).kind, "warm");
  assert.equal(E.opener(maya, { ...s0, interest: 70 }, 1).kind, "warm");      // happy uses warm
  const closed = E.opener(maya, { ...s0, interest: 20 }, 2);
  assert.equal(closed.kind, "closed"); assert.equal(closed.stage, true);
});
test("opener priority: closing signal > open signal > mood; each signal shows once", () => {
  const s0 = E.newRun(maya);
  assert.equal(E.opener(maya, { ...s0, open: true, opened: 1, interest: 60 }, 2).text, maya.signals.open);
  assert.equal(E.opener(maya, { ...s0, open: true, opened: 1, interest: 60 }, 3).kind, "warm");   // still open: back to mood
  assert.equal(E.opener(maya, { ...s0, open: false, opened: 1, expired: 2, interest: 60 }, 3).text, maya.signals.closing);
  assert.equal(E.opener(maya, { ...s0, open: false, opened: 1, expired: 2, interest: 60 }, 4).kind, "warm");
  /* on a real route */
  let s = play(maya, ["therapy", "ahead"]);
  assert.equal(E.present(maya, s).shown[2].kind, "open");
  s = play(maya, ["name", "here"], s);
  assert.equal(s.shown[3].kind, "warm");
  assert.equal(E.present(maya, s).shown[4].kind, "closing");
});
test("present records a closing signal for the Clean exit rule (closing signal, or closed opener on beats 5–6)", () => {
  const s0 = E.newRun(maya);
  assert.equal(E.present(maya, { ...s0, interest: 20, beatsPlayed: 3 }, 3).closingSeen, false);
  assert.equal(E.present(maya, { ...s0, interest: 20, beatsPlayed: 4 }, 4).closingSeen, true);
  assert.equal(E.present(maya, { ...s0, opened: 0, expired: 1, beatsPlayed: 2 }, 2).closingSeen, true);
});

/* ---- the window ---- */
test("window opens with a spark at min, lasts `length` beats from the latest spark", () => {
  let s = play(maya, ["therapy"]);            // 52: spark but below min
  assert.equal(s.open, false);
  s = play(maya, ["ahead"], s);               // 61 + spark → opens on beat 2
  assert.equal(s.open, true); assert.equal(s.opened, 1); assert.equal(s.picks[1].windowEvent, "opened");
  s = play(maya, ["name"], s);                // no spark: 1 beat since spark < 2 → still open
  assert.equal(s.open, true);
  s = play(maya, ["here"], s);                // 2 beats since spark → closes
  assert.equal(s.open, false); assert.equal(s.expired, 3); assert.equal(s.picks[3].windowEvent, "closed");
});
test("a new spark extends the window but never past maxOpenBeats from when it opened", () => {
  const s = play(maya, ["therapy", "ahead", "myra", "pin"]);     // opened beat 2, sparks on 2, 3, 4
  assert.equal(s.open, true);
  const s5 = play(maya, ["rename"], s);                            // 4th open beat: maxOpenBeats 3 closes it
  assert.equal(s5.open, false); assert.equal(s5.expired, 4);
  const sc = tweak({ window: { maxOpenBeats: 10 } });
  assert.equal(play(sc, ["therapy", "ahead", "myra", "pin", "rename"]).open, true);
});
test("reopens false: only the first window counts; a creep pick shuts it", () => {
  const s = play(maya, ["therapy", "ahead", "name", "here", "rename"]); // expired on beat 4, spark on 5 doesn't reopen
  assert.equal(s.open, false);
  assert.equal(s.lastSpark, 1);                // sparks after expiry don't count (check.py)
  const c = play(maya, ["therapy", "ahead", "name", "pin", "answer", "follow"]);
  assert.equal(c.open, false); assert.equal(E.timingClass(maya, c), "off");
});

/* ---- timing class ---- */
test("timing: open, close call (early: no spark yet / late: expired one beat ago), off", () => {
  assert.equal(E.timingClass(maya, play(maya, ["therapy", "ahead"])), "open");
  const early = play(maya, ["guess", "call"]);              // 53, no spark yet, ≥ 47
  assert.equal(early.lastSpark, null); assert.equal(E.timingClass(maya, early), "close");
  const late = play(maya, ["therapy", "ahead", "name", "here"]);
  assert.equal(late.expired, 3); assert.equal(E.timingClass(maya, late), "close");
  const later = play(maya, ["therapy", "ahead", "name", "here", "rename"]);
  assert.equal(E.timingClass(maya, later), "off");          // expired two beats ago
  const sparkLow = play(maya, ["therapy"]);                 // spark, below min, not expired
  assert.equal(E.timingClass(maya, sparkLow), "off");
  assert.equal(E.timingClass(maya, play(maya, ["pretty", "ahead", "myra"])), "off"); // creep earlier
});

/* ---- asks ---- */
test("number: open yes; close call → backup; off → polite no", () => {
  const yes = E.ask(maya, play(maya, ["therapy", "ahead"]), "number");
  assert.equal(yes.result.ending, "number"); assert.equal(E.endingLine(maya, yes.result.line), maya.endings.number[0]);
  const close = E.ask(maya, play(maya, ["guess", "call"]), "number");
  assert.equal(close.phase, "backup"); assert.equal(close.result, null);
  assert.equal(close.asks[0].line, "numberCloseNo");
  const off = E.ask(maya, play(maya, ["therapy"]), "number");
  assert.equal(off.result.ending, "politeNo"); assert.equal(off.result.line, "politeNo");
});
test("backup: Instagram yes needs instaMin and a spark; second no; bow out; the clue", () => {
  const late = play(maya, ["therapy", "ahead", "name", "here"]);       // spark, 58
  const a = E.ask(maya, late, "number");
  assert.equal(a.firstNo, "warm");
  assert.equal(E.backup(maya, a, "insta").result.ending, "instaBackup");
  assert.equal(E.backup(maya, a, "bow").result.ending, "bowedOut");
  const early = E.ask(maya, play(maya, ["guess", "call"]), "number"); // no spark yet
  assert.equal(early.firstNo, "cool");
  const no2 = E.backup(maya, early, "insta");
  assert.equal(no2.result.ending, "secondNo"); assert.equal(no2.result.line, "instaNo");
  assert.equal(no2.result.temperature, 0);
});
test("Instagram first ask: open needs instaMin; close needs instaMin and a spark", () => {
  const sc = tweak({ profile: { instaMin: 70 } });
  assert.equal(E.ask(sc, play(sc, ["therapy", "ahead"]), "insta").result.ending, "politeNo"); // 61 < 70
  assert.equal(E.ask(maya, play(maya, ["therapy", "ahead"]), "insta").result.ending, "insta");
  assert.equal(E.ask(maya, play(maya, ["therapy", "ahead", "name", "here"]), "insta").result.ending, "insta"); // late, spark
  const early = E.ask(maya, play(maya, ["guess", "call"]), "insta");                         // close, no spark
  assert.equal(early.result.ending, "politeNo"); assert.equal(early.result.line, "instaNo");
});
test("blunt: yes only when open and interest ≥ bluntMin; never a backup", () => {
  const open70 = play(maya, ["therapy", "ahead", "myra"]);       // 72, open
  assert.equal(E.ask(maya, open70, "blunt").result.ending, "number");
  assert.equal(E.ask(maya, open70, "blunt").result.line, "bluntYes");
  const open61 = play(maya, ["therapy", "ahead"]);
  assert.equal(E.ask(maya, open61, "blunt").result.line, "bluntNo");
  const close = E.ask(maya, play(maya, ["guess", "call"]), "blunt");
  assert.equal(close.phase, "over"); assert.equal(close.result.ending, "politeNo");
});
test("a creep pick never gets a backup (timing is off)", () => {
  const s = E.ask(maya, play(maya, ["pretty", "ahead", "myra"]), "number");
  assert.equal(s.phase, "over"); assert.equal(s.result.ending, "politeNo");
});
test("decisions only after beat 1; The Moment is forced after the last beat", () => {
  assert.throws(() => E.ask(maya, E.newRun(maya), "number"));
  assert.equal(E.canDecide(maya, E.newRun(maya)), false);
  const s = play(maya, ["therapy"]);
  assert.equal(E.canDecide(maya, s), true); assert.equal(E.mustDecide(maya, s), false);
  const all = play(maya, ["therapy", "ahead", "myra", "pin", "rename", "door"]);
  assert.equal(E.mustDecide(maya, all), true);
  assert.throws(() => E.choose(maya, all, maya.beats[5].choices[0]));
});

/* ---- exits ---- */
test("head out: open → missed; 3+ beats, expired window or closing signal → clean exit; else left early", () => {
  assert.equal(E.headOut(maya, play(maya, ["therapy", "ahead"])).result.ending, "missed");
  assert.equal(E.headOut(maya, play(maya, ["therapy"])).result.ending, "leftEarly");
  assert.equal(E.headOut(maya, play(maya, ["guess", "call", "name"])).result.ending, "cleanExit");
  const sc = tweak({ window: { length: 1 } });             // opens on beat 2, expires on beat 3
  const s = play(sc, ["therapy", "ahead", "name"]);
  assert.equal(s.expired, 2);
  const two = { ...play(maya, ["guess", "call"]), closingSeen: true };
  assert.equal(E.headOut(maya, two).result.ending, "cleanExit");
});
test("a creep pick turns a later clean exit into left early", () => {
  const s = E.headOut(maya, play(maya, ["pretty", "ahead", "name", "pin"]));
  assert.equal(s.result.ending, "leftEarly");
  assert.ok(s.result.score >= 35 && s.result.score <= 50);
});

/* ---- score and temperature ---- */
test("score: floor + clamp(mid + 5×good − 5×miss − 12×creep)", () => {
  const s = E.ask(maya, play(maya, ["therapy", "ahead"]), "number");   // 2 good
  assert.equal(s.result.score, 80 + 10 + 10);
  const m = E.ask(maya, play(maya, ["recommend", "rough"]), "number");   // 2 miss → polite no
  assert.equal(m.result.ending, "politeNo"); assert.equal(m.result.score, 15 + 13 - 10);
  assert.equal(E.score("cleanExit", { good: 9, miss: 0, creep: 0 }), 100);
  assert.equal(E.score("politeNo", { good: 0, miss: 0, creep: 3 }), 15);
});
test("2+ creep picks: Screenshotted overrides everything, Ice Cold", () => {
  const s = play(maya, ["pretty", "ahead", "myra", "pin", "rename", "follow"]);
  const r = E.headOut(maya, s).result;
  assert.equal(r.ending, "screenshotted"); assert.equal(r.temperature, 0); assert.equal(r.line, "screenshotted");
  assert.ok(r.score >= 0 && r.score <= 15);
});
test("temperature from final interest; polite no caps at Cool", () => {
  assert.deepEqual([20, 35, 50, 65].map(i => E.temperature("number", i)), [0, 1, 2, 3]);
  assert.equal(E.temperature("politeNo", 80), 1);
  assert.equal(E.temperature("secondNo", 80), 0);
  assert.equal(E.TEMPS[E.temperature("cleanExit", 66)], "Hot");
});

/* ---- scripted text ---- */
test("group chat: parses speakers, follows use:<key>", () => {
  assert.deepEqual(E.groupChat(maya, "number"), [
    { from: "me", text: "a guy in line made my morning not terrible. he has my number" },
    { from: "Dee", text: "if he texts \"hey\" you block him" }]);
  assert.deepEqual(E.groupChat(maya, "bluntYes"), E.groupChat(maya, "number"));
  assert.deepEqual(E.groupChat(maya, "bluntNo"), E.groupChat(maya, "politeNo"));
  const insta1 = E.ask(maya, play(maya, ["guess", "call"]), "insta");
  assert.deepEqual(E.resultChat(maya, insta1), E.groupChat(maya, "politeNo"));
});
test("timeline tags are relative; timing story", () => {
  const s = E.headOut(maya, play(maya, ["therapy", "ahead", "name", "here", "rename"]));
  assert.deepEqual(s.picks.map(p => p.after), [52, 61, 63, 59, 67]);   // name: safe #2 half; here: safe #3 −4
  assert.deepEqual(s.picks.map(E.pickTag), ["Hotter", "Hotter", "Hotter", "Cooler", "Hotter"]);
  assert.equal(E.pickTag({ before: 50, after: 50 }), "Holding");
  const st = E.timingStory(maya, s);
  assert.equal(st.kind, "late"); assert.equal(st.openedAfter.id, "ahead"); assert.equal(st.closedAfter.id, "here");
  assert.equal(st.beatsLate, 2);
  assert.equal(E.timingStory(maya, E.ask(maya, play(maya, ["therapy", "ahead"]), "number")).kind, "inWindow");
  assert.equal(E.timingStory(maya, E.ask(maya, play(maya, ["guess", "call"]), "number")).kind, "early");
});
test("engine never mutates its inputs", () => {
  const frozen = JSON.stringify(maya), s0 = E.newRun(maya), snap = JSON.stringify(s0);
  play(maya, ["therapy", "ahead", "myra"], s0);
  assert.equal(JSON.stringify(maya), frozen); assert.equal(JSON.stringify(s0), snap);
});
