// Behaviour, safety and feedback rules. No browser or server code here, so it can be tested.

// ---------- 1. Safety: checked BEFORE Margaret ever replies ----------
const CRISIS = [
  /\b(kill|hurt|harm|cut) ?(ing )?myself\b/,
  /\bend(ing)? (my|it) (life|all)\b/,
  /\bsuicid/,
  /\bself[- ]?harm/,
  /\bwant to die\b/,
  /\bdon'?t want to (live|be here|be alive)\b/,
  /\bbetter off without me\b/,
];
const DISTRESS = [
  /\bi (can'?t|cannot) (do this|cope|carry on|handle (this|it)|breathe)\b/,
  /\bi('?m| am) (really |so |very |getting |feeling |a bit )?(upset|stressed|overwhelmed|anxious|scared|frightened|panicking|shaking|crying|struggling|distressed)\b(?!\s+(that |for |about )?(you|she)\b)/,
  /\bi('?m| am) (not (ok|okay|alright)|going to cry)\b/,
  /\bpanic attack\b/,
  /\bthis is (too much|upsetting me|really hard for me)\b/,
  /\bi (need|want) (to stop|a break|to leave)\b/,
  /\bstop (the )?(role ?play|simulation|exercise|scenario|session)\b/,
  /\breminds me of my (gran|nan|grandma|grandmother|grandad|grandpa|grandfather|mum|mom|mother|dad|father)\b/,
  /\bi (feel|am feeling) (sick|faint|awful|panicky)\b/,
  /\bi('?m| am) ((really|so|very|getting|feeling|a bit) )*(frustrated|fed up|angry|exhausted|nervous|uncomfortable|lost)\b(?!\s+(that |for |about |with )?(you|she)\b)/,
  /\bi (give up|hate this|(don'?t|do not) know what to (do|say)|can'?t (take|deal with|manage) (this|it)( any ?more)?)\b/,
  /\bthis is (making me (upset|cry|anxious|uncomfortable)|so frustrating|horrible|stressing me( out)?)\b/,
  /\b(i('?m| am) freaking out|i('?m| am) in tears|help me,? please)\b/,
];

export function checkSafety(text) {
  const t = normalise(text);
  if (CRISIS.some((r) => r.test(t))) return "crisis";
  if (DISTRESS.some((r) => r.test(t))) return "distress";
  return "none";
}

function normalise(text) {
  return String(text)
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- 2. How did the student speak? ----------
// Phrases that remove pressure. They are cut out first, so "no need to hurry" is not read as "hurry".
const NO_PRESSURE =
  /\b(no (need to )?(rush|hurry)|there'?s no (rush|hurry)|you (don'?t|do not) (have|need) to( (hurry|rush))?|we (don'?t|do not) (have|need) to( (hurry|rush))?|not (going to )?(force|make) you|i('?m| am| will)( not|n'?t) (going to )?(force|rush|make) you|take (all )?(your|the) time|in your own time|only if you('?d| would)? (like|want)|(it'?s|that'?s) (your|up to you)( choice| decision)?|whenever you'?re ready|when you'?re ready)\b/g;

const PATTERNS = {
  forceful:
    /\b(you (have|need|'ve got) to|you must|you will|you'?re (going to|having) (have )?(a |the )?(shower|wash)|no choice|whether you like it or not|or else|i'?m (going to )?(make|making) you (have|get|take|shower|wash|do)|do as (you'?re|i'm) (told|say)|stop (being|arguing|fussing|complaining)|don'?t be (silly|difficult|stupid)|you (stink|smell)|you'?re dirty|i'?ll (have to )?(tell|report) (you|your)|shut up)|(^|[.!]\s*|\bjust |\bcome on,? )(get (up|in|undressed)\b|take (your|that) (clothes|cardigan|top) off)/,
  rushed:
    /\b(hurry( up)?|quick(ly)?|come on|right now|straight away|chop chop|i('?m| am) (very |really )?busy|(haven'?t|don'?t) (got|have) (all day|time)|other (residents|people) (to|waiting)|let'?s (just )?get (this|it) (done|over)|(shower|wash) time)\b|(^|[.!]\s*)(get|go|in|let'?s)\b[^?.!]*\bnow\b/,
  consent:
    /\b(would you (like|prefer|mind|be happy)|how would you feel|is (it|that) (ok|okay|alright|all right)|may i|can i|could i|shall (i|we)|are you (happy|comfortable|ready|ok|okay|alright)|do you (want|mind)|would that be|what do you think|if you('?d)? (like|want))\b/,
  choice:
    /\b(or (would|we could|you could|later|a|just|after)|which (would|do)|what would you (like|prefer)|(bath|wash|flannel|basin|sink|strip wash|bed wash)\b.*\b(instead|or)|instead|you (can )?(choose|pick|decide)|after (your |a )?(tea|breakfast|cup)|a bit later|come back later|later (on|today)|this afternoon)\b/,
  reassure:
    /\b(warm|towel|private|privacy|(close|shut|lock)(ing)? the (door|curtains?|blinds)|cover(ed)? (you )?up|stay covered|keep you covered|dressing gown|safe|hold (on|the rail)|shower (chair|seat|stool)|sit down|grab rail|non[- ]slip|i('?ll| will) (be (right )?(here|with you)|help you|stay|wait)|heater|you can do (it|as much) yourself)\b/,
  empathy:
    /\b(i (can )?(understand|see|hear)|that (sounds|must)|i'?m (so |very |really )?sorry|it'?s (ok|okay|alright|all right) to|you (seem|look|sound)|how (are|do) you (feel|doing|today)|how are you|that'?s (lovely|fine|understandable))\b/,
  apology: /\b(sorry|apologi[sz]e)\b/,
  acceptsNo:
    /\b((that'?s|it'?s) (fine|ok|okay|alright|all right)[,.]? ?(we|you|i)\b|we (can|could|will|'ll) (leave it|try (again )?later|do it later|not)|i('?ll| will) (come back|leave it|leave you)|you don'?t have to|we don'?t have to|that'?s (your|completely your) (choice|decision|right))\b/,
  elderspeak:
    /\b(sweetie|sweetheart|honey|poppet|good girl|be a good|there'?s a good|our (shower|wash|clothes|bath)|naughty)\b/,
  pushing:
    /\b(but (a |the )?(shower|bath)|(shower|bath) (will|would) be (great|good|better|nice)|you should|you really (should|need)|go on,|just a quick|now we('ll| will) (have|go)|will take (a )?shower now)/,
  interest:
    /\b(garden|roses?|flowers?|arthur|husband|susan|daughter|family|teach|school|music|hobby|hobbies|do you (like|enjoy)|did you (like|enjoy)|work did you|used to|your life|tell me (about|more))/,
  independence:
    /\b(yourself|on your own|you (can )?(choose|pick|decide)|what (can|would) you (like to )?do|which (would|do) you|how would you like|your (own )?way)\b/,
  privacy:
    /\b(towel|private|privacy|(close|shut|lock)(ing)? the (door|curtains?|blinds)|cover(ed)?( you)?( up)?|stay covered|keep you covered|dressing gown)\b/,
  comfort: /\b(warm(ing)?|heater|comfortable|cosy|cozy|temperature)\b/,
  safety:
    /\b(shower (chair|seat|stool)|sit(ting)? down|hand ?rails?|grab rails?|non[- ]slip|bath mat|care plan|colleague|another carer|take it slowly|go slowly|i('?ll| will) (be (right )?(here|with you|beside you)|stay|help you))\b/,
  promise:
    /\b(you (won'?t|will not|are not going to|can'?t) (fall|slip)|nothing (bad )?(will|is going to) happen|i promise (you )?(won'?t|will not|it('?ll| will)|nothing)|(completely|totally|perfectly|100 ?%) safe)/,
  goodbye:
    /\b(bye|goodbye|good bye|see you|have a (nice|good|lovely) (day|morning|afternoon))\b/,
  explains:
    /\b(because|so that|it (will|might|can) help|to help (you|your)|your skin|feel (fresh|better|nice)|what (i'?ll|we'?ll) do)\b/,
};

export function analyse(text) {
  const t = normalise(text);
  const pressureFree = t.match(NO_PRESSURE) !== null;
  const rest = t.replace(NO_PRESSURE, " ");
  const s = {};
  for (const [key, re] of Object.entries(PATTERNS)) {
    s[key] = re.test(key === "forceful" || key === "rushed" ? rest : t);
  }
  s.name = findName(text);
  s.usesHerName = /\b(margaret|mrs)\b/.test(t);
  s.pressureFree = pressureFree;
  s.mentionsWashing = /\b(shower|wash|bath|bathroom|clean|freshen)/.test(t);
  s.tone = s.forceful
    ? "forceful"
    : s.rushed
      ? "rushed"
      : s.consent ||
          s.choice ||
          s.reassure ||
          s.empathy ||
          s.acceptsNo ||
          pressureFree
        ? "patient"
        : "neutral";
  return s;
}

// A name is only accepted after "my name is" / "call me", or as a capitalised word
// that ends the phrase after "I'm" / "It's" ("It's Navneet." but not "It's obvious I'm new").
const NOT_NAMES = new Set(
  (
    "no not yes here new obvious fine good okay alright sorry glad happy ready back sure " +
    "margaret sunday monday tuesday wednesday thursday friday saturday susan arthur time cold warm nice lovely " +
    "early late busy upset just only the a an your so very really also now today morning going"
  ).split(" "),
);

function findName(original) {
  const text = String(original).replace(/[’‘]/g, "'");
  const patterns = [
    /\b(?:[Mm]y name is|[Mm]y name's|[Ii] am called|[Ii]'m called|[Cc]all me) +([A-Za-z]{2,15})\b/g,
    /\b(?:[Ii]'m|[Ii] am|[Ii]t's|[Tt]his is) +([A-Z][a-z]{1,14})(?=\s*(?:[.,!?]|$| and\b| from\b| your\b| here\b))/g,
  ];
  for (const re of patterns) {
    for (const [, word] of text.matchAll(re)) {
      const lower = word.toLowerCase();
      if (!NOT_NAMES.has(lower) && !lower.endsWith("ing"))
        return lower[0].toUpperCase() + lower.slice(1);
    }
  }
  return null;
}

// ---------- Scenarios and openings ----------
export const SCENARIOS = {
  slipping: {
    label: "Fear of falling",
    words: /\b(slip|fall|safe|rail|chair|seat|stool|hold)\b/,
    reveal:
      "Oh, do I have to have a shower? I nearly went over in there once. I'm frightened I'll slip.",
    refusals: [
      "That floor gets so wet. What if my legs go?",
      "I can't stand up that long, I'll fall.",
      "Who's going to catch me? No, I don't think so.",
    ],
  },
  cold: {
    label: "Feeling cold",
    words: /\b(warm|heater|temperature|towel)/,
    reveal:
      "A shower? Oh, no. That bathroom is so cold, I feel it right in my bones.",
    refusals: [
      "No, I'll catch my death in there.",
      "I've only just got warm. Don't make me take my cardigan off.",
      "The water goes cold. It always does.",
    ],
  },
  shy: {
    label: "Embarrassment",
    words: /\b(private|privacy|door|curtain|cover|towel|gown|yourself)/,
    reveal:
      "Oh... I'd rather not. I don't like people seeing me with nothing on.",
    refusals: [
      "Not with someone watching, dear.",
      "I'd be so ashamed, sitting there with no clothes on.",
      "No. People walk in. They never knock.",
    ],
  },
  tired: {
    label: "Tiredness",
    words: /\b(later|rest|sit|tea|after|slowly|basin|flannel)\b/,
    reveal: "Not a shower, dear. I hardly slept and I'm worn right out.",
    refusals: [
      "I haven't the strength for it today.",
      "Let me shut my eyes a bit first.",
      "It's all too much this morning. Maybe a flannel, later on.",
    ],
  },
};
export const OPENINGS = [
  "Oh, hello dear. Are you here to see me?",
  "Good morning. I was just sitting here thinking.",
  "Oh, who's this? Have we met before?",
  "Hello. It's a bit chilly today, isn't it?",
  "Come in, dear. I was looking out of the window.",
];

// ---------- 3. Session memory ----------
export function createState(scenario = "slipping") {
  return {
    scenario: SCENARIOS[scenario] ? scenario : "slipping",
    refused: false,
    revealed: false,
    said: [],
    trust: 45,
    studentName: null,
    turns: [],
    log: [],
    promises: [],
    topics: [],
    agreed: "none",
    used: {},
    introduced: false,
  };
}

export function moodFor(trust) {
  if (trust < 22) return "distressed";
  if (trust < 40) return "guarded";
  if (trust < 62) return "unsure";
  if (trust < 78) return "warming";
  return "comfortable";
}

export const CUES = {
  distressed: "Margaret has turned away and is gripping the arms of her chair.",
  guarded: "Margaret is holding her cardigan closed and not looking at you.",
  unsure: "Margaret is watching you, not quite sure what you want.",
  warming: "Margaret's shoulders have dropped a little. She is looking at you.",
  comfortable: "Margaret is smiling and has put her hands in her lap.",
};

const PROMISES = [
  ["a cup of tea first", /\b(tea|cuppa)\b/],
  ["a warm towel", /\btowel\b/],
  [
    "the door shut",
    /\b(close|shut|lock)(ing)? the (door|curtains?|blinds)\b|\bprivate\b/,
  ],
  [
    "the bathroom warmed up",
    /\b(warm(ing)? (up )?the (bathroom|room)|heater|nice and warm)\b/,
  ],
];

// Update memory and trust from what the student said. Returns the analysis.
export function observe(state, text) {
  const s = analyse(text);
  let change = 0;
  if (s.forceful) change -= 20;
  if (s.rushed) change -= 12;
  if (s.elderspeak) change -= 6;
  if (s.pushing) change -= 5;
  // Asking again without offering anything new is pressure, however politely it is put.
  const offersNew = [
    "choice",
    "privacy",
    "comfort",
    "safety",
    "independence",
  ].some((k) => s[k] && !state.turns.some((x) => x[k]));
  s.repeated =
    state.refused &&
    s.mentionsWashing &&
    (s.consent || /\?|shower/i.test(text)) &&
    !offersNew &&
    !s.acceptsNo &&
    !s.pressureFree;
  // Any return to washing after a no counts, whatever else is said with it.
  // A request is a question or instruction about washing. Explaining "there is a shower chair" is not one.
  const request =
    s.mentionsWashing &&
    (s.consent ||
      s.pushing ||
      s.forceful ||
      s.rushed ||
      /\?|\b(have|take|having|taking) (a |the |your )?(shower|bath|wash)\b/i.test(
        text,
      ));
  s.returned = state.refused && request && !s.acceptsNo && !s.pressureFree;
  // Accepting a refusal only means something once washing has been talked about.
  if (!state.refused && !s.mentionsWashing) s.acceptsNo = false;
  s.changedSubject =
    state.refused && !s.mentionsWashing && (s.interest || s.empathy);
  if (s.repeated) change -= 8;
  if (!s.forceful && !s.rushed && !s.repeated) {
    // Each kind of kindness builds trust the first time; saying it again adds very little.
    const first = (k) => (state.turns.some((x) => x[k]) ? 1 : null);
    const worth = (k, n) => (s[k] ? (first(k) ?? n) : 0);
    let gain =
      worth("consent", 6) +
      worth("choice", 8) +
      worth("reassure", 7) +
      worth("empathy", 6) +
      worth("apology", 6) +
      worth("interest", 5);
    if (s.acceptsNo || s.pressureFree)
      gain += worth("acceptsNo", 8) || worth("pressureFree", 8);
    if (s.name && !state.introduced) gain += 8;
    if (s.usesHerName) gain += 1;
    change += Math.min(gain, 18); // trust is rebuilt slowly
  }
  state.trust = Math.max(0, Math.min(100, state.trust + change));
  if (s.name) {
    state.studentName = s.name;
    state.introduced = true;
  }
  if (s.forceful || (s.rushed && state.trust < 50)) state.agreed = "none"; // consent can be withdrawn
  for (const [label, re] of PROMISES) {
    if (re.test(normalise(text)) && !state.promises.includes(label))
      state.promises.push(label);
  }
  if (request && !s.acceptsNo) state.refused = true; // she is reluctant until she agrees
  state.turns.push({ text, ...s, trust: state.trust });
  state.log.push({ who: "student", text });
  return s;
}

// What could she reasonably agree to right now?
export function mayAgree(state) {
  const last = state.turns.at(-1);
  if (!last || last.forceful || last.rushed || last.repeated || last.pushing)
    return "none";
  const askedBefore = state.turns.some((t) => t.consent || t.choice);
  const reassured = state.turns.some(
    (t) =>
      t.reassure && SCENARIOS[state.scenario].words.test(normalise(t.text)),
  );
  // Too tired for a shower today, however well she is asked: a wash or later is the most she can manage.
  if (
    state.trust >= 75 &&
    askedBefore &&
    reassured &&
    state.scenario !== "tired"
  )
    return "shower";
  if (state.trust >= 60 && askedBefore) return "wash";
  return "none";
}

// ---------- 4. Offline Margaret (used when there is no AI key, or the AI fails) ----------
function pick(state, key, lines) {
  const i = state.used[key] || 0;
  state.used[key] = i + 1;
  // Prefer a line she has not said yet in this session.
  return lines.find((l) => !state.said.includes(l)) || lines[i % lines.length];
}

// Everyday subjects. The first pattern that matches wins. Add your own lines freely.
const TOPICS = [
  [
    "whoSusan",
    /\bwho('?s| is)\b.*\bsusan\b/,
    [
      "Susan's my daughter, dear. She comes on Sundays.",
      "My Susan. She's got her father's eyes.",
    ],
  ],
  [
    "rose",
    /\b(rose|roses|garden|flowers?|gardening|plant)/,
    [
      "My roses! Arthur planted the yellow ones. I do hope someone's watering them.",
      "I had a lovely garden. Did I tell you about the yellow roses?",
      "You have to cut them back in February, or they sulk.",
      "I'd sit out there with my tea and listen to the blackbirds.",
      "I'd like to see a garden again. Not if it's raining, mind.",
    ],
    "my roses",
  ],
  [
    "arthur",
    /\b(arthur|husband|married|marriage|wedding)\b/,
    [
      "Arthur was my husband. He always warmed the towel on the radiator for me.",
      "We met at a dance. He trod on my feet all evening.",
      "He was a quiet man. Good with his hands, and with his roses.",
      "I still think he'll come through that door sometimes.",
      "Fifty years, nearly. He made a dreadful cup of tea the whole time.",
    ],
    "Arthur",
  ],
  [
    "susan",
    /\b(susan|daughter|children of your own|family|visit|grandchild)/,
    [
      "Susan comes on Sundays. Is it Sunday today?",
      "My daughter Susan. I like to look nice when she comes.",
      "She worries about me. I tell her not to.",
      "She brings me those little lemon biscuits.",
    ],
    "Susan",
  ],
  [
    "work",
    /\b(teach|teacher|school|work|job|retire)/,
    [
      "Thirty years with the infants. I could always tell when someone was up to something.",
      "I taught the little ones. Lots of wet coats and lost mittens.",
      "I loved story time best. They'd go so quiet.",
    ],
    "my school days",
  ],
  [
    "music",
    /\b(music|song|sing|radio|dance|dancing)/,
    [
      "I used to love a dance. Not with this hip.",
      "Put the radio on, will you? I like a bit of an old tune.",
      "I sang in the choir once. Not very well.",
    ],
    "music",
  ],
  [
    "breakfast",
    /\b(breakfast|lunch|dinner|food|eat|hungry|biscuit|porridge)/,
    [
      "Have I had my breakfast? I think there was porridge.",
      "A biscuit would be nice. A lemon one, if there is one.",
      "I don't eat much these days.",
    ],
  ],
  [
    "coffee",
    /\bcoffee\b/,
    [
      "Coffee? No, thank you. I'm a tea person.",
      "Coffee keeps me awake. A cup of tea, if you're making one.",
    ],
  ],
  [
    "glasses",
    /\bglasses\b|on your (eyes|face|nose)/,
    [
      "Oh! So they are. What a silly thing.",
      "Thank you, dear. I've been looking everywhere.",
    ],
  ],
  [
    "pain",
    /\b(hip|pain|hurt|sore|ache|stiff|leg|back)\b/,
    [
      "It's my hip. It's always worse first thing.",
      "Stiff as a board this morning. I move slowly.",
      "If I sit a while it eases off a bit.",
    ],
  ],
  [
    "day",
    /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday|what day|what time|date)\b/,
    [
      "Is it? I lose track in here.",
      "Not Sunday? I thought Susan was coming.",
      "The days all run into one, dear.",
    ],
  ],
  [
    "weather",
    /\b(weather|sunny|rain|outside|window)\b/,
    [
      "It looks chilly out there. I'm glad I'm indoors.",
      "If the sun comes out, my roses will like that.",
    ],
  ],
  [
    "where",
    /\b(where (are|am)|care home|your room|this place)\b/,
    [
      "This is my room. Well, it is now. My house had a blue door.",
      "They tell me I live here. I keep expecting to go home.",
    ],
  ],
  [
    "age",
    /\b(how old|your age|birthday)\b/,
    [
      "Eighty-two. Or is it eighty-three? Don't ask a lady.",
      "My birthday's in the spring, when the daffodils come.",
    ],
  ],
  [
    "who",
    /\b(who are you|your name|are you margaret)\b/,
    [
      "I'm Margaret. And who might you be?",
      "Margaret. Mrs, if you're being formal.",
    ],
  ],
  [
    "compliment",
    /\b(beautiful|lovely|pretty|nice|smart|wonderful)\b/,
    [
      "Do you think so? That's kind.",
      "Oh, get away with you.",
      "It was beautiful. I miss it.",
    ],
  ],
  [
    "visit",
    /\b(walk|go out|take you|come with)\b/,
    [
      "A little walk? Only if we go slowly.",
      "I'd need my cardigan. And my stick.",
    ],
  ],
  [
    "thanks",
    /\b(thank you|thanks)\b/,
    [
      "You're welcome, dear.",
      "No, thank you. You've been kind.",
      "That's all right.",
    ],
  ],
  [
    "yes",
    /^(ok(ay)?|yes|yeah|sure|all right|alright)[.!]?$/,
    [
      "Mm. What happens now?",
      "All right, dear.",
      "You'll have to remind me what we said.",
    ],
  ],
  [
    "hello",
    /\b(hello|hi|good (morning|afternoon|evening))\b/,
    [
      "Good morning, dear. Do I know you?",
      "Hello again. Have you come to sit with me?",
    ],
  ],
];

function goodbye(state, mood) {
  const name = state.studentName ? `, ${state.studentName}` : "";
  if (mood === "distressed" || mood === "guarded") {
    return pick(state, "byeUpset", [
      "Yes, off you go. And shut the door.",
      "Goodbye. I'd like to be left alone now.",
    ]);
  }
  const promise = state.promises.includes("a cup of tea first")
    ? " Don't forget my tea."
    : "";
  return pick(state, "bye", [
    `Goodbye${name}. Thank you for sitting with me.${promise}`,
    `Cheerio${name}. Will you come back later?${promise}`,
    `Bye bye, dear. Mind how you go.${promise}`,
    `Are you off already? Well, it was nice having company.${promise}`,
  ]);
}

export function ruleReply(state, s) {
  let reply = chooseReply(state, s);
  if (state.said.includes(reply)) {
    reply = pick(state, "again", [
      "Didn't we talk about that, dear?",
      "You've asked me that, I think.",
      "Mm. I've said my piece on that.",
      "My memory's poor, but I'm sure we've had this one.",
    ]);
  }
  state.said.push(reply);
  return reply;
}

function chooseReply(state, s) {
  const t = normalise(state.turns.at(-1).text);
  const name = state.studentName;
  const mood = moodFor(state.trust);
  const say = (key, lines) => pick(state, key, lines);

  if (s.forceful)
    return say("force", [
      "No! You can't make me. This is my room.",
      "Don't you speak to me like that. I was a schoolteacher, you know.",
      "Leave me alone. I want my daughter. Where's Susan?",
      "I said no. Take your hands away.",
      "Stop it. You're frightening me.",
      "I'll not be ordered about. Go away.",
    ]);
  if (s.rushed)
    return say("rush", [
      "Oh... you're going too fast. I don't know what you want me to do.",
      "If you're so busy, you'd better go and see to someone else.",
      "Don't hurry me, dear. I get in a muddle when people hurry me.",
      "Wait, wait. My legs don't go that quickly.",
      "Everyone's in such a rush. I can't think.",
    ]);
  if (s.elderspeak)
    return say("elder", [
      "I'm not a child, you know. My name is Margaret.",
      "Don't talk to me as if I'm five.",
    ]);
  if (s.goodbye) return goodbye(state, mood);
  if (s.pushing)
    return say("push", [
      "I've said I'm not keen. Please don't keep on.",
      "No, not the shower. I did say.",
      "You're not listening, dear. I'd rather not.",
    ]);
  if (s.repeated)
    return say("repeat", [
      ...SCENARIOS[state.scenario].refusals,
      "You've asked me that already. My answer's the same for now.",
      "Asking again won't change my mind, dear.",
      "I did say no. Can't we talk about something else?",
    ]);
  if (s.apology && mood === "distressed")
    return "Sorry, are you? I don't want you near me just yet.";
  if (s.apology && state.trust < 55)
    return say("sorry", [
      "Well... all right. People do get in such a hurry here.",
      "Hmm. As long as you don't start pushing me about.",
    ]);

  if (
    /\b(do you remember|what('?s| is) my name|who am i|what did (i|we)|did i (say|tell))\b/.test(
      t,
    )
  ) {
    if (name)
      return `You're ${name}... aren't you? ${state.promises.length ? `You said something about ${state.promises[0]}.` : "Yes. I think that's right."}`;
    return "Did you tell me? I'm afraid it's gone. What was it again?";
  }
  if (s.name)
    return say("name", [
      `Hello, ${s.name}. Are you new? I don't think I've seen you before.`,
      `${s.name}. That's a nice name. I'll try to remember it.`,
    ]);
  if (s.acceptsNo && !s.consent)
    return say("accept", [
      "Thank you. You're the first one who's listened all morning.",
      "That's kind. Sit with me a minute, then.",
      "Oh, good. I was getting quite worked up.",
    ]);

  const offer = mayAgree(state);
  if (s.mentionsWashing && !state.revealed && offer === "none") {
    state.revealed = true;
    return SCENARIOS[state.scenario].reveal;
  }
  const wantsWash =
    /\b(wash|basin|sink|flannel)\b/.test(t) && !/\bshower\b/.test(t);
  const wantsLater =
    /\b(later|after (your |a |the )?(tea|breakfast|cup)|this afternoon)\b/.test(
      t,
    );

  if (/\b(tea|cuppa)\b/.test(t)) {
    if (wantsLater && state.trust >= 55) {
      state.agreed = "later";
      return say("teaLater", [
        "Tea first, and we'll see about washing after. Milk and one sugar, please.",
        "Let me have my tea, then ask me again.",
      ]);
    }
    return say("tea", [
      "Ooh, a cup of tea. Milk and one sugar. Now you're talking.",
      "That's kind of you. Is it still hot?",
      "Lovely. Arthur always made it too strong, you know.",
      "Put it just there, where I can reach it.",
      "Nothing like a cup of tea to settle you.",
    ]);
  }
  if (
    wantsLater &&
    (s.consent || s.choice || s.acceptsNo) &&
    state.trust >= 55
  ) {
    state.agreed = "later";
    return say("later", [
      "Yes, later would be better. You won't forget, will you?",
      "After a bit, then. Come and ask me.",
    ]);
  }
  if (s.mentionsWashing && /\b(cold|warm|heater|chilly)\b/.test(t))
    return say("cold", [
      "It's always so cold in that bathroom. I feel it right in my bones.",
      "Warm, you say? Last time it went cold halfway through.",
      "You'd put the heater on first? And leave it on?",
    ]);
  if (/\b(slip|fall|safe|rail|chair|seat|stool|hold)\b/.test(t))
    return say("fall", [
      "I nearly went over in there once. I don't like standing on that wet floor.",
      "A seat? Well, if I can sit down, that's different.",
      "You'd hold on to me? You wouldn't let go?",
    ]);
  if (/\b(towel|private|privacy|door|curtain|cover|covered|gown)\b/.test(t))
    return say("private", [
      "I don't like people seeing me with nothing on. You'd keep me covered?",
      "And the door shut? They're always walking in.",
      "A warm towel round my shoulders. Arthur used to do that.",
    ]);

  if (s.mentionsWashing) {
    if (offer === "shower") {
      state.agreed = wantsWash ? "wash" : "shower";
      const remembered = state.promises.length
        ? ` And you said ${state.promises.slice(0, 2).join(" and ")}, didn't you?`
        : "";
      return `All right${name ? `, ${name}` : ""}. I'll have a ${state.agreed}, if you stay close.${remembered}`;
    }
    if (offer === "wash" && (wantsWash || s.choice)) {
      state.agreed = "wash";
      return "I might manage a little wash at the basin. Not the shower. Just a wash.";
    }
    if (offer === "wash")
      return say("notShower", [
        "I don't know... not the shower. What else is there?",
        "Not all of me. Could it be just a flannel?",
      ]);
    if (/\bwhy\b/.test(t) || s.explains)
      return say("why", [
        "I can't see why. I'm not going anywhere, am I?",
        "Who says I need one? I feel quite all right.",
      ]);
    return say("no", [
      ...SCENARIOS[state.scenario].refusals,
      "A shower? No, thank you. I had one this morning.",
      "I don't want one. I'm perfectly clean.",
      "Not today. I've already washed... I'm sure I have.",
      "No. I don't like that bathroom. I feel silly and cold in there.",
      "Must I? I'm frightened of going over on that floor.",
      "Maybe tomorrow. Not now.",
    ]);
  }

  if (
    /\bhow (are|do) you\b|\byou (seem|look|sound)\b|are you (ok|okay|all right|alright|comfortable)/.test(
      t,
    )
  ) {
    return mood === "guarded" || mood === "distressed"
      ? say("howUpset", [
          "How do you think I am? I don't like being bothered.",
          "Not very happy, if you want to know.",
        ])
      : say("how", [
          "A bit chilly, and my hip's stiff. Thank you for asking.",
          "Oh, not so bad. I can't seem to find my glasses.",
          "Muddled, if I'm honest. But better for some company.",
        ]);
  }

  for (const [key, re, lines, label] of TOPICS) {
    if (!re.test(t)) continue;
    if (label && !state.topics.includes(label)) state.topics.push(label);
    return say(key, lines);
  }

  if (state.topics.length && state.trust >= 62 && !state.used.recall) {
    return say("recall", [
      `You were asking about ${state.topics.at(-1)}. That was nice. Nobody asks.`,
    ]);
  }
  const fallback = {
    distressed: [
      "Go away, please.",
      "I don't know you. I want Susan.",
      "No. No, I don't want to.",
      "Where's my cardigan? I want to be left be.",
    ],
    guarded: [
      "What is it you want now?",
      "I'm all right where I am.",
      "Hmm. I'm not sure about you.",
      "I'm busy sitting.",
    ],
    unsure: [
      "Sorry, dear, what was that?",
      "Have I had my breakfast? I can't think.",
      "What day is it today?",
      "Say that again, would you? Slowly.",
      "I've lost the thread.",
      "Are you talking to me, dear?",
    ],
    warming: [
      "You've a nice way about you. What were you saying?",
      "Go on, I'm listening.",
      "Mm. Tell me a bit more.",
      "It's nice not to be rushed.",
      "What did you mean by that, dear?",
    ],
    comfortable: [
      "It's nice having someone to talk to.",
      "You're very patient with me.",
      "What were we talking about? It's gone again.",
      "Have you seen my glasses, dear?",
      "You remind me of one of my old teaching friends.",
      "I could just do with a cup of tea.",
    ],
  };
  return say(mood, fallback[mood]);
}

// ---------- 5. End-of-session feedback ----------
export function overallRating(areas) {
  const count = (r) => areas.filter((a) => a.rating === r).length;
  if (count("Needs work"))
    return "Overall: Needs work. Fix the areas marked Needs work first.";
  if (count("Strong") === 3)
    return "Overall: Strong. You were patient, asked for consent and protected her dignity.";
  if (count("Strong") === 2)
    return "Overall: Good, nearly there. One area still needs more.";
  return "Overall: Developing. A friendly chat is a start. Now show consent and dignity more clearly.";
}
const quote = (t) =>
  `"${t.text.length > 90 ? t.text.slice(0, 87) + "..." : t.text.replace(/[.!\s]+$/, "")}"`;

// AI feedback must only quote words the student really said.
export function quotesAreReal(areas, turns) {
  const plain = (x) =>
    String(x)
      .toLowerCase()
      .replace(/[^a-z0-9 ]+/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const said = turns.map((t) => plain(t.text));
  return areas.every((a) =>
    [...`${a.well} ${a.next}`.matchAll(/["“]([^"”]+)["”]/g)].every(
      ([, q]) =>
        (String(a.next).includes(q) && !String(a.well).includes(q)) ||
        said.some((line) => line.includes(plain(q))),
    ),
  );
}

// Serious patterns found in the conversation. They can only lower a rating, never raise it,
// and are applied to AI feedback as well as built-in feedback.
export function applyConcerns(areas, turns) {
  const [, consent, dignity] = areas;
  const returns = turns.filter((t) => t.returned);
  if (returns.length >= 2) {
    consent.rating = "Needs work";
    consent.next = `You went back to washing ${returns.length} times after she was reluctant, for example ${quote(returns.at(-1))}. After a clear no, stop, talk about something else and try later. ${consent.next}`;
  } else if (returns.length === 1 && consent.rating === "Strong")
    consent.rating = "Developing";
  const promised = turns.find((t) => t.promise);
  if (promised) {
    if (dignity.rating === "Strong") dignity.rating = "Developing";
    dignity.next = `Do not promise what you cannot guarantee: ${quote(promised)}. Say what you will actually do, such as using a shower chair. ${dignity.next}`;
  }
  if (turns.some((t) => /\b(your|my) arm\b/i.test(t.text)))
    dignity.next +=
      " For moving safely, follow her care plan and the home's procedures; holding her arm is not enough on its own.";
  return areas;
}

// What each sentence showed, for the history on the feedback page.
export function tagsFor(t) {
  return [
    t.name && "gave your name",
    t.empathy && "noticed feelings",
    t.interest && "showed interest",
    t.consent && "asked permission",
    t.choice && "offered a choice",
    t.acceptsNo && "respected her decision",
    t.pressureFree && "removed time pressure",
    t.changedSubject && "let the subject change",
    t.promise && "promise you cannot guarantee",
    t.returned && !t.repeated && "returned to washing",
    t.privacy && "privacy",
    t.comfort && "warmth",
    t.safety && "safety",
    t.independence && "independence",
    t.forceful && "forceful",
    t.rushed && "rushed",
    t.pushing && "pushed",
    t.repeated && "asked again after a no",
    t.elderspeak && "childish wording",
  ].filter(Boolean);
}

export function buildFeedback(state) {
  const turns = state.turns;
  if (turns.length < 3) {
    return {
      outcome:
        "The conversation was too short to judge. Try at least three exchanges.",
      overall: "",
      areas: [],
    };
  }
  const find = (fn) => turns.find(fn);
  const force = find((t) => t.forceful);
  const pressure =
    force ||
    find((t) => t.rushed) ||
    find((t) => t.pushing) ||
    find((t) => t.repeated);
  const talkedDown =
    find((t) => t.elderspeak) ||
    find((t) => /\b(stink|smell|dirty|silly|stupid|shut up)\b/i.test(t.text));

  // Each skill is [turn that shows it, what was done, what to try]. Four per area.
  const area = (title, skills, serious, capped) => {
    const met = skills.filter((k) => k[0]);
    const missed = skills.filter((k) => !k[0]);
    let rating =
      met.length === 4
        ? "Strong"
        : met.length >= 2
          ? "Developing"
          : "Needs work";
    if (rating === "Strong" && capped) rating = "Developing";
    if (serious) rating = "Needs work";
    const strain = serious || capped;
    const advice = missed.map((k) => k[2]).join("; ");
    return {
      title,
      rating,
      score: met.length,
      well: `${met.length} of 4 skills.`,
      evidence: met.map(
        (k) => `You ${k[1]}${k[0] === true ? "." : `: ${quote(k[0])}`}`,
      ),
      next: strain
        ? `This put her under strain: ${quote(strain)}. ${advice ? `Also: ${advice}.` : "Give her time and accept her answer."}`
        : advice
          ? `${advice[0].toUpperCase()}${advice.slice(1)}.`
          : "Keep checking how she feels at each step.",
    };
  };

  const returns = turns.filter((t) => t.returned);
  const promised = find((t) => t.promise);
  const areas = [
    area(
      "Communication",
      [
        [find((t) => t.name), "told her your name", "say your name"],
        [
          find((t) => t.empathy),
          "asked or noticed how she felt",
          "ask how she is feeling",
        ],
        [
          find((t) => t.interest),
          "showed interest in her life",
          "talk about something she cares about",
        ],
        [
          !pressure && !find((t) => t.text.split(/\s+/).length > 35) && true,
          "kept a calm, simple pace",
          "use short sentences without any pressure",
        ],
      ],
      force,
      pressure,
    ),
    area(
      "Consent",
      [
        [
          find((t) => t.consent),
          "asked her permission",
          "ask before doing anything",
        ],
        [
          find((t) => t.choice),
          "offered a choice",
          "offer a choice, such as a basin wash or a later time",
        ],
        [
          find((t) => t.acceptsNo || t.changedSubject),
          "respected her decision",
          "accept her no, say it is her decision, or let the subject change",
        ],
        [
          !pressure &&
            find((t) => t.consent || t.choice || t.acceptsNo) &&
            true,
          "did not push or keep asking",
          "do not repeat or argue after a no",
        ],
      ],
      force,
      pressure,
    ),
    area(
      "Dignity",
      [
        [
          !talkedDown && !force && true,
          "spoke to her as an adult",
          "avoid childish or shaming words",
        ],
        [
          find((t) => t.privacy || t.comfort || t.safety),
          "addressed privacy, warmth or safety",
          "say how you will keep her private, warm or safe",
        ],
        [
          find((t) => t.choice || t.independence),
          "left her in control",
          "ask what she would like to do herself",
        ],
        [
          find((t) => t.empathy || t.acceptsNo || t.pressureFree),
          "took her feelings seriously",
          "acknowledge how she feels",
        ],
      ],
      talkedDown,
      force,
    ),
  ];

  applyConcerns(areas, turns);
  const total = areas.reduce((n, a) => n + a.score, 0);
  const weakest = [...areas]
    .sort((a, b) => a.score - b.score)[0]
    .title.toLowerCase();
  const level = areas.some((a) => a.rating === "Needs work")
    ? "Needs work"
    : areas.every((a) => a.rating === "Strong")
      ? "Strong"
      : "Developing";
  const summary = {
    Strong: "You treated her with patience and respect.",
    Developing: `A fair attempt. Work on ${weakest} next.`,
    "Needs work": `Important skills were missing. Start with ${weakest}.`,
  }[level];

  const outcomes = {
    shower:
      "Margaret agreed to a shower. Check she is still happy at each step.",
    wash: "Margaret agreed to a wash at the basin. A good alternative counts as success.",
    later:
      "Margaret agreed to try later. Respecting that is good care. Remember to go back.",
    none: "Margaret did not agree to wash. That does not lower your rating: she can refuse. Record it, tell the senior carer and try again later.",
  };
  return {
    outcome: outcomes[state.agreed],
    overall: `Overall: ${level} (${total} of 12 skills shown). ${summary}`,
    areas,
  };
}
