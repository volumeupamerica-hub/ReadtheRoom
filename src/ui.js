/* =====================================================================
   COLD APPROACH: UI. All rules live in CAEngine (src/engine.js); this
   file only shows things and feeds the player's picks in. Scenarios come
   from data/*.json (inlined into index.html as <script type="application/json"
   data-scenario> by tools/build.js), so a new character is a new data file.
   ===================================================================== */
const E = window.CAEngine;
const SCENARIOS = [...document.querySelectorAll("script[data-scenario]")].map(n => JSON.parse(n.textContent));
/* rooms not written yet: shown on Home, not playable */
const COMING = [{ sheet: "june", name: "June", title: "Second-Hand Feelings" }, { sheet: "sam", name: "Sam", title: "Plus-One, Minus Plan" }]
  .filter(c => !SCENARIOS.some(s => s.char.name === c.name));
const sheetOf = sc => sc.char.sheet || sc.char.name.toLowerCase();
const FRIEND_COLORS = ["#B69CFF", "#FF8A5B", "#C6F432", "#9DB4FF"];
const friendColor = (sc, f) => FRIEND_COLORS[Math.max(0, sc.groupChat.friends.indexOf(f))];

/* the decisions are controls, not script: same wording for every character */
const ASK_CARDS = [
  { k: "number", icon: "phone", t: "I've really liked talking with you. Could I get your number?" },
  { k: "insta", icon: "insta", t: "Want to swap Instagrams?" },
  { k: "blunt", icon: "bolt", t: "So. Your number. Let's have it." },
  { k: "exit", icon: "wave", t: "It was really nice meeting you. Have a good one." }
];
const BACKUP_CARDS = [
  { k: "insta", icon: "insta", t: "No worries. Instagram instead?" },
  { k: "bow", icon: "wave", t: "No worries at all. It was really nice meeting you." }
];
const MOOD_WORD = ["closed off", "neutral", "warm", "happy"];

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const REDUCED = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const pace = ms => (REDUCED ? Math.min(ms, 300) : ms);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BACK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
const ICONS = {
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>',
  insta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/></svg>',
  wave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 013 0V11M11 10.5V4a1.5 1.5 0 013 0v7M14 10.5V5.5a1.5 1.5 0 013 0V14a7 7 0 01-7 7h-.5a6 6 0 01-4.6-2.2L3 15.5a1.5 1.5 0 012.2-2L8 16"/></svg>',
  act: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  ask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-5A8 8 0 1121 12z"/></svg>'
};

/* ---------- persistence (per browser; works without storage) ---------- */
const STORE_KEY = "coldapproach:v1";
const DATA = (() => { let d = {}; try { d = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) {} return Object.assign({ best: {}, streak: 0, lastDaily: null }, d); })();
const persist = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(DATA)); } catch (e) {} };
const EPOCH_DAY = Math.floor(Date.UTC(2026, 11, 1) / 86400000);
function today() { const n = new Date(); return Math.floor((n.getTime() - n.getTimezoneOffset() * 60000) / 86400000); }

