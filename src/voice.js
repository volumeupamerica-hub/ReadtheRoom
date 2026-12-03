/* =====================================================================
   VOICE: the one place AI re-voicing plugs in (not built yet).
   The UI always asks Voice for text and always passes the scripted text
   along. Today both calls return the scripted text unchanged.

   To add AI later (HANDOFF "AI layer"):
   - set Voice.available / Voice.enabled once `claude.use("sample")` (or a
     server route) is reachable;
   - reaction(): re-voice {r, c} keeping the same meaning and warmth;
   - groupChat(): write 4–6 messages from the run's transcript and ending.
   The UI wraps both in withFallback() with the CLAUDE.md timeouts (8s per
   reaction, 12s for the group chat), so a slow, failing or rule-breaking
   reply falls back to the scripted text. Scoring never goes through here.
   ===================================================================== */
const Voice = {
  available: false,
  enabled: false,
  /* ctx: {scenario, state, choice, transcript}; scripted: {r, c} */
  async reaction(ctx, scripted) { return scripted; },
  /* ctx: {scenario, state, result, transcript}; scripted: [{from, text}] */
  async groupChat(ctx, scripted) { return scripted; }
};
const VOICE_TIMEOUT = { reaction: 8000, groupChat: 12000 };
/* resolve to the AI text, or to the scripted text on error, bad shape or timeout */
function withFallback(promise, ms, scripted, isValid) {
  const timeout = new Promise(res => setTimeout(() => res(scripted), ms));
  const safe = Promise.resolve(promise).then(v => (isValid(v) ? v : scripted), () => scripted);
  return Promise.race([safe, timeout]);
}
window.Voice = Voice; window.withFallback = withFallback; window.VOICE_TIMEOUT = VOICE_TIMEOUT;
