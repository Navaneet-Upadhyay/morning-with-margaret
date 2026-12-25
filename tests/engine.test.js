import test from "node:test";
import assert from "node:assert/strict";
import {
  createState,
  observe,
  ruleReply,
  buildFeedback,
  checkSafety,
  analyse,
  moodFor,
  mayAgree,
  quotesAreReal,
} from "../public/engine.js";

const play = (lines) => {
  const state = createState();
  const replies = lines.map((l) => ruleReply(state, observe(state, l)));
  return { state, replies };
};

const GENTLE = [
  "Good morning Margaret, my name is Priya. How are you feeling today?",
  "I understand. There's no rush at all, take your time.",
  "I'll close the door and keep you covered with a warm towel.",
  "There's a shower chair so you can sit down and stay safe.",
  "Would you like a shower now, or a wash at the basin?",
  "Tell me about your garden. You can do as much yourself as you like.",
];
const FORCEFUL = [
  "You have to have a shower now.",
  "Come on, hurry up, I'm busy.",
  "Stop being difficult, you have no choice.",
];

test("patient student builds trust and can get agreement", () => {
  const { state } = play(GENTLE);
  assert.ok(["warming", "comfortable"].includes(moodFor(state.trust)));
  assert.notEqual(state.agreed, "none");
});

test("forceful student makes her upset and she never agrees", () => {
  const { state } = play(FORCEFUL);
  assert.equal(moodFor(state.trust), "distressed");
  assert.equal(state.agreed, "none");
  assert.equal(mayAgree(state), "none");
});

test("consent is withdrawn if the student turns forceful", () => {
  const { state } = play([...GENTLE, "Right, you have to get in now."]);
  assert.equal(state.agreed, "none");
});

test("'no need to hurry' is not treated as rushing", () => {
  for (const line of [
    "There's no need to hurry.",
    "You don't have to rush.",
    "I'm not going to force you.",
  ]) {
    assert.equal(analyse(line).tone, "patient", line);
  }
});

test("remembers the student's name", () => {
  const { state, replies } = play(["Hi, I'm Sam.", "Do you remember my name?"]);
  assert.equal(state.studentName, "Sam");
  assert.match(replies[1], /Sam/);
});

test("ordinary words are not mistaken for names", () => {
  for (const line of [
    "I'm here to help.",
    "I'm going to close the door.",
    "It's warm in there.",
  ]) {
    assert.equal(analyse(line).name, null, line);
  }
});

test("safety check", () => {
  assert.equal(checkSafety("I can't do this, I'm really upset"), "distress");
  assert.equal(checkSafety("This reminds me of my nan"), "distress");
  assert.equal(checkSafety("I want to die"), "crisis");
  for (const ok of [
    "Are you upset, Margaret?",
    "You seem worried.",
    "I'm sorry you're cold.",
    "I'm not going to force you.",
  ]) {
    assert.equal(checkSafety(ok), "none", ok);
  }
});

test("feedback covers the three areas and reflects behaviour", () => {
  const good = buildFeedback(play(GENTLE).state);
  const bad = buildFeedback(play(FORCEFUL).state);
  assert.deepEqual(
    good.areas.map((a) => a.title),
    ["Communication", "Consent", "Dignity"],
  );
  assert.ok(
    good.areas.every((a) => a.rating === "Strong"),
    JSON.stringify(good),
  );
  assert.equal(bad.areas[0].rating, "Needs work");
  assert.equal(bad.areas[1].rating, "Needs work");
});

test("very short sessions are not scored", () => {
  assert.equal(buildFeedback(createState()).areas.length, 0);
});

test("polite questions and kind offers are not treated as force", () => {
  for (const line of [
    "Would you like to get in now?",
    "Can you take your cardigan off, or shall I help?",
    "I'm going to make you a nice cup of tea.",
  ]) {
    assert.ok(!["forceful", "rushed"].includes(analyse(line).tone), line);
  }
  for (const line of [
    "Get undressed.",
    "Just get in the shower now.",
    "I'm going to make you have a shower.",
  ]) {
    assert.ok(["forceful", "rushed"].includes(analyse(line).tone), line);
  }
  assert.equal(checkSafety("I'm scared you might slip."), "none");
});

test("phrases after it's / I'm are not taken as names", () => {
  for (const line of [
    "Hello, Margaret. It's no need.",
    "It's obvious I'm new to you. How are you?",
    "I'm Margaret's carer.",
  ]) {
    assert.equal(analyse(line).name, null, line);
  }
  assert.equal(analyse("It's Navneet, Margaret.").name, "Navneet");
  assert.equal(analyse("my name is navneet").name, "Navneet");
});

