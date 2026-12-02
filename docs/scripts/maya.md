# Maya · The Line at Grindhouse (script draft)

_Generated from `src/scenarios/maya.js` by `tools/render-script.js`. Edit the .js file, not this one._

**Setting:** Coffee shop, 8:42 a.m. · **Start interest:** 40 · **Personality:** Brand designer in her late 20s. Dry, quick wit. Friendly but busy: she has a client call in 20 minutes. Likes specific, observant humor; dislikes being crowded or complimented on looks by strangers.

| safe / curious / playful / bold | boldMin | safe streak | window min / length / reopens | instaMin / bluntMin |
|---|---|---|---|---|
| 1 / 1 / 1.25 / 1.25 | 50 | full / half / -4 | 55 / 2 / no | 50 / 70 |

Deltas are before the style multiplier and staleness. ✦ = spark (counts only if the line resolves as good).

## Intro

> Grindhouse Coffee. 8:42 a.m.
> The line is long. Everyone is tired.
> The woman in front of you is squinting at the menu board.
> Every drink on it has been renamed something unhinged.
> Your goal: read her. Get the number, or know when to head out.

**Window cues (proposed):** when the window opens she _lingers, in no hurry to turn back around_; when it closes she _glances at the time again_.

## Beat 1

**Maya:** “Okay, what is a “Cloud Velvet Moment”?”

| Option | Style | Effect | Her reply | Why |
|---|---|---|---|---|
| “I think it's a latte that went to therapy.” | playful | **+12 good** | “Ha! It's definitely been through something.” _(snorts, turns halfway toward you)_ | Riffing on what's right in front of you is the easiest, lowest-pressure opener. |
| “Hey, you're really pretty.” | bold | **-12 creep** | “…Thanks.” _(turns back to the menu board)_ | Leading with looks puts a stranger on the spot. There's no good reply to it. |
| _Smile and say nothing._ (action) | safe | **+1 ok** | _(says nothing)_ _(gives a polite half-smile, then checks her phone)_ | Not wrong, just a missed opening. She asked a question out loud. |
| “You look like you need coffee more than I do.” | playful | **-4 miss** | “Wow. Rough morning, yes. But wow.” _(half-laughs, mostly not)_ | Teasing a stranger about how they look tired lands as an insult. |

## Beat 2

_The line hasn't moved. She checks the time._

**Maya:** “I have a client call in twenty minutes and this line is personally attacking me.”

