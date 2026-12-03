/* Maya · The Line at Grindhouse. DRAFT for approval (Dec 2).
   Beats 1–4 are converted from reference/prototype-digits.html (lines kept unless noted);
   beats 5–6 and the ending lines are new. See docs/scripts/maya.md for the readable version. */
(function (root, data) {
  if (typeof module === "object" && module.exports) module.exports = data;
  else (root.CA_SCENARIOS = root.CA_SCENARIOS || {}).maya = data;
})(typeof self !== "undefined" ? self : this, {
  id: "coffee", title: "The Line at Grindhouse", place: "Coffee shop, 8:42 a.m.", start: 40,
  char: {
    name: "Maya", pronouns: "she/her", sheet: "maya",
    personality: "Brand designer in her late 20s. Dry, quick wit. Friendly but busy: she has a client call in 20 minutes. Likes specific, observant humor; dislikes being crowded or complimented on looks by strangers."
  },
  profile: {
    styleMult: { safe: 1.0, curious: 1.0, playful: 1.25, bold: 1.25 },
    boldMin: 50,
    staleness: ["full", "half", -4],
    window: { min: 55, length: 2, reopens: false },
    instaMin: 50, bluntMin: 70
  },
  groupChat: { name: "coffee & chaos", friends: ["Priya", "Dee"], time: "8:51 AM" },
  introLines: [
    "Grindhouse Coffee. 8:42 a.m.",
    "The line is long. Everyone is tired.",
    "The woman in front of you is squinting at the menu board.",
    "Every drink on it has been renamed something unhinged.",
    "Your goal: read her. If the moment's there, ask."   // wording from DESIGN.md §3.2
  ],
  intro: "You're in line at Grindhouse Coffee. The woman in front of you is squinting at a menu board where every drink has been renamed something unhinged.",
  cues: ["arms crossed, eyes on her phone", "polite, half-turned toward the menu", "relaxed, keeps glancing back at you", "turned fully toward you, laughing easily"],
  /* PROPOSED extension: body-language lines she adds the moment the hidden window opens or closes,
     so the timing is always readable from her, whichever route opened it. */
  windowCues: {
    opened: "lingers, in no hurry to turn back around",
    closed: "glances at the time again"
  },
  beats: [
    { npc: "Okay, what is a “Cloud Velvet Moment”?", choices: [
      { t: "I think it's a latte that went to therapy.", style: "playful", d: 12, tag: "good",
        r: "Ha! It's definitely been through something.", c: "snorts, turns halfway toward you",
        why: "Riffing on what's right in front of you is the easiest, lowest-pressure opener." },
      { t: "Hey, you're really pretty.", label: "the “you're really pretty”", style: "bold", d: -12, tag: "creep",
        r: "…Thanks.", c: "turns back to the menu board",
        why: "Leading with looks puts a stranger on the spot. There's no good reply to it." },
      { t: "Smile and say nothing.", act: true, style: "safe", d: 1, tag: "ok",
        r: "", c: "gives a polite half-smile, then checks her phone",
        why: "Not wrong, just a missed opening. She asked a question out loud." },
      { t: "You look like you need coffee more than I do.", style: "playful", d: -4, tag: "miss",
        r: "Wow. Rough morning, yes. But wow.", c: "half-laughs, mostly not",
        why: "Teasing a stranger about how they look tired lands as an insult." }
    ]},
    { narr: "The line hasn't moved. She checks the time.", npc: "I have a client call in twenty minutes and this line is personally attacking me.", choices: [
      { t: "Go ahead of me. I'm in no rush.", style: "safe", d: 10, tag: "good",
        r: "Seriously? You're a lifesaver.", c: "steps ahead, then turns back so you're still talking",
        why: "You read her problem and solved it. Generous without asking for anything back." },
      { t: "What's the call about?", style: "curious", d: 5, tag: "ok",
        r: "A dental office that wants their brand to feel “edgy.”", c: "rolls her eyes, smiling",
        why: "Fine curiosity. Asking about her shows interest." },
      { t: "Skip it. Hang out with me instead.", style: "playful", d: -10, tag: "miss",
        r: "Yeah… no.", c: "laughs, but it ends quickly",
        why: "Telling someone to blow off work for a stranger reads as pushy, even as a joke." },
      { t: "Tell her all about your own rough morning.", act: true, style: "safe", d: -6, tag: "miss",
        r: "Mm. Yeah.", c: "nods, eyes drifting to the clock",
        why: "She shared a stress and you made it about you. Conversation is a volley, not a monologue." }
    ]},
    { narr: "The barista calls out: “Oat latte for… Myra?”", npc: "That's me. Apparently.", choices: [
      { t: "Myra. Mysterious. New name, new life.", label: "the Myra bit", style: "playful", spark: true, d: 10, tag: "good",
        r: "Myra doesn't have a client call. Myra is free.", c: "plays along, grinning",
        why: "Playful, and you gave her a bit to run with." },
      { t: "Is that not your name?", style: "safe", d: 4, tag: "ok",
        r: "It's Maya. Close enough at this hour.", c: "shrugs good-naturedly",
        why: "Gets you her name, which is nice, but it's a bit flat." },
      { t: "Loudly correct the barista for her.", act: true, style: "bold", d: -6, tag: "miss",
        r: "It's fine! Really. It's fine.", c: "winces, cheeks a little pink",
        why: "Making a scene on someone's behalf is embarrassing for them, not chivalrous." },
      /* NEW, depends on her state (bold, boldMin 50) */
      { t: "For the record, I'd have gotten your name right.", label: "the name line", style: "bold", spark: true, d: 8, tag: "good",
        r: "Smooth. Okay. It's Maya, for the record.", c: "grins, turning back toward you",
        why: "A little confident, aimed at the moment and not at her looks. It lands because she's already enjoying this.",
        lo: { d: -4, r: "Okay…?", c: "half-smiles, unsure what to do with that",
              why: "Confident lines need some warmth banked first. Before that, it's a stranger being smooth at you." } }
    ]},
    { narr: "She's at the lid station, juggling her laptop bag and drink.", npc: null, choices: [
      { t: "Is that pin on your bag a tiny fried egg?", label: "the egg pin", style: "curious", spark: true, d: 7, tag: "good",
        r: "It is. He's my emotional support egg.", c: "lights up, taps the pin",
        why: "A specific, non-physical observation. It shows you notice her, not just her looks." },
      /* CHANGED from "Good luck making that dentist edgy.": the dentist only comes up if you asked about the call */
      { t: "Good luck on the call. You survived the line, you can survive a client.", label: "the good-luck callback", style: "playful", spark: true, d: 7, tag: "good",
        r: "Honestly? The line was worse.", c: "laughs, sipping her latte",
        why: "Callbacks show you were actually listening." },
      /* NEW action, depends on her state: sometimes the best move doesn't need a line */
      { t: "Steady her cup while she wrestles the lid.", label: "steadying her cup", act: true, style: "safe", spark: true,
        dIf: { min: 50, hi: 7, lo: -4 },
        rHi: "Oh, thank you. I'm two hands short today.", cHi: "lets you, then smiles up at you",
        whyHi: "Small, practical help, offered once she's comfortable with you. Sometimes the best move doesn't need a line.",
        rLo: "I've got it, I've got it.", cLo: "pulls the cup a little closer",
        whyLo: "Reaching into a stranger's space before she's warmed up reads as crowding, even when you mean well." },
      { t: "I'm here most mornings, by the way.", style: "safe", d: 3, tag: "ok",
        r: "Noted.", c: "small, neutral smile",
        why: "Harmless, but it's slightly ambiguous whether it's an invite or a schedule." }
    ]},
    /* NEW */
    { narr: "Lid on. She glances at her phone.", npc: "Fourteen minutes. That's enough time to walk there and panic.", choices: [
      { t: "Fourteen minutes is basically a vacation.", label: "the vacation line", style: "playful", spark: true, d: 6, tag: "good",
        r: "That is a deeply unhinged way to see it. I'm taking it.", c: "laughs, tucks the phone away",
        why: "Reframing her stress as a joke she can borrow. Light, and it's about her situation." },
      { t: "What does panicking look like for you?", style: "curious", d: 4, tag: "ok",
        r: "Fonts. I panic about fonts.", c: "smiles, adjusting her bag",
        why: "Fine follow-up, though it keeps her thinking about the stress." },
      { t: "Want company on the walk?", label: "offering to walk with her", style: "bold", spark: true,
        dIf: { min: 62, hi: 6, lo: -6 },
        rHi: "…It's two blocks. Sure, why not.", cHi: "holds the door, waits for you",
        whyHi: "It only works because she's clearly enjoying this. You asked rather than assumed, and a no would've been easy.",
        rLo: "Oh, I'm good. Thanks though.", cLo: "steps half a step back",
        whyLo: "Inviting yourself along before she's that into it puts her in the awkward spot of saying no." },
      { t: "Good luck. Seriously.", style: "safe", d: 3, tag: "ok",
        r: "Thanks.", c: "nods, already half-turned to the door",
        why: "Kind, but it sounds like a goodbye, and she takes it as one." }
    ]},
    /* NEW: closing beat */
    { narr: "She's at the door, one hand on the handle.", npc: "Okay, I actually have to go. This was weirdly fun.", signal: "closing", choices: [
      { t: "Same. Go crush it.", style: "safe", d: 4, tag: "good",
        r: "I will. Probably.", c: "smiles, pushing the door open",
        why: "Matching her energy and letting her go easily. Exactly right for a goodbye." },
      { t: "Go. Before the line comes back for you.", label: "the door joke", style: "playful", spark: true, d: 5, tag: "good",
        r: "Ha. It knows where I live.", c: "grins back at you over her shoulder",
        why: "One last callback on her way out. It leaves her smiling." },
      { t: "Wait, one more thing…", style: "bold", d: -5, tag: "miss",
        r: "…Yes?", c: "pauses, hand still on the door",
        why: "Stalling someone who's leaving puts pressure on them. If you've got something to say, just say it." },
      { t: "Follow her out, still talking.", label: "following her out", act: true, style: "bold", d: -10, tag: "creep",
        r: "Okay, I really do have to go…", c: "walks a little faster",
        why: "Crowding someone who's leaving is the fastest way to feel creepy. Let them set the distance." }
    ]}
  ],
  askNarr: "She's half out the door. Whatever you say next is the last thing you say.",
  end: {
    number: {
      yes: ["Sure. Text me something better than “hey.”", "types her number into your phone, grinning"],
      /* close-call no: the face is the clue. warm = an Instagram backup would work, cool = it won't */
      close: {
        warm: ["Oh! Ha. Not today, I think. But… not a no-no.", "smiles, a little regretful, not leaving yet"],
        cool: ["Oh. Um, I'm gonna pass. Sorry.", "takes a small step back"]
      },
      no: ["That's sweet, but I'm gonna pass. Have a good one though.", "gives a small, apologetic wave"]
    },
    insta: {
      yes: ["@mayamakesthings. Don't judge the client work.", "holds up her phone so you can scan it"],
      no: ["I keep that pretty private, sorry.", "pockets her phone, already turning to go"]
    },
    blunt: {
      yes: ["…Bold. Okay, fine. You earned it.", "laughs and takes your phone"],
      no: ["Wow. Straight to it. No.", "already halfway out the door"]
    },
    exit: {
      clean: ["Thanks! You too.", "smiles and heads out, phone to her ear"],
      missed: ["Oh! Yeah. You too.", "lingers a second, like she expected more"],
      leftEarly: ["Oh. Okay. Bye?", "blinks, then turns back to the menu"],
      bowedOut: ["It really was. Good luck with your day.", "gives a small, genuine wave on her way out"]
    }
  },
  /* {line} = a line the player said; messages with {line} are skipped if there's nothing to quote,
     alt:true messages appear only then. */
  groupChatFallback: {
    number: [
      { from: "me", text: "ok so i met a guy in line at grindhouse. at 8:42am. against my will" },
      { from: "me", text: "he said \"{line}\" and i actually laughed out loud" },
      { from: "me", text: "anyway i gave him my number. who am i" },
      { from: "Priya", text: "a man who's funny before coffee?? in this economy" },
      { from: "Dee", text: "if his first text is \"hey\" you're legally allowed to block him" }
    ],
    insta: [
      { from: "me", text: "swapped instas with a guy from the grindhouse line" },
      { from: "me", text: "he said \"{line}\" which. fine. was funny" },
      { from: "Dee", text: "insta is the new number. low commitment. love that for you" },
      { from: "Priya", text: "check if he posts sunsets with quotes before you get attached" }
    ],
    cleanExit: [
      { from: "me", text: "talked to a guy in the grindhouse line for like ten minutes" },
      { from: "me", text: "then he just said have a good one and left. respectfully" },
      { from: "Priya", text: "a man who leaves when it's time to leave. rare" },
      { from: "Dee", text: "honestly the dream. pleasant stranger, zero follow-up" }
    ],
    missed: [
      { from: "me", text: "ok there was a guy in line at grindhouse and it was going GOOD" },
      { from: "me", text: "and then he just. said bye. and left??" },
      { from: "Dee", text: "the courage of a man to simply not ask" },
      { from: "Priya", text: "maybe he's shy. maybe he's scared of you. we'll never know" }
    ],
    leftEarly: [
      { from: "me", text: "a guy in line made one joke and then left. like mid conversation" },
      { from: "me", text: "i turned around to answer and he was gone" },
      { from: "Priya", text: "a hit and run comedian" },
      { from: "Dee", text: "respect the commitment to the bit honestly" }
    ],
    bowedOut: [
      { from: "me", text: "a guy at grindhouse asked for my number and i said not right now" },
      { from: "me", text: "and he was totally cool about it?? said it was nice meeting me and left" },
      { from: "Priya", text: "a man who takes a no gracefully. put him in a museum" },
      { from: "Dee", text: "ok but are you kind of regretting it" }
    ],
    no: [
      { from: "me", text: "a guy in line at grindhouse just asked for my number" },
      { from: "me", text: "i said no. he was nice about it at least" },
      { from: "me", text: "ugh. my call starts in six minutes" },
      { from: "Dee", text: "sending you a muffin in solidarity" },
      { from: "Priya", text: "go crush the call. forget him" }
    ],
    bad: [
      { from: "me", text: "a guy in line at grindhouse just said \"{line}\"" },
      { from: "me", alt: true, text: "a guy in line at grindhouse could not read the room" },
      { from: "me", text: "ugh. men. i have a call in six minutes" },
      { from: "Dee", text: "sending you a muffin in solidarity" },
      { from: "Priya", text: "screenshot saved. for science" }
    ]
  }
});
