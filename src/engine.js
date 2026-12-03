/* Cold Approach rules engine.
   Pure functions over plain data: every function takes a scenario (data/<name>.json)
   and a run state, and returns a new state. Nothing here touches the DOM, timers or
   randomness, so the same code runs in the browser, in node tests and in the balance tool.
   Timing logic follows tools/check.py (the reference); test/engine.test.js checks every
   Maya route against it. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.CAEngine = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const STYLES = ["safe", "curious", "playful", "bold"];
  const TAGS = ["good", "ok", "miss", "creep"];
  const REACT_BY_TAG = { creep: "cringe", miss: "confused", good: "amused", ok: null };

  /* endings and score bands (HANDOFF "Endings and score", tunable) */
  const BANDS = {
    number: [80, 100], cleanExit: [80, 100], insta: [65, 85], instaBackup: [55, 75],
    missed: [45, 65], bowedOut: [45, 60], leftEarly: [35, 50], politeNo: [15, 40],
    secondNo: [5, 25], screenshotted: [0, 15]
  };
  const ENDING_NAMES = {
    number: "Got the number", cleanExit: "Clean exit", insta: "Swapped Instagrams",
    instaBackup: "Instagram backup", missed: "Missed window", bowedOut: "Bowed out",
    leftEarly: "Left early", politeNo: "Polite no", secondNo: "Second no", screenshotted: "Screenshotted"
  };
  const TEMPS = ["Ice Cold", "Cool", "Warm", "Hot"];
  const MOODS = ["closed", "neutral", "warm", "happy"];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /* mood buckets share the temperature cutoffs: <35 closed, 35+ neutral, 50+ warm, 65+ happy */
  const bucket = i => (i >= 65 ? 3 : i >= 50 ? 2 : i >= 35 ? 1 : 0);
  const win = sc => {
    const w = sc.profile.window;
    return { min: w.min, length: w.length, reopens: !!w.reopens, maxOpenBeats: w.maxOpenBeats == null ? Infinity : w.maxOpenBeats };
  };

  /* ---------------- run state ---------------- */
  /* Hidden values live here and are never shown to the player as numbers. */
  function newRun(sc) {
    return {
      phase: "play",          // play → (backup) → over
      interest: sc.start,
      beatsPlayed: 0,
      lastSpark: null,        // 0-based beat index of the latest spark (check.py: spk)
      safeStreak: 0,
      creep: 0, good: 0, miss: 0,
      tags: [],               // memory tags set by `sets`
      opened: null,           // beat the window first opened (check.py: opened)
      expired: null,          // beat the window closed (check.py: expired)
      open: false,            // window open right now
      closingSeen: false,     // she has shown a closing signal (Clean exit rule)
      shown: [],              // openers shown, per beat
      picks: [],
      asks: [],               // decisions in The Moment / head out, in order
      result: null
    };
  }

  /* ---------------- choices ---------------- */
  /* a callback: `alt` replaces its choice when its tag is set, keeping fields it doesn't override */
  function effective(c, tags) {
    if (c.alt && tags.includes(c.alt.needs)) {
      const { alt, ...base } = c;
      const { needs, ...over } = alt;
      return { ...base, ...over, callback: true };
    }
    return c;
  }
  /* the 3–4 options for beat k, with callbacks applied (not shuffled: the UI shuffles) */
  function choicesFor(sc, s, k = s.beatsPlayed) {
    return sc.beats[k].choices.map(c => effective(c, s.tags));
  }

  /* what a choice does in the current state: delta, tag, her line, body language, reason */
  function resolve(sc, s, choice) {
    const c = effective(choice, s.tags), P = sc.profile;
    let d, tag, r, cc, why, branch = null;
    if (c.dIf) {                                   // state-dependent choice
      const hi = s.interest >= c.dIf.min;
      branch = hi ? "hi" : "lo";
      d = hi ? c.dIf.hi : c.dIf.lo; tag = hi ? "good" : "miss";
      r = hi ? c.rHi : c.rLo; cc = hi ? c.cHi : c.cLo; why = hi ? c.whyHi : c.whyLo;
    } else { d = c.d; tag = c.tag; r = c.r; cc = c.c; why = c.why; }
    const raw = d;
    const safeStreak = c.style === "safe" ? s.safeStreak + 1 : 0;
    if (d > 0) {                                   // personality multiplier, then staleness, positive deltas only
      d = Math.floor(d * P.styleMult[c.style]);
      if (safeStreak) {
        const st = P.staleness, e = st[Math.min(safeStreak, st.length) - 1];
        d = e === "full" ? d : e === "half" ? Math.floor(d / 2) : e === "zero" ? 0 : e;
      }
    }
    return { c, d, raw, tag, r, cc, why, branch, safeStreak,
             spark: !!c.spark && tag === "good", react: c.react || REACT_BY_TAG[tag] || null };
  }

  /* play a choice on the current beat */
  function choose(sc, s, choice) {
    if (s.phase !== "play") throw new Error("not in play");
    if (s.beatsPlayed >= sc.beats.length) throw new Error("no beats left");
    const k = s.beatsPlayed, W = win(sc), res = resolve(sc, s, choice), c = res.c;
    const interest = clamp(s.interest + res.d, 0, 100);
    /* a spark after the window has expired doesn't count (check.py) */
    const lastSpark = res.spark && s.expired === null ? k : s.lastSpark;
    const creep = s.creep + (res.tag === "creep" ? 1 : 0);
    const tags = c.sets && !s.tags.includes(c.sets) ? [...s.tags, c.sets] : s.tags;
    const open = interest >= W.min && lastSpark !== null && k - lastSpark < W.length && !creep &&
                 (s.opened === null || k - s.opened < W.maxOpenBeats) && (s.expired === null || W.reopens);
    let expired = s.expired, opened = s.opened, windowEvent = null;
    if (opened !== null && !open && expired === null) { expired = k; windowEvent = "closed"; }
    if (open && opened === null) { opened = k; windowEvent = "opened"; }
    return {
      ...s, interest, lastSpark, creep, tags, open, opened, expired,
      safeStreak: res.safeStreak, beatsPlayed: k + 1,
      good: s.good + (res.tag === "good"), miss: s.miss + (res.tag === "miss"),
      picks: [...s.picks, {
        beat: k, id: c.id, t: c.t, act: !!c.act, style: c.style, callback: !!c.callback, sets: c.sets || null,
        tag: res.tag, branch: res.branch, d: res.d, r: res.r, c: res.cc, why: res.why, react: res.react,
        spark: res.spark, before: s.interest, after: interest,
        moodBefore: bucket(s.interest), moodAfter: bucket(interest), windowEvent
      }]
    };
  }

  /* ---------------- openers and signals ---------------- */
  /* Stage directions ("She puts one earbud in.") render as narration, speech as her bubble. */
  const isStage = t => /^(She|Her)\b/.test(t) || /^\(.*\)$/.test(t);
  /* The opener for beat k, given the state after the beats before it.
     Priority: closing signal > open signal > mood opener. A signal shows once, on the
     first beat after the window closes or opens; after that she goes back to mood openers
     (decided Dec 3, so "Anyway…" doesn't open every remaining beat). */
  function opener(sc, s, k = s.beatsPlayed) {
    const b = sc.beats[k], sig = sc.signals || {};
    let kind, text;
    if (s.expired !== null && s.expired === k - 1 && sig.closing) { kind = "closing"; text = sig.closing; }
    else if (s.open && s.opened === k - 1 && sig.open) { kind = "open"; text = sig.open; }
    else {
      const m = bucket(s.interest), o = b.openers || {};
      kind = m >= 2 ? "warm" : m === 1 ? "neutral" : "closed";
      text = o[kind];
      if (text == null) { kind = "neutral"; text = o.neutral; }
    }
    return text == null ? null : { kind, text, stage: isStage(text) };
  }
  /* show beat k: records the opener; a closing signal, or a closed opener on beats 5–6, counts as a closing signal */
  function present(sc, s, k = s.beatsPlayed) {
    if (s.shown[k] !== undefined) return s;
    const o = opener(sc, s, k);
    const closing = !!o && (o.kind === "closing" || (o.kind === "closed" && k >= 4));
    const shown = s.shown.slice(); shown[k] = o;
    return { ...s, shown, closingSeen: s.closingSeen || closing };
  }

  /* ---------------- timing ---------------- */
  /* timing class for a decision now (HANDOFF "Asking and leaving"), checked in order */
  function timingClass(sc, s) {
    const W = win(sc);
    if (s.creep) return "off";
    if (s.open) return "open";
    if (s.interest >= W.min - 8 && (s.lastSpark === null || s.expired === s.beatsPlayed - 1)) return "close";
    return "off";
  }
  const canDecide = (sc, s) => s.phase === "play" && s.beatsPlayed >= 1;
  const mustDecide = (sc, s) => s.phase === "play" && s.beatsPlayed >= sc.beats.length;

  /* ---------------- decisions ---------------- */
  const hadSpark = s => s.lastSpark !== null;
  /* ask: "number" | "insta" | "blunt". A close-call number no goes to the backup choice. */
  function ask(sc, s, kind) {
    if (s.phase !== "play" || !s.beatsPlayed) throw new Error("can't ask now");
    if (!["number", "insta", "blunt"].includes(kind)) throw new Error("unknown ask " + kind);
    const P = sc.profile, timing = timingClass(sc, s);
    const step = { kind, timing, beat: s.beatsPlayed };
    let ending = null, yes = false;
    if (kind === "number") {
      if (timing === "open") { ending = "number"; yes = true; }
      else if (timing === "close") {
        /* the clue: a regretful smile when a backup would work, a step back when it won't */
        const firstNo = s.interest >= P.instaMin && hadSpark(s) ? "warm" : "cool";
        return { ...s, phase: "backup", firstNo, asks: [...s.asks, { ...step, yes: false, line: "numberCloseNo" }] };
      } else ending = "politeNo";
    } else if (kind === "insta") {
      yes = timing === "open" ? s.interest >= P.instaMin
          : timing === "close" ? s.interest >= P.instaMin && hadSpark(s) : false;
      ending = yes ? "insta" : "politeNo";
    } else {
      yes = timing === "open" && s.interest >= P.bluntMin;
      ending = yes ? "number" : "politeNo";
    }
    const line = { number: { number: "number", insta: "instaYes", blunt: "bluntYes" }, insta: { insta: "instaYes" },
                   politeNo: { number: "politeNo", insta: "instaNo", blunt: "bluntNo" } }[ending][kind];
    return finish(sc, { ...s, asks: [...s.asks, { ...step, yes, line }] }, ending);
  }
  /* after a close-call no: "insta" (Instagram instead?) or "bow" (bow out) */
  function backup(sc, s, choice) {
    if (s.phase !== "backup") throw new Error("no backup offered");
    const step = { kind: choice === "insta" ? "instaBackup" : "bow", timing: null, beat: s.beatsPlayed };
    if (choice === "bow") return finish(sc, { ...s, asks: [...s.asks, { ...step, yes: null, line: "bowedOut" }] }, "bowedOut");
    if (choice !== "insta") throw new Error("unknown backup " + choice);
    const yes = s.interest >= sc.profile.instaMin && hadSpark(s);
    return finish(sc, { ...s, asks: [...s.asks, { ...step, yes, line: yes ? "instaYes" : "instaNo" }] }, yes ? "instaBackup" : "secondNo");
  }
  /* head out (from the Ask now / Head out row, or the head-out card in The Moment) */
  function headOut(sc, s) {
    if (s.phase !== "play" || !s.beatsPlayed) throw new Error("can't head out now");
    const timing = timingClass(sc, s);
    /* a creep pick turns a later clean exit into left early (decided Dec 3) */
    const ending = s.open ? "missed"
      : !s.creep && (s.beatsPlayed >= 3 || s.expired !== null || s.closingSeen) ? "cleanExit" : "leftEarly";
    return finish(sc, { ...s, asks: [...s.asks, { kind: "exit", timing, beat: s.beatsPlayed, yes: null, line: ending }] }, ending);
  }

  /* ---------------- score and temperature ---------------- */
  /* floor + clamp(round(range/2) + 5×good − 5×miss − 12×creep, 0, range); the ask itself doesn't count */
  function score(ending, s) {
    const [floor, top] = BANDS[ending], range = top - floor;
    return floor + clamp(Math.round(range / 2) + 5 * s.good - 5 * s.miss - 12 * s.creep, 0, range);
  }
  /* below 35 Ice Cold, 35+ Cool, 50+ Warm, 65+ Hot; polite no caps at Cool; second no / Screenshotted are Ice Cold */
  function temperature(ending, interest) {
    if (ending === "secondNo" || ending === "screenshotted") return 0;
    const t = bucket(interest);
    return ending === "politeNo" ? Math.min(t, 1) : t;
  }
  function finish(sc, s, ending) {
    if (s.creep >= 2) ending = "screenshotted";       // overrides everything
    const t = temperature(ending, s.interest);
    const last = s.asks[s.asks.length - 1];
    return { ...s, phase: "over", result: {
      ending, name: ENDING_NAMES[ending], score: score(ending, s), band: BANDS[ending],
      temperature: t, temperatureName: TEMPS[t],
      line: ending === "screenshotted" ? "screenshotted" : last.line,
      chat: ending === "screenshotted" ? "screenshotted" : CHAT_FOR[last.line] || ending
    } };
  }
  /* which ending's group chat goes with her final line */
  const CHAT_FOR = { number: "number", bluntYes: "bluntYes", instaYes: "instaYes", instaNo: "instaNo",
                     politeNo: "politeNo", bluntNo: "bluntNo", cleanExit: "cleanExit", missed: "missed",
                     leftEarly: "leftEarly", bowedOut: "bowedOut" };

  /* ---------------- scripted text for an ending ---------------- */
  /* her line for an ending key (e.g. "number", "numberCloseNo") */
  function endingLine(sc, key) { const e = sc.endings[key]; return e ? e[0] : null; }
  /* scripted group chat as [{from: "me" | friend, text}], following "use:<key>" */
  function groupChat(sc, key) {
    let e = sc.endings[key], hops = 0;
    while (e && typeof e[1] === "string" && e[1].startsWith("use:") && hops++ < 5) e = sc.endings[e[1].slice(4)];
    const lines = e && Array.isArray(e[1]) ? e[1] : [];
    return lines.map(l => {
      const i = l.indexOf(":"), who = l.slice(0, i).trim(), text = l.slice(i + 1).trim();
      return { from: who === sc.char.name ? "me" : who, text };
    });
  }
  /* the result's chat with the first-ask Instagram no handled (her line is instaNo, the chat is a polite no) */
  function resultChat(sc, s) {
    const r = s.result, last = s.asks[s.asks.length - 1];
    if (r.ending === "politeNo" && last.kind === "insta") return groupChat(sc, "politeNo");
    return groupChat(sc, r.chat);
  }

  /* ---------------- Results: "How you read her" ---------------- */
  /* relative tag per pick, never a number */
  const pickTag = p => (p.after > p.before ? "Hotter" : p.after < p.before ? "Cooler" : "Holding");
  /* where the window opened and closed, and how the decision landed against it */
  function timingStory(sc, s) {
    const first = s.asks[0], at = first.beat - 1;   // 0-based index of the last beat played before deciding
    const openedAfter = s.opened === null ? null : s.picks[s.opened];
    const closedAfter = s.expired === null ? null : s.picks[s.expired];
    const lastOpen = s.expired === null ? (s.opened === null ? null : at) : s.expired - 1;
    let kind;
    if (s.picks.some(p => p.tag === "creep")) kind = "creep";
    else if (first.timing === "open") kind = "inWindow";
    else if (s.opened !== null) kind = "late";
    else if (first.timing === "close") kind = "early";
    else kind = "neverWarm";
    return { kind, openedAfter, closedAfter, beatsLate: kind === "late" ? at - lastOpen : 0,
             leaving: first.kind === "exit" };
  }

  /* ---------------- validation (for new characters) ---------------- */
  function validate(sc) {
    const errs = [], P = sc.profile || {};
    if (typeof sc.start !== "number") errs.push("start");
    STYLES.forEach(st => { if (typeof (P.styleMult || {})[st] !== "number") errs.push("profile.styleMult." + st); });
    if (!Array.isArray(P.staleness) || !P.staleness.length) errs.push("profile.staleness");
    else P.staleness.forEach((e, i) => { if (!(e === "full" || e === "half" || e === "zero" || typeof e === "number")) errs.push("profile.staleness[" + i + "]"); });
    const w = P.window || {};
    ["min", "length"].forEach(k => { if (typeof w[k] !== "number") errs.push("profile.window." + k); });
    ["instaMin", "bluntMin", "boldMin"].forEach(k => { if (typeof P[k] !== "number") errs.push("profile." + k); });
    if (!Array.isArray(sc.beats) || sc.beats.length < 1 || sc.beats.length > 6) errs.push("beats: 1–6");
    const allSets = new Set();
    (sc.beats || []).forEach(b => b.choices.forEach(c => c.sets && allSets.add(c.sets)));
    (sc.beats || []).forEach((b, bi) => {
      const at0 = "beat " + (bi + 1) + " (" + b.id + ")";
      if (!b.openers || typeof b.openers.neutral !== "string") errs.push(at0 + ": needs a neutral opener");
      if (b.choices.length < 3 || b.choices.length > 4) errs.push(at0 + ": 3–4 choices");
      if (b.choices.filter(c => c.dIf).length > 1) errs.push(at0 + ": at most one state-dependent choice");
      b.choices.forEach(c => {
        const at = at0 + " · " + (c.id || c.t);
        if (!STYLES.includes(c.style)) errs.push(at + ": style");
        if (typeof c.t !== "string") errs.push(at + ": t");
        if (c.dIf) {
          ["min", "hi", "lo"].forEach(k => { if (typeof c.dIf[k] !== "number") errs.push(at + ": dIf." + k); });
          ["rHi", "rLo", "cHi", "cLo", "whyHi", "whyLo"].forEach(k => { if (typeof c[k] !== "string") errs.push(at + ": " + k); });
          if (c.style === "bold" && c.dIf.min < P.boldMin) errs.push(at + ": bold dIf.min below boldMin");
        } else {
          if (typeof c.d !== "number") errs.push(at + ": d");
          if (!TAGS.includes(c.tag)) errs.push(at + ": tag");
          ["r", "c", "why"].forEach(k => { if (typeof c[k] !== "string") errs.push(at + ": " + k); });
          if (c.style === "bold" && c.tag === "good") errs.push(at + ": a good bold line needs dIf (boldMin)");
        }
        if (c.spark && !c.dIf && c.tag !== "good") errs.push(at + ": spark on a non-good line never fires");
        if (c.alt && !allSets.has(c.alt.needs)) errs.push(at + ": alt needs a tag nothing sets");
      });
    });
    ["number", "numberCloseNo", "instaYes", "instaNo", "politeNo", "bluntYes", "bluntNo", "cleanExit",
     "missed", "leftEarly", "bowedOut", "screenshotted"].forEach(k => { if (!(sc.endings || {})[k]) errs.push("endings." + k); });
    return errs;
  }

  return { STYLES, TAGS, MOODS, BANDS, ENDING_NAMES, TEMPS, REACT_BY_TAG, bucket,
           newRun, choicesFor, resolve, choose, opener, present, isStage, timingClass, canDecide, mustDecide,
           ask, backup, headOut, score, temperature, endingLine, groupChat, resultChat, pickTag, timingStory, validate };
});