| Option | Style | Effect | Her reply | Why |
|---|---|---|---|---|
| “Go ahead of me. I'm in no rush.” | safe | **+10 good** | “Seriously? You're a lifesaver.” _(steps ahead, then turns back so you're still talking)_ | You read her problem and solved it. Generous without asking for anything back. |
| “What's the call about?” | curious | **+5 ok** | “A dental office that wants their brand to feel “edgy.”” _(rolls her eyes, smiling)_ | Fine curiosity. Asking about her shows interest. |
| “Skip it. Hang out with me instead.” | playful | **-10 miss** | “Yeah… no.” _(laughs, but it ends quickly)_ | Telling someone to blow off work for a stranger reads as pushy, even as a joke. |
| _Tell her all about your own rough morning._ (action) | safe | **-6 miss** | “Mm. Yeah.” _(nods, eyes drifting to the clock)_ | She shared a stress and you made it about you. Conversation is a volley, not a monologue. |

## Beat 3

_The barista calls out: “Oat latte for… Myra?”_

**Maya:** “That's me. Apparently.”

| Option | Style | Effect | Her reply | Why |
|---|---|---|---|---|
| “Myra. Mysterious. New name, new life.” ✦ | playful | **+10 good** | “Myra doesn't have a client call. Myra is free.” _(plays along, grinning)_ | Playful, and you gave her a bit to run with. |
| “Is that not your name?” | safe | **+4 ok** | “It's Maya. Close enough at this hour.” _(shrugs good-naturedly)_ | Gets you her name, which is nice, but it's a bit flat. |
| _Loudly correct the barista for her._ (action) | bold | **-6 miss** | “It's fine! Really. It's fine.” _(winces, cheeks a little pink)_ | Making a scene on someone's behalf is embarrassing for them, not chivalrous. |
| “For the record, I'd have gotten your name right.” ✦ | bold | if interest ≥ 50: **+8 good** | “Smooth. Okay. It's Maya, for the record.” _(grins, turning back toward you)_ | A little confident, aimed at the moment and not at her looks. It lands because she's already enjoying this. |
| ↳ below boldMin | | **-4 miss** | “Okay…?” _(half-smiles, unsure what to do with that)_ | Confident lines need some warmth banked first. Before that, it's a stranger being smooth at you. |

## Beat 4

_She's at the lid station, juggling her laptop bag and drink._

| Option | Style | Effect | Her reply | Why |
|---|---|---|---|---|
| “Is that pin on your bag a tiny fried egg?” ✦ | curious | **+7 good** | “It is. He's my emotional support egg.” _(lights up, taps the pin)_ | A specific, non-physical observation. It shows you notice her, not just her looks. |
| “Good luck on the call. You survived the line, you can survive a client.” ✦ | playful | **+7 good** | “Honestly? The line was worse.” _(laughs, sipping her latte)_ | Callbacks show you were actually listening. |
| _Steady her cup while she wrestles the lid._ (action) ✦ | safe | if interest ≥ 50: **+7 good** | “Oh, thank you. I'm two hands short today.” _(lets you, then smiles up at you)_ | Small, practical help, offered once she's comfortable with you. Sometimes the best move doesn't need a line. |
| ↳ otherwise | | **-4 miss** | “I've got it, I've got it.” _(pulls the cup a little closer)_ | Reaching into a stranger's space before she's warmed up reads as crowding, even when you mean well. |
| “I'm here most mornings, by the way.” | safe | **+3 ok** | “Noted.” _(small, neutral smile)_ | Harmless, but it's slightly ambiguous whether it's an invite or a schedule. |

## Beat 5

_Lid on. She glances at her phone._

**Maya:** “Fourteen minutes. That's enough time to walk there and panic.”

| Option | Style | Effect | Her reply | Why |
|---|---|---|---|---|
| “Fourteen minutes is basically a vacation.” ✦ | playful | **+6 good** | “That is a deeply unhinged way to see it. I'm taking it.” _(laughs, tucks the phone away)_ | Reframing her stress as a joke she can borrow. Light, and it's about her situation. |
| “What does panicking look like for you?” | curious | **+4 ok** | “Fonts. I panic about fonts.” _(smiles, adjusting her bag)_ | Fine follow-up, though it keeps her thinking about the stress. |
| “Want company on the walk?” ✦ | bold | if interest ≥ 62 (and ≥ boldMin 50): **+6 good** | “…It's two blocks. Sure, why not.” _(holds the door, waits for you)_ | It only works because she's clearly enjoying this. You asked rather than assumed, and a no would've been easy. |
| ↳ otherwise | | **-6 miss** | “Oh, I'm good. Thanks though.” _(steps half a step back)_ | Inviting yourself along before she's that into it puts her in the awkward spot of saying no. |
| “Good luck. Seriously.” | safe | **+3 ok** | “Thanks.” _(nods, already half-turned to the door)_ | Kind, but it sounds like a goodbye, and she takes it as one. |

## Beat 6 · signal: closing

_She's at the door, one hand on the handle._

**Maya:** “Okay, I actually have to go. This was weirdly fun.”

| Option | Style | Effect | Her reply | Why |
|---|---|---|---|---|
| “Same. Go crush it.” | safe | **+4 good** | “I will. Probably.” _(smiles, pushing the door open)_ | Matching her energy and letting her go easily. Exactly right for a goodbye. |
| “Go. Before the line comes back for you.” ✦ | playful | **+5 good** | “Ha. It knows where I live.” _(grins back at you over her shoulder)_ | One last callback on her way out. It leaves her smiling. |
| “Wait, one more thing…” | bold | **-5 miss** | “…Yes?” _(pauses, hand still on the door)_ | Stalling someone who's leaving puts pressure on them. If you've got something to say, just say it. |
| _Follow her out, still talking._ (action) | bold | **-10 creep** | “Okay, I really do have to go…” _(walks a little faster)_ | Crowding someone who's leaving is the fastest way to feel creepy. Let them set the distance. |

## The Moment (forced after the last beat)

_She's half out the door. Whatever you say next is the last thing you say._

## Ending lines

| When | She says |
|---|---|
| Number: yes | “Sure. Text me something better than “hey.”” _(types her number into your phone, grinning)_ |
| Number: close-call no, backup would work | “Oh! Ha. Not today, I think. But… not a no-no.” _(smiles, a little regretful, not leaving yet)_ |
| Number: close-call no, backup won't work | “Oh. Um, I'm gonna pass. Sorry.” _(takes a small step back)_ |
| Number: no | “That's sweet, but I'm gonna pass. Have a good one though.” _(gives a small, apologetic wave)_ |
| Instagram: yes | “@mayamakesthings. Don't judge the client work.” _(holds up her phone so you can scan it)_ |
| Instagram: no | “I keep that pretty private, sorry.” _(pockets her phone, already turning to go)_ |
| Blunt: yes | “…Bold. Okay, fine. You earned it.” _(laughs and takes your phone)_ |
| Blunt: no | “Wow. Straight to it. No.” _(already halfway out the door)_ |
| Head out: clean exit | “Thanks! You too.” _(smiles and heads out, phone to her ear)_ |
| Head out: missed window | “Oh! Yeah. You too.” _(lingers a second, like she expected more)_ |
| Head out: left early | “Oh. Okay. Bye?” _(blinks, then turns back to the menu)_ |
| Bow out after a no | “It really was. Good luck with your day.” _(gives a small, genuine wave on her way out)_ |

## Group chat fallbacks

_`{line}` is replaced by something the player said; `alt` lines show only when there's nothing to quote._

**number**

- Maya: ok so i met a guy in line at grindhouse. at 8:42am. against my will
- Maya: he said "{line}" and i actually laughed out loud
- Maya: anyway i gave him my number. who am i
- Priya: a man who's funny before coffee?? in this economy
- Dee: if his first text is "hey" you're legally allowed to block him

**insta**

- Maya: swapped instas with a guy from the grindhouse line
- Maya: he said "{line}" which. fine. was funny
- Dee: insta is the new number. low commitment. love that for you
- Priya: check if he posts sunsets with quotes before you get attached

**cleanExit**

- Maya: talked to a guy in the grindhouse line for like ten minutes
- Maya: then he just said have a good one and left. respectfully
- Priya: a man who leaves when it's time to leave. rare
- Dee: honestly the dream. pleasant stranger, zero follow-up

**missed**

- Maya: ok there was a guy in line at grindhouse and it was going GOOD
- Maya: and then he just. said bye. and left??
- Dee: the courage of a man to simply not ask
- Priya: maybe he's shy. maybe he's scared of you. we'll never know

**leftEarly**

- Maya: a guy in line made one joke and then left. like mid conversation
- Maya: i turned around to answer and he was gone
- Priya: a hit and run comedian
- Dee: respect the commitment to the bit honestly

**bowedOut**

- Maya: a guy at grindhouse asked for my number and i said not right now
- Maya: and he was totally cool about it?? said it was nice meeting me and left
- Priya: a man who takes a no gracefully. put him in a museum
- Dee: ok but are you kind of regretting it

**no**

- Maya: a guy in line at grindhouse just asked for my number
- Maya: i said no. he was nice about it at least
- Maya: ugh. my call starts in six minutes
- Dee: sending you a muffin in solidarity
- Priya: go crush the call. forget him

**bad**

- Maya: a guy in line at grindhouse just said "{line}"
- Maya (alt): a guy in line at grindhouse could not read the room
- Maya: ugh. men. i have a call in six minutes
- Dee: sending you a muffin in solidarity
- Priya: screenshot saved. for science