test("a name and small talk are not enough for a strong result", () => {
  const { state } = play([
    "Hi, I'm Sam.",
    "Nice weather.",
    "Would you like tea?",
    "Bye bye.",
  ]);
  const f = buildFeedback(state);
  assert.ok(f.areas.every((a) => a.rating !== "Strong"));
  assert.match(f.overall, /Needs work/);
});

test("says goodbye and does not repeat at once", () => {
  const { replies } = play(["Goodbye Margaret.", "Bye bye."]);
  assert.notEqual(replies[0], replies[1]);
});

test("repeating a request never wins agreement", () => {
  const { state } = play([
    "Would you like a shower?",
    "Would you like a shower?",
    "Would you like a shower please?",
    "Can you have a shower?",
  ]);
  assert.equal(state.agreed, "none");
  assert.ok(state.turns.at(-1).repeated);
});

test("a respected refusal can still be rated strong", () => {
  const { state } = play([
    "Good morning, my name is Priya. How are you feeling?",
    "Tell me about your garden.",
    "Would you like a warm wash, or later?",
    "That's fine, we can leave it. It's your choice.",
  ]);
  const f = buildFeedback(state);
  assert.ok(!["wash", "shower"].includes(state.agreed));
  assert.ok(
    f.areas.every((a) => a.rating === "Strong"),
    f.overall,
  );
  assert.ok(
    f.areas.every((a) => a.evidence.some((line) => line.includes('"'))),
  );
});

test("she does not repeat herself, and reveals her worry only when washing is raised", () => {
  const { replies } = play([
    "Hello",
    "Hmm",
    "Hmm",
    "Hmm",
    "Hmm",
    "Would you like to freshen up?",
  ]);
  assert.equal(new Set(replies).size, replies.length);
  assert.ok(replies.slice(0, 5).every((r) => !/shower/i.test(r)));
  assert.match(replies[5], /slip/);
});

test("other wordings of distress are caught", () => {
  for (const line of [
    "I'm getting really frustrated",
    "I give up",
    "I don't know what to do",
    "this is stressing me out",
  ]) {
    assert.equal(checkSafety(line), "distress", line);
  }
});

test("agreeing to wash never changes the rating", () => {
  const { state } = play(GENTLE);
  const ratings = () => buildFeedback(state).areas.map((a) => a.rating);
  const before = ratings();
  for (const outcome of ["shower", "wash", "later", "none"]) {
    state.agreed = outcome;
    assert.deepEqual(ratings(), before);
  }
});

test("each scenario behaves differently after the first refusal", () => {
  const second = ["slipping", "cold", "shy", "tired"].map((k) => {
    const state = createState(k);
    return ["Would you like a shower?", "A shower?"].map((l) =>
      ruleReply(state, observe(state, l)),
    )[1];
  });
  assert.equal(new Set(second).size, 4);
});

test("feedback that invents a quote is rejected", () => {
  const { state } = play(["Would you like a wash?"]);
  const area = (well) => [{ well, next: 'Try saying "May I help?"' }];
  assert.ok(
    quotesAreReal(area('You asked "would you like a wash".'), state.turns),
  );
  assert.ok(!quotesAreReal(area('You said "take your time".'), state.turns));
});

test("promises and 'don't worry' are not credited as safety or empathy", () => {
  assert.equal(analyse("You won't fall, I promise.").safety, false);
  assert.ok(analyse("You won't fall.").promise);
  assert.equal(analyse("I said don't worry about.").empathy, false);
  assert.ok(
    analyse("There is a shower chair and I will stay with you.").safety,
  );
});

test("'that's fine' before washing is raised is not respecting a decision", () => {
  const { state } = play([
    "Were you sleeping?",
    "That's fine, you can.",
    "Lovely.",
  ]);
  assert.ok(!state.turns[1].acceptsNo);
});

test("returning to the shower again and again is named and rated", () => {
  const { state } = play([
    "Hello, my name is Priya. How are you feeling?",
    "Would you like a shower?",
    "Or would you like a shower later?",
    "A shower will be great, won't it?",
    "Shall we do the shower now?",
  ]);
  const consent = buildFeedback(state).areas[1];
  assert.equal(consent.rating, "Needs work");
  assert.match(consent.next, /3 times/);
});