/* ---------- pixel stages: whole-number scale, cropped to the box ---------- */
function fitStage(box, cv, { min = 2, max = 4, cols = 180 } = {}) {
  const w = box.clientWidth || 360, s = clamp(Math.floor(w / cols), min, max);
  const k = Math.max(1, Math.round(window.devicePixelRatio || 1));
  cv.width = RTR.SW * s * k; cv.height = RTR.SH * s * k;
  cv.style.width = RTR.SW * s + "px"; cv.style.height = RTR.SH * s + "px";
  box.style.height = RTR.SH * s + "px";
  cv.style.left = Math.round((w - RTR.SW * s) / 2) + "px";
}
const AVATAR = {};
function buildAvatars() {
  Object.keys(RTR.CHARACTERS).forEach(id => {
    const cv = document.createElement("canvas"); cv.width = 48; cv.height = 48;
    RTR.snapshot(id, 2, cv, [78, 34, 24, 24]); AVATAR[id] = cv.toDataURL();
  });
}
function show(id) { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === id)); window.scrollTo(0, 0); }
function toast(msg) { const t = $("toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("on"), 1800); }

/* =====================================================================
   RUN CONTROL: every pending step checks its run token, so quitting or
   restarting cancels it and a late reply can't leak into the next run.
   ===================================================================== */
let G = null, RUN = 0;
const alive = run => !!G && G.run === run && RUN === run;
function cancelRun() { RUN++; G = null; clearTimeout(introTimer); RTR.stop(); }

/* ---------- HOME ---------- */
const dailyRoom = d => SCENARIOS[((d % SCENARIOS.length) + SCENARIOS.length) % SCENARIOS.length];
function renderHome() {
  cancelRun();
  const d = today(), daily = dailyRoom(d);
  const streak = DATA.lastDaily === d || DATA.lastDaily === d - 1 ? DATA.streak : 0;
  const bests = Object.values(DATA.best);
  const chips = $("homeChips"); chips.replaceChildren();
  const chip = (k, v) => { const c = el("span", "chip"); c.append(k + " "); c.appendChild(el("b", null, v)); return c; };
  chips.append(chip("Day", String(d - EPOCH_DAY + 1)), chip("Streak", String(streak)), chip("Best", bests.length ? String(Math.max(...bests)) : "–"));

  const hero = el("div", "hero"), stage = el("div", "stage"), cv = el("canvas");
  cv.setAttribute("role", "img"); cv.setAttribute("aria-label", `${daily.char.name}, pixel art, ${daily.place}`);
  stage.appendChild(cv); hero.appendChild(stage);
  const meta = el("div", "meta"), top = el("div");
  top.appendChild(el("span", "tag", DATA.lastDaily === d ? "Played today" : "Today"));
  const go = el("button", "btn primary", "Enter the room"); go.onclick = () => startIntro(daily, true);
  meta.append(top, el("h2", null, daily.title), el("div", "sub", `${daily.place} · ${daily.char.name}`), go);
  hero.appendChild(meta); $("daily").replaceChildren(hero);

  const th = $("threads"); th.replaceChildren();
  SCENARIOS.forEach(sc => {
    const row = el("button", "thread"), best = DATA.best[sc.id];
    row.append(avatarBox(sheetOf(sc)), threadText(`${sc.char.name} · ${sc.title}`, sc.place));
    const right = el("div");
    if (best != null) { right.className = "score"; right.textContent = best; right.appendChild(el("small", null, "best")); }
    else right.appendChild(el("span", "newtag", "New"));
    row.appendChild(right);
    row.setAttribute("aria-label", `${sc.char.name}, ${sc.title}` + (best != null ? `, best score ${best}` : ", new"));
    row.onclick = () => startIntro(sc, sc === daily);
    th.appendChild(row);
  });
  COMING.forEach(c => {
    const row = el("div", "thread soon");
    row.append(avatarBox(c.sheet), threadText(`${c.name} · ${c.title}`, "Being written"));
    const right = el("div"); right.appendChild(el("span", "soontag", "Coming soon")); row.appendChild(right);
    row.setAttribute("aria-label", `${c.name}, ${c.title}, coming soon`);
    th.appendChild(row);
  });
  show("home");
  requestAnimationFrame(() => { fitStage(stage, cv, { min: 2 }); RTR.snapshot(sheetOf(daily), 2, cv); });
}
function avatarBox(sheet) { const av = el("div", "av"), img = el("img"); img.alt = ""; if (AVATAR[sheet]) img.src = AVATAR[sheet]; av.appendChild(img); return av; }
function threadText(title, sub) { const m = el("div", "min"); m.append(el("b", null, title), el("span", "prev", sub)); return m; }

/* ---------- INTRO ---------- */
let introTimer = null;
function startIntro(sc, isDaily) {
  cancelRun();
  const box = $("ilines"); box.replaceChildren();
  const lines = sc.introLines.map((t, k) => {
    const d = el("div", "iline" + (k === 0 ? " first" : "") + (/^your goal/i.test(t) ? " goal" : ""), t);
    box.appendChild(d); return d;
  });
  let shown = 0;
  const begin = $("ibegin"); begin.disabled = true; $("ihint").hidden = false;
  const done = () => { $("ihint").hidden = true; begin.disabled = false; begin.focus(); };
  const reveal = () => {
    clearTimeout(introTimer); if (shown >= lines.length) return;
    lines[shown].classList.add("on"); shown++;
    if (shown === lines.length) return done();
    introTimer = setTimeout(reveal, 1100 + lines[shown - 1].textContent.length * 38);   // reading time
  };
  $("intro").onclick = e => { if (!e.target.closest("button")) reveal(); };
  $("iskip").onclick = e => { e.stopPropagation(); clearTimeout(introTimer); lines.forEach(l => l.classList.add("on")); shown = lines.length; done(); };
  begin.onclick = e => { e.stopPropagation(); clearTimeout(introTimer); beginPlay(sc, isDaily); };
  show("intro");
  introTimer = setTimeout(reveal, 500);
}

/* ---------- PLAY ---------- */
function beginPlay(sc, isDaily) {
  cancelRun();
  const run = RUN;
  G = { run, sc, isDaily, s: E.newRun(sc), transcript: ["Narrator: " + sc.intro], startMood: E.bucket(sc.start),
        said: {}, steps: [], final: null };
  $("pName").textContent = sc.char.name; $("pPlace").textContent = sc.place;
  $("pCanvas").setAttribute("aria-label", `${sc.char.name}, pixel art, ${sc.place}`);
  $("log").replaceChildren(); $("tray").replaceChildren();
  setCue("pCue", sc.cues[G.startMood]);
  show("play");
  requestAnimationFrame(() => { fitStage($("pStage"), $("pCanvas"), { min: 2 }); RTR.live($("pCanvas"), sheetOf(sc), G.startMood); });
  nextBeat(run);
}
const setCue = (id, text) => { $(id).textContent = text || ""; };
function scrollLog(box) { box.scrollTop = box.scrollHeight; if (box.id === "mlog" && box.lastChild) box.lastChild.scrollIntoView({ block: "nearest", behavior: REDUCED ? "auto" : "smooth" }); }
function addNarr(t, box = $("log")) { box.appendChild(el("div", "narr", t)); G.transcript.push("Narrator: " + t); scrollLog(box); }
function themRow() { const m = el("div", "msg them"), img = el("img"); img.alt = ""; img.src = AVATAR[sheetOf(G.sc)] || ""; m.appendChild(img); return m; }
function addThem(t, box = $("log")) {
  if (!t) return;
  const m = themRow(), b = el("div", "bub", t); b.setAttribute("aria-label", `${G.sc.char.name}: ${t}`);
  m.appendChild(b); box.appendChild(m); G.transcript.push(G.sc.char.name + ": " + t); scrollLog(box);
}
/* her line can be speech or a stage direction like "(She has already left.)" */
function addHerLine(t, box) { if (!t) return; if (E.isStage(t)) addNarr(t.replace(/^\((.*)\)$/, "$1"), box); else addThem(t, box); }
function addBody(t, box = $("log")) { if (!t) return; box.appendChild(el("div", "bodyl", t)); G.transcript.push(`(${G.sc.char.name} ${t})`); scrollLog(box); }
function addYou(text, act, box = $("log")) {
  const m = el("div", "msg you" + (act ? " act" : "")); m.appendChild(el("div", "bub", text)); box.appendChild(m);
  G.transcript.push("Player" + (act ? " (action)" : "") + ": " + text); scrollLog(box);
}
function typing(box) {
  const m = themRow(), b = el("div", "bub");
  b.innerHTML = '<span class="typing" aria-label="typing"><i></i><i></i><i></i></span>';
  m.appendChild(b); box.appendChild(m); scrollLog(box); return m;
}
/* her reply after a typing beat: Voice (AI later) or the scripted line */
async function herReply(ctx, scripted, box) {
  const t = typing(box);
  const ok = v => !!v && typeof v.c === "string" && typeof v.r === "string";
  const minWait = wait(pace(scripted.r ? 650 : 380));
  const out = Voice.enabled ? await withFallback(Voice.reaction(ctx, scripted), VOICE_TIMEOUT.reaction, scripted, ok) : scripted;
  await minWait; t.remove(); return out;
}

async function nextBeat(run) {
  const sc = G.sc;
  if (E.mustDecide(sc, G.s)) return openMoment(run, true);
  const k = G.s.beatsPlayed, b = sc.beats[k];
  G.s = E.present(sc, G.s, k);
  const o = G.s.shown[k];
  if (b.narr) { await wait(pace(300)); if (!alive(run)) return; addNarr(b.narr); }
  if (o) { await wait(pace(450)); if (!alive(run)) return; o.stage ? addNarr(o.text) : addThem(o.text); }
  renderTray(run);
}
function renderTray(run) {
  const tray = $("tray"); tray.replaceChildren(el("div", "label", "Reply with…"));
  const lock = () => tray.querySelectorAll("button").forEach(x => (x.disabled = true));
  shuffle(E.choicesFor(G.sc, G.s)).forEach(c => {
    const b = el("button", "opt" + (c.act ? " act" : ""));
    if (c.act) { b.insertAdjacentHTML("beforeend", ICONS.act); b.setAttribute("aria-label", "Action: " + c.t); }
    b.appendChild(el("span", null, c.t));
    b.onclick = () => { lock(); b.classList.add("picked"); pick(c.id, run); };
    tray.appendChild(b);
  });
  if (E.canDecide(G.sc, G.s)) {
    const row = el("div", "decide");
    const ask = el("button", "askb"); ask.innerHTML = ICONS.ask; ask.appendChild(el("span", null, "Ask now"));
    const out = el("button"); out.innerHTML = ICONS.wave; out.appendChild(el("span", null, "Head out"));
    ask.onclick = () => { lock(); openMoment(run, false); };
    out.onclick = () => { lock(); headOutNow(run); };
    row.append(ask, out); tray.appendChild(row);
  }
}
async function pick(id, run) {
  const sc = G.sc, k = G.s.beatsPlayed, base = sc.beats[k].choices.find(c => c.id === id);
  const shownText = E.choicesFor(sc, G.s).find(c => c.id === id);
  addYou(shownText.t, shownText.act);
  G.s = E.choose(sc, G.s, base);
  const pk = G.s.picks[k];
  await wait(pace(250)); if (!alive(run)) return;
  const out = await herReply({ scenario: sc, state: G.s, choice: pk, transcript: G.transcript }, { r: pk.r, c: pk.c }, $("log"));
  if (!alive(run)) return;
  G.said[k] = out;
  addThem(out.r);
  /* reaction layer: visual only, never touches the score */
  RTR.react(pk.react, { thenMood: pk.moodAfter });
  setCue("pCue", out.c); addBody(out.c);
  await wait(pace(pk.react ? 1300 : 800)); if (!alive(run)) return;
  nextBeat(run);
}
async function headOutNow(run) {
  const card = ASK_CARDS.find(a => a.k === "exit");
  addYou(card.t, false);
  G.s = E.headOut(G.sc, G.s);
  await settle(run, $("log"), card);
  if (!alive(run)) return;
  const b = el("button", "btn primary", "See how you did"); b.onclick = () => renderResult(run);
  $("tray").replaceChildren(b); b.focus({ preventScroll: true });
}
/* she answers a decision: holds `thinking` for an ask, then her line; the face settles */
async function settle(run, box, card) {
  const sc = G.sc, s = G.s, last = s.asks[s.asks.length - 1], m = E.bucket(s.interest);
  const cueId = box.id === "mlog" ? "mCue" : "pCue";
  const asking = last.kind !== "exit" && last.kind !== "bow";
  const lineKey = s.result ? s.result.line : last.line;
  /* her face after the answer; a close-call no shows the clue: regretful (warm) vs a step back (cool) */
  const refused = last.yes === false && s.phase !== "backup";
  const faceMood = s.phase === "backup" ? (s.firstNo === "warm" ? m : Math.max(0, m - 1)) : refused ? Math.min(m, 1) : m;
  const scripted = { r: E.endingLine(sc, lineKey), c: sc.cues[faceMood] };
  if (asking) { RTR.react("thinking", { hold: Infinity }); setCue(cueId, "considering it…"); }
  const [out] = await Promise.all([
    herReply({ scenario: sc, state: s, decision: last, transcript: G.transcript }, scripted, box),
    wait(pace(asking ? 2200 : 400))]);
  if (!alive(run)) return;
  const r = s.result, yes = !!last.yes;
  RTR.endReaction(faceMood);
  if (yes) RTR.react("amused", { thenMood: Math.max(faceMood, 2) });
  else if (r && r.ending === "screenshotted") RTR.react("cringe", { thenMood: 0 });
  else if (last.kind === "blunt") RTR.react("cringe", { thenMood: faceMood });
  addHerLine(out.r, box); setCue(cueId, out.c);
  G.steps.push({ card, r: out.r, c: out.c, ask: last });
  G.final = out;
}

/* ---------- THE MOMENT ---------- */
function openMoment(run, forced) {
  const sc = G.sc;
  $("mSub").textContent = sc.char.name + (forced ? " · last chance" : "");
  $("mCanvas").setAttribute("aria-label", `${sc.char.name}, close up`);
  const narr = forced ? sc.askNarr : "She's still here. Your call.";
  $("mNarr").textContent = narr; G.transcript.push("Narrator: " + narr);
  const said = G.said[G.s.beatsPlayed - 1];
  setCue("mCue", said ? said.c : sc.cues[E.bucket(G.s.interest)]);
  $("mlog").replaceChildren(); $("mfoot").replaceChildren();
  cards(ASK_CARDS, a => decide(a, run));
  show("moment");
  requestAnimationFrame(() => { fitStage($("mStage"), $("mCanvas"), { min: 3, max: 4, cols: 120 }); RTR.live($("mCanvas")); });
}
function cards(list, onPick) {
  const asks = $("asks"); asks.replaceChildren();
  list.forEach(a => {      // equal weight, fixed order
    const b = el("button", "ask"), ic = el("span", "ic"); ic.innerHTML = ICONS[a.icon];
    b.append(ic, el("span", null, a.t));
    b.onclick = () => { asks.querySelectorAll("button").forEach(x => (x.disabled = true)); b.classList.add("picked"); onPick(a); };
    asks.appendChild(b);
  });
}
async function decide(a, run) {
  const sc = G.sc, box = $("mlog");
  addYou(a.t, false, box);
  G.s = a.k === "exit" ? E.headOut(sc, G.s) : E.ask(sc, G.s, a.k);
  await settle(run, box, a); if (!alive(run)) return;
  if (G.s.phase === "backup") {
    await wait(pace(600)); if (!alive(run)) return;
    cards(BACKUP_CARDS, b => backupPick(b, run));
    $("asks").scrollIntoView({ block: "nearest", behavior: REDUCED ? "auto" : "smooth" });
    return;
  }
  doneButton(run);
}
async function backupPick(b, run) {
  const box = $("mlog");
  addYou(b.t, false, box);
  G.s = E.backup(G.sc, G.s, b.k);
  await settle(run, box, b); if (!alive(run)) return;
  doneButton(run);
}
async function doneButton(run) {
  await wait(pace(600)); if (!alive(run)) return;
  $("asks").replaceChildren();
  const b = el("button", "btn primary", "See how you did"); b.onclick = () => renderResult(run);
  $("mfoot").replaceChildren(b); b.focus({ preventScroll: true });
  b.scrollIntoView({ block: "nearest", behavior: REDUCED ? "auto" : "smooth" });
}

/* ---------- RESULTS ---------- */
function outcomeSub(s) {
  const first = s.asks[0];
  return {
    number: first.kind === "blunt" ? "Bold, and she was already sold." : "You asked while the moment was there.",
    cleanExit: "You read it and left on a good note. That's a full win.",
    insta: "A lighter ask, right on time.",
    instaBackup: "Not the number, but you kept the door open.",
    missed: "She was waiting for you to ask.",
    bowedOut: "She said not today, and you took it well.",
    leftEarly: s.creep ? "After that line, leaving was the least you could do." : "You left before anything had a chance to happen.",
    politeNo: "Not the right moment.",
    secondNo: "Asking twice rarely helps.",
    screenshotted: "You'll be in her group chat for a while."
  }[s.result.ending];
}
const short = t => { const w = t.replace(/[.!?…]+$/, "").split(" "); return w.length > 7 ? w.slice(0, 6).join(" ") + "…" : w.join(" "); };
const quote = t => (/[“”"]/.test(t) ? `‘${t}’` : `“${t}”`);
const NUM = ["no", "one", "two", "three", "four", "five", "six"];
/* the timing explanation, from the engine's timing story; never uses numbers for hidden values */
function timingText(sc, s) {
  const st = E.timingStory(sc, s), o = st.openedAfter, c = st.closedAfter;
  const after = p => `right after ${quote(short(p.t))}`;
  switch (st.kind) {
    case "creep": return "After a creep pick there's no good moment left. Back off, don't push.";
    case "inWindow": {
      if (st.leaving) return `Your window was open, ${after(o)}, and you left anyway.`;
      const first = s.asks[0];
      if (!first.yes && first.kind === "blunt") return `Your window was open, ${after(o)}, but she wasn't sold enough for a line that blunt.`;
      if (!first.yes) return `Your window was open, ${after(o)}, but she wasn't quite there yet for that ask.`;
      return `You asked inside your window, which opened ${after(o)}.`;
    }
    case "late": return `Your window opened ${after(o)} and closed ${after(c)}. ` +
      (st.leaving ? "By the time you left, she was ready for you to go." : `You stayed ${NUM[st.beatsLate] || st.beatsLate} beat${st.beatsLate > 1 ? "s" : ""} too long.`);
    case "early": return st.leaving ? "You left while things were still warming up." : "She was warming up, but nothing had clicked yet. A little early.";
    default: return st.leaving ? "There was no moment to miss, so leaving was fair." : "She never warmed up enough for a moment to open.";
  }
}
const TIMING_TAG = { inWindow: "In the window", late: "Too late", early: "Too early", neverWarm: "No moment yet", creep: "No moment left" };

function renderResult(run) {
  if (!alive(run)) return;
  RTR.stop();
  const sc = G.sc, s = G.s, r = s.result, story = E.timingStory(sc, s);

  /* save */
  const prev = DATA.best[sc.id], newBest = prev != null && r.score > prev;
  if (prev == null || r.score > prev) DATA.best[sc.id] = r.score;
  if (G.isDaily) { const d = today(); if (DATA.lastDaily !== d) { DATA.streak = DATA.lastDaily === d - 1 ? DATA.streak + 1 : 1; DATA.lastDaily = d; } }
  persist();

  const root = $("result"); root.replaceChildren();
  const top = el("div", "rtop"), back = el("button", "iconbtn");
  back.setAttribute("aria-label", "Back to home"); back.innerHTML = BACK_SVG; back.onclick = renderHome;
  top.append(back, el("div", "t", `${sc.char.name} · ${sc.title}`)); root.appendChild(top);

  /* 1. hero: color follows the temperature; temperature + outcome as chips */
  const hero = el("div", "heroc t" + r.temperature);
  const said = el("div", "said"), im = el("img"); im.alt = ""; im.src = AVATAR[sheetOf(sc)] || "";
  const herLine = G.final && G.final.r ? G.final.r : "…";
  const sb = el("div", "bub" + (E.isStage(herLine) ? " stage" : ""), herLine);
  if (G.final && G.final.c) sb.appendChild(el("span", "bl", G.final.c));
  said.append(im, sb); hero.appendChild(said);
  const row = el("div", "row"), left = el("div");
  left.append(el("h2", null, r.name), el("div", "osub", outcomeSub(s)));
  const scb = el("div", "score"); scb.append(el("b", null, String(r.score)), el("small", null, "out of 100" + (newBest ? " · new best" : "")));
  row.append(left, scb); hero.appendChild(row);
  const hc = el("div", "hchips"); hc.append(el("span", null, r.temperatureName), el("span", null, r.name)); hero.appendChild(hc);
  root.appendChild(hero);

  /* 2. what she told the group chat (scripted; Voice can replace it later) */
  const gp = el("div", "panel"), gh = el("h3", null, `What ${sc.char.name} told the group chat`); gp.appendChild(gh);
  const gc = el("div", "gc"), head = el("div", "gchead"), stack = el("div", "stackav");
  sc.groupChat.friends.forEach(f => { const i = el("i", null, f[0]); i.style.background = friendColor(sc, f); stack.appendChild(i); });
  const sim = el("img"); sim.alt = ""; sim.src = AVATAR[sheetOf(sc)] || ""; stack.appendChild(sim);
  const ht = el("div", "t"); ht.append(el("b", null, sc.groupChat.name), el("small", null, [sc.char.name, ...sc.groupChat.friends].join(", ")));
  head.append(stack, ht, el("time", null, "just now"));
  const body = el("div", "gcbody"); body.setAttribute("aria-live", "polite");
  gc.append(head, body); gp.appendChild(gc); root.appendChild(gp);

  /* 3. how you read her */
  const tp = el("div", "panel"); tp.appendChild(el("h3", null, "How you read her"));
  const ul = el("ul", "timeline");
  const item = (icCls, icHTML, icText, parts) => {
    const li = el("li"), ic = el("span", "tic " + icCls);
    if (icHTML) ic.innerHTML = icHTML; else if (icText) ic.textContent = icText;
    const d = el("div", "tl"); parts.forEach(p => p && d.appendChild(p)); li.append(ic, d); ul.appendChild(li);
  };
  const mark = t => { const li = el("li", "mark"); li.append(el("span", "tic win"), el("div", "tl", t)); ul.appendChild(li); };
  const herSpan = (rr, cc) => (cc || rr ? el("span", "her", (rr ? (E.isStage(rr) ? rr + " " : quote(rr) + " ") : "") + (cc ? `(${cc})` : "")) : null);
  item("start", null, "•", [el("span", "act", `She starts out ${MOOD_WORD[G.startMood]}`), el("span", "her", sc.cues[G.startMood])]);
  s.picks.forEach(p => {
    const sh = G.said[p.beat] || p, tag = E.pickTag(p);
    item(p.tag, p.tag === "good" ? ICONS.check : null, p.tag === "miss" ? "!" : p.tag === "creep" ? "×" : "•",
      [p.act ? el("span", "act", p.t) : el("q", null, p.t), herSpan(sh.r, sh.c),
       el("span", "mt " + tag, tag + (p.callback ? " · callback" : "")), el("span", "why", p.why)]);
    if (p.windowEvent === "opened") mark("Your window opened");
    if (p.windowEvent === "closed") mark("Your window closed");
  });
  G.steps.forEach((st, i) => {
    const last = i === G.steps.length - 1;
    item("tic-ask", ICONS[st.card.icon] || ICONS.ask, null, [el("q", null, st.card.t), herSpan(st.r, null),
      i === 0 ? el("span", "mt askt", TIMING_TAG[story.kind]) : last ? el("span", "mt askt", r.name) : null,
      i === 0 ? el("span", "why", timingText(sc, s)) : null]);
  });
  tp.appendChild(ul); root.appendChild(tp);

  /* 4. one plain-language score line: the ending, then what moved it. No hidden values. */
  const [floor, topB] = r.band, mid = floor + Math.round((topB - floor) / 2);
  const parts = [`${r.name} starts at <b>${mid}</b>`];
  if (s.good) parts.push(`${s.good} good read${s.good > 1 ? "s" : ""} <b>+${5 * s.good}</b>`);
  if (s.miss) parts.push(`${s.miss} miss${s.miss > 1 ? "es" : ""} <b>−${5 * s.miss}</b>`);
  if (s.creep) parts.push(`${s.creep} creep pick${s.creep > 1 ? "s" : ""} <b>−${12 * s.creep}</b>`);
  const raw = mid + 5 * s.good - 5 * s.miss - 12 * s.creep;
  const sl = el("p", "scoreline");
  sl.innerHTML = `How ${r.score} adds up: ` + parts.join(" · ") +
    (raw > topB ? ` (this ending tops out at ${topB})` : raw < floor ? ` (this ending can't go below ${floor})` : "") + ".";
  root.appendChild(sl);

  /* 5. buttons */
  const btns = el("div", "rbtns"), share = el("button", "btn primary", "Share result"), two = el("div", "two");
  const again = el("button", "btn ghost", "Try again"); again.onclick = () => beginPlay(sc, false);
  const home = el("button", "btn ghost", "Home"); home.onclick = renderHome;
  two.append(again, home); btns.append(share, two); root.appendChild(btns);
  show("result");

  const scripted = E.resultChat(sc, s);
  let chat = scripted;
  share.onclick = () => shareResult(sc, r, chat);
  const fill = async msgs => {
    body.replaceChildren();
    for (const m of msgs) {
      if (!alive(run)) return;
      const g = el("div", "gm " + (m.from === "me" ? "me" : "fr"));
      if (m.from !== "me") { const w = el("span", "who", m.from); w.style.color = friendColor(sc, m.from); g.appendChild(w); }
      g.appendChild(el("div", "bub", m.text)); body.appendChild(g);
      await wait(pace(380));
    }
  };
  const okChat = v => Array.isArray(v) && v.length >= 2 && v.every(m => m && typeof m.text === "string" && typeof m.from === "string");
  if (Voice.enabled) {
    withFallback(Voice.groupChat({ scenario: sc, state: s, result: r, transcript: G.transcript }, scripted), VOICE_TIMEOUT.groupChat, scripted, okChat)
      .then(m => { if (alive(run)) { chat = m; fill(m); } });
  } else fill(scripted);
}
async function shareResult(sc, r, chat) {
  const q = (chat || []).find(m => m.from === "me");
  const text = `cold approach. · ${sc.char.name} at ${sc.title}\n${r.name} · ${r.temperatureName} · ${r.score}/100` + (q ? `\nwhat she told the group chat: "${q.text}"` : "");
  try {
    if (navigator.share) { await navigator.share({ title: "Cold Approach", text }); return; }
    await navigator.clipboard.writeText(text); toast("Copied to clipboard");
  } catch (e) { if (e && e.name === "AbortError") return; toast("Couldn't share from here"); }
}

/* ---------- wiring ---------- */
$("pquit").onclick = renderHome; $("mquit").onclick = renderHome;
let rz = null;
window.addEventListener("resize", () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    const on = document.querySelector(".screen.on"); if (!on) return;
    if (on.id === "play") fitStage($("pStage"), $("pCanvas"), { min: 2 });
    else if (on.id === "moment") fitStage($("mStage"), $("mCanvas"), { min: 3, max: 4, cols: 120 });
    else if (on.id === "home") renderHome();
  }, 120);
});
(function boot() {
  const bad = SCENARIOS.map(sc => [sc, E.validate(sc)]).filter(([, e]) => e.length);
  if (bad.length) console.error("Scenario data errors", bad.map(([sc, e]) => sc.id + ": " + e.join("; ")));
  buildAvatars();
  renderHome();
})();
