/* Cold Approach: game engine.
   Pure functions, no DOM. Every function takes a state and returns a new one,
   so the UI, the unit tests and the balance script all share the same rules.
   Rules: docs/HANDOFF.md "How the game logic works". Numbers in the profile
   and the band table are (tunable). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.CAEngine = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const STYLES = ["safe", "curious", "playful", "bold"];
  const MAX_BEATS = 6;

  /* score bands per ending: [floor, top] (tunable) */
  const BANDS = {
    number:        [80, 100],  // Got the number (number ask or blunt ask)
    cleanExit:     [80, 100],
    insta:         [65, 85],   // Swapped Instagrams on the first ask
    instaBackup:   [55, 75],
    missed:        [45, 65],   // Missed window
    bowedOut:      [45, 60],   // Bowed out after a no
    leftEarly:     [35, 50],
    no:            [15, 40],   // Polite no
    secondNo:      [5, 25],
    screenshotted: [0, 15]
  };
  const ENDING_NAMES = {
    number: "Got the number", cleanExit: "Clean exit", insta: "Swapped Instagrams",
    instaBackup: "Instagram backup", missed: "Missed window", bowedOut: "Bowed out",
    leftEarly: "Left early", no: "Polite no", secondNo: "Second no", screenshotted: "Screenshotted"
  };
  const TEMPS = ["Ice Cold", "Cool", "Warm", "Hot"];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /* shared cutoffs for mood and temperature: 0 closed/ice, 1 neutral/cool, 2 warm, 3 happy/hot */
  const bucket = i => (i >= 65 ? 3 : i >= 50 ? 2 : i >= 35 ? 1 : 0);

  /* ---------------- state ---------------- */
  function newRun(sc) {
    return {
      interest: sc.start,
      beatsPlayed: 0,
      lastSparkBeat: null,   // beat number (1-based) of the latest spark
      hadSpark: false,
      safeStreak: 0,
      creepCount: 0,
      good: 0, miss: 0,      // counts for the score (creep is creepCount)
      windowOpen: false,     // after the latest beat
      windowExpired: false,  // a window has opened and closed
      expiredAtBeat: null,   // beat after which it closed
      closingSeen: false,    // she showed a closing signal
      picks: [],
      phase: "play",         // play | backup | over
      result: null
    };
  }

  /* call when a beat is shown to the player, so its signal counts as seen */
  function present(sc, s, beatIndex) {
    const b = sc.beats[beatIndex];
    if (!b || b.signal !== "closing" || s.closingSeen) return s;
    return { ...s, closingSeen: true };
  }

  /* ---------------- choices ---------------- */
  /* Which branch a choice takes and what it does, before multipliers.
     dIf choices branch on interest; bold lines also need interest >= boldMin. */
  function branchOf(sc, s, c) {
    let hi = true;
    if (c.dIf) hi = s.interest >= c.dIf.min;
    const boldMisfire = c.style === "bold" && s.interest < sc.profile.boldMin && hasLowBranch(c);
    if (boldMisfire) hi = false;
    if (c.dIf) {
      return hi
        ? { branch: "hi", d: c.dIf.hi, tag: c.tagHi || "good", r: c.rHi, c: c.cHi, why: c.whyHi, react: c.reactHi }
        : { branch: "lo", d: c.dIf.lo, tag: "miss", r: c.rLo, c: c.cLo, why: c.whyLo, react: c.reactLo, boldMisfire };
    }
    if (!hi) return { branch: "lo", d: c.lo.d, tag: "miss", r: c.lo.r, c: c.lo.c, why: c.lo.why, react: c.lo.react, boldMisfire };
    return { branch: "plain", d: c.d, tag: c.tag, r: c.r, c: c.c, why: c.why, react: c.react };
  }
  const hasLowBranch = c => !!(c.dIf || c.lo);

  /* effect of the nth safe line in a row on a positive delta */
  function applyStale(d, entry) {
    if (entry === "full") return d;
    if (entry === "half") return Math.floor(d / 2);
    if (entry === "zero") return 0;
    if (typeof entry === "number") return entry;   // fixed delta, e.g. -4
    throw new Error("bad staleness entry: " + entry);
  }

  /* full resolution of a pick, without changing state */
  function resolve(sc, s, c) {
    const p = sc.profile, b = branchOf(sc, s, c);
    let d = b.d;
    const mult = p.styleMult[c.style];
    if (mult == null) throw new Error("choice has no valid style: " + c.t);
    if (d > 0) d = Math.floor(d * mult);
    const safeStreak = c.style === "safe" ? s.safeStreak + 1 : 0;
    let stale = null;
    if (c.style === "safe" && d > 0) {
      const st = p.staleness;
      stale = st[Math.min(safeStreak - 1, st.length - 1)];
      d = applyStale(d, stale);
    }
    const spark = !!c.spark && b.tag === "good";
    return { ...b, d, baseD: b.d, style: c.style, act: !!c.act, spark, safeStreak, stale };
  }

  /* is the window open in this state? (spark + interest + recency + no creep + reopen rule) */
  function windowIsOpen(sc, s) {
    const w = sc.profile.window;
    if (s.creepCount > 0 || !s.hadSpark || s.interest < w.min) return false;
    if (s.beatsPlayed - s.lastSparkBeat >= w.length) return false;
    if (!w.reopens && s.windowExpired) return false;
    return true;
  }

  /* play a choice on the current beat */
  function choose(sc, s, c) {
    if (s.phase !== "play") throw new Error("not in play");
    if (s.beatsPlayed >= sc.beats.length) throw new Error("no beats left");
    const res = resolve(sc, s, c);
    const beat = s.beatsPlayed + 1;
    const before = s.interest;
    const n = {
      ...s,
      interest: clamp(s.interest + res.d, 0, 100),
      beatsPlayed: beat,
      safeStreak: res.safeStreak,
      creepCount: s.creepCount + (res.tag === "creep" ? 1 : 0),
      good: s.good + (res.tag === "good" ? 1 : 0),
      miss: s.miss + (res.tag === "miss" ? 1 : 0)
    };
    if (res.spark) { n.lastSparkBeat = beat; n.hadSpark = true; }
    const open = windowIsOpen(sc, n);
    let windowEvent = null;
    if (open && !s.windowOpen) windowEvent = "opened";
    if (!open && s.windowOpen) { windowEvent = "closed"; n.windowExpired = true; n.expiredAtBeat = beat; }
    n.windowOpen = open;
    n.picks = [...s.picks, {
      beat, t: c.t, label: c.label, act: !!c.act, style: c.style, tag: res.tag, d: res.d, r: res.r, c: res.c, why: res.why,
      react: res.react, spark: res.spark, branch: res.branch, boldMisfire: !!res.boldMisfire,
      before, after: n.interest, moodBefore: bucket(before), moodAfter: bucket(n.interest), windowEvent
    }];
    return n;
  }

  /* ---------------- timing + endings ---------------- */
  const canDecide = (sc, s) => s.phase === "play" && s.beatsPlayed >= 1;
  const mustDecide = (sc, s) => s.phase === "play" && s.beatsPlayed >= Math.min(sc.beats.length, MAX_BEATS);

  function timingClass(sc, s) {
    const w = sc.profile.window;
    if (s.creepCount > 0) return "off";
    if (s.windowOpen) return "open";
    if (s.interest >= w.min - 8) {
      if (!s.hadSpark) return "close";                                   // slightly early
      if (s.windowExpired && s.expiredAtBeat === s.beatsPlayed) return "close"; // slightly late
    }
    return "off";
  }
  /* for the timeline: early / late / never, so Results can explain the timing */
  function timingDetail(sc, s) {
    const t = timingClass(sc, s);
    if (t === "open") return "inWindow";
    if (t === "close") return s.hadSpark ? "slightlyLate" : "slightlyEarly";
    if (s.creepCount > 0) return "afterCreep";
    if (s.windowExpired) return "late";
    return s.hadSpark ? "notWarmEnough" : "early";
  }

  /* kind: "number" | "insta" | "blunt". Returns the new state; state.phase is
     "backup" after a close-call number no, else "over" with state.result set. */
  function ask(sc, s, kind) {
    if (!canDecide(sc, s)) throw new Error("can't ask yet");
    const p = sc.profile, timing = timingClass(sc, s), i = s.interest;
    const base = { ...s, askedKind: kind, askTiming: timing, askDetail: timingDetail(sc, s) };
    if (kind === "number") {
      if (timing === "open") return finish(sc, base, "number", { answer: "yes" });
      if (timing === "close") {
        const backupWorks = i >= p.instaMin && s.hadSpark;
        return { ...base, phase: "backup", firstNo: backupWorks ? "warm" : "cool" };
      }
      return finish(sc, base, "no", { answer: "no" });
    }
    if (kind === "insta") {
      const yes = i >= p.instaMin && (timing === "open" || (timing === "close" && s.hadSpark));
      return finish(sc, base, yes ? "insta" : "no", { answer: yes ? "yes" : "no" });
    }
    if (kind === "blunt") {
      const yes = timing === "open" && i >= p.bluntMin;
      return finish(sc, base, yes ? "number" : "no", { answer: yes ? "yes" : "no", blunt: true });
    }
    throw new Error("unknown ask: " + kind);
  }

  /* after a close-call no: "insta" (backup) or "bow" (bow out) */
  function backup(sc, s, pickKind) {
    if (s.phase !== "backup") throw new Error("no backup pending");
    const n = { ...s, phase: "play" };
    if (pickKind === "bow") return finish(sc, n, "bowedOut", { backup: "bow" });
    if (pickKind !== "insta") throw new Error("unknown backup: " + pickKind);
    const yes = s.interest >= sc.profile.instaMin && s.hadSpark;
    return finish(sc, n, yes ? "instaBackup" : "secondNo", { backup: "insta", answer: yes ? "yes" : "no" });
  }

  function headOut(sc, s) {
    if (!canDecide(sc, s)) throw new Error("can't leave yet");
    const base = { ...s, askedKind: "exit", askTiming: timingClass(sc, s), askDetail: timingDetail(sc, s) };
    if (s.windowOpen) return finish(sc, base, "missed", {});
    /* a creep pick turns a later clean exit into left early (decided Dec 3) */
    const clean = s.creepCount === 0 && (s.beatsPlayed >= 3 || s.windowExpired || s.closingSeen);
    return finish(sc, base, clean ? "cleanExit" : "leftEarly", {});
  }

  function score(ending, s) {
    const [floor, top] = BANDS[ending], range = top - floor;
    return floor + clamp(Math.round(range / 2) + 5 * s.good - 5 * s.miss - 12 * s.creepCount, 0, range);
  }
  function temperature(ending, interest) {
    if (ending === "secondNo" || ending === "screenshotted") return 0;
    let t = bucket(interest);
    if (ending === "no") t = Math.min(t, 1);
    return t;
  }
  function finish(sc, s, ending, extra) {
    if (s.creepCount >= 2) ending = "screenshotted";   // overrides everything
    const t = temperature(ending, s.interest);
    return {
      ...s, phase: "over",
      result: { ending, name: ENDING_NAMES[ending], score: score(ending, s), band: BANDS[ending],
                temperature: t, temperatureName: TEMPS[t], ...extra }
    };
  }

  /* which scripted end line she says for a decision.
     Returns [line, bodyLanguage]. */
  function endLine(sc, s) {
    const e = sc.end, r = s.result;
    if (s.phase === "backup") return e.number.close[s.firstNo];
    if (!r) return null;
    if (r.backup === "bow") return e.exit.bowedOut;
    if (r.backup === "insta") return r.answer === "yes" ? e.insta.yes : e.insta.no;
    if (s.askedKind === "exit") return { missed: e.exit.missed, cleanExit: e.exit.clean, leftEarly: e.exit.leftEarly }[r.ending] || e.exit.clean;
    const k = s.askedKind;
    return r.answer === "yes" ? e[k].yes : e[k].no;
  }
  /* group chat fallback key for an ending */
  function chatKey(r) {
    return { number: "number", insta: "insta", instaBackup: "insta", cleanExit: "cleanExit", missed: "missed",
             leftEarly: "leftEarly", bowedOut: "bowedOut", no: "no", secondNo: "no", screenshotted: "bad" }[r.ending];
  }

  /* ---------------- timeline (Results "How you read her") ---------------- */
  /* relative tag per pick: never a number */
  const pickTag = pk => (pk.after > pk.before ? "Hotter" : pk.after < pk.before ? "Cooler" : "Holding");

  /* where the window opened / closed and how the decision landed against it.
     Window beats are "open after beat N". Returns { kind, openedAfter, closedAfter, beatsLate, text }. */
  const NUM = ["zero", "one", "two", "three", "four", "five", "six"];
  const beatsWord = n => (NUM[n] || n) + (n === 1 ? " beat" : " beats");
  function timingStory(sc, s) {
    const n = s.beatsPlayed, picks = s.picks;
    const opened = picks.filter(p => p.windowEvent === "opened").pop() || null;
    const closed = opened ? picks.find(p => p.beat > opened.beat && p.windowEvent === "closed") || null : null;
    const name = p => p.label || (p.act ? p.t.replace(/\.$/, "").toLowerCase() : `“${p.t}”`);
    const base = { openedAfter: opened ? opened.beat : null, closedAfter: closed ? closed.beat - 1 : null, beatsLate: 0 };
    const leaving = s.askedKind === "exit";
    if (s.creepCount > 0) {
      const c = picks.find(p => p.tag === "creep");
      return { ...base, kind: "creep", text: `After ${name(c)}, there was no right moment left.` };
    }
    if (s.windowOpen) {
      return { ...base, kind: "inWindow",
        text: leaving ? `Your window opened right after ${name(opened)}, and you left while it was open.`
                      : `You asked inside your window, right after ${name(opened)}.` };
    }
    if (closed) {
      const late = n - base.closedAfter;
      return { ...base, kind: "late", beatsLate: late,
        text: `Your window was right after ${name(opened)}. You stayed ${beatsWord(late)} too long.` +
              (leaving ? " Leaving once it had passed was the right call." : "") };
    }
    if (!s.hadSpark) {
      return { ...base, kind: "early",
        text: leaving ? "Nothing had sparked yet, so there was no moment to miss." : "You asked before anything had really sparked." };
    }
    return { ...base, kind: "neverWarm",
      text: leaving ? "She never warmed up enough for a window, so heading out was a fair read."
                    : "There were good moments, but she never warmed up enough for a window." };
  }

  /* ---------------- script validation ---------------- */
  function validate(sc) {
    const errs = [], p = sc.profile;
    STYLES.forEach(k => { if (typeof p.styleMult[k] !== "number") errs.push("profile.styleMult." + k); });
    ["boldMin", "instaMin", "bluntMin"].forEach(k => { if (typeof p[k] !== "number") errs.push("profile." + k); });
    if (!Array.isArray(p.staleness) || !p.staleness.length) errs.push("profile.staleness");
    if (!p.window || typeof p.window.min !== "number" || typeof p.window.length !== "number") errs.push("profile.window");
    if (sc.beats.length < 1 || sc.beats.length > MAX_BEATS) errs.push("beats: 1–" + MAX_BEATS);
    sc.beats.forEach((b, bi) => {
      if (b.choices.length < 3 || b.choices.length > 4) errs.push(`beat ${bi + 1}: needs 3–4 choices`);
      b.choices.forEach(c => {
        const at = `beat ${bi + 1} "${c.t}"`;
        if (!STYLES.includes(c.style)) errs.push(at + ": style");
        if (c.dIf) { ["rHi", "cHi", "whyHi", "cLo", "whyLo"].forEach(k => { if (typeof c[k] !== "string") errs.push(at + ": " + k); }); }
        else {
          if (typeof c.d !== "number") errs.push(at + ": d");
          if (!["good", "ok", "miss", "creep"].includes(c.tag)) errs.push(at + ": tag");
          if (typeof c.c !== "string" || typeof c.why !== "string") errs.push(at + ": c/why");
          if (c.style === "bold" && (c.tag === "good" || c.tag === "ok") && !c.lo) errs.push(at + ": bold line needs a lo branch");
        }
        if (c.spark && !c.dIf && c.tag !== "good") errs.push(at + ": spark on a non-good line never fires");
      });
    });
    const e = sc.end || {};
    const need = [["number", "yes"], ["number", "no"], ["insta", "yes"], ["insta", "no"], ["blunt", "yes"], ["blunt", "no"],
                  ["exit", "clean"], ["exit", "missed"], ["exit", "leftEarly"], ["exit", "bowedOut"]];
    need.forEach(([a, b]) => { if (!e[a] || !Array.isArray(e[a][b])) errs.push(`end.${a}.${b}`); });
    if (!e.number || !e.number.close || !e.number.close.warm || !e.number.close.cool) errs.push("end.number.close.{warm,cool}");
    ["number", "insta", "cleanExit", "missed", "leftEarly", "bowedOut", "no", "bad"].forEach(k => {
      if (!sc.groupChatFallback || !Array.isArray(sc.groupChatFallback[k])) errs.push("groupChatFallback." + k);
    });
    return errs;
  }

  return {
    STYLES, MAX_BEATS, BANDS, ENDING_NAMES, TEMPS, bucket,
    newRun, present, resolve, choose, windowIsOpen, timingClass, timingDetail,
    canDecide, mustDecide, ask, backup, headOut, score, temperature, endLine, chatKey, pickTag, timingStory, validate
  };
});
