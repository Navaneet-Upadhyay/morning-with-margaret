import {
  overallRating,
  createState,
  observe,
  ruleReply,
  buildFeedback,
  checkSafety,
  moodFor,
  mayAgree,
  tagsFor,
  quotesAreReal,
  applyConcerns,
  CUES,
  SCENARIOS,
  OPENINGS,
} from "./engine.js";
import { CONFIG } from "./config.js";

const $ = (id) => document.getElementById(id);
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;

let state = createState();
let lastSent = { text: "", at: 0 };
let lastOpening = -1;
let session = 0; // goes up on stop or restart, so late replies are thrown away
let busy = false;
let useAI = false;
let recognition = null;
let heard = "";

fetch("/api/status")
  .then((r) => r.json())
  .then((d) => {
    useAI = d.ai;
  })
  .catch(() => {})
  .finally(() => {
    const voice = Recognition
      ? "Your browser's speech service turns your voice into text."
      : "This browser cannot take voice input. Use Chrome or Safari, or type instead.";
    const ai = useAI
      ? "What you say is sent to Google's Gemini service to create replies."
      : "";
    $("modeNote").textContent = `${voice} ${ai}`;
  });

// ---------- Voice out ----------
let speaking = false;
let speakTimer = null;
let current = null; // keeps the utterance alive so its end event still fires

function talking(id, on) {
  $(id).classList.toggle("talking", on);
}

function quiet() {
  clearTimeout(speakTimer);
  current = null;
  speaking = false;
  synth?.cancel();
  talking("figMargaret", false);
}

function speak(text) {
  quiet();
  stopListening(true); // never record Margaret's own voice
  speaking = true;
  talking("figMargaret", true);
  $("status").textContent = "Margaret is speaking. Listen.";
  const done = () => {
    if (!speaking) return;
    quiet();
    listen();
  };
  if (!synth) {
    speakTimer = setTimeout(done, 1500);
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices().filter((v) => v.lang.startsWith("en"));
  u.voice =
    voices.find((v) =>
      /female|hazel|susan|libby|sonia|serena|martha|kate|moira/i.test(v.name),
    ) ||
    voices.find((v) => v.lang === CONFIG.speechLang) ||
    null;
  u.lang = u.voice?.lang || CONFIG.speechLang;
  const upset = ["distressed", "guarded"].includes(moodFor(state.trust));
  u.rate = upset ? 0.98 : 0.85;
  u.pitch = upset ? 1.05 : 0.9;
  u.onend = u.onerror = () => {
    if (current === u) setTimeout(done, 250);
  };
  current = u;
  speakTimer = setTimeout(done, 3000 + text.length * 110); // in case the browser never reports the end
  synth.speak(u);
}

// ---------- Voice in: hands-free ----------
let micOn = true;
let silenceTimer = null;
let mouthTimer = null;

function stopListening(discard) {
  clearTimeout(silenceTimer);
  talking("figYou", false);
  if (!recognition) return;
  if (discard) {
    heard = "";
    recognition.onend = recognition.onresult = recognition.onerror = null;
    recognition.abort();
    recognition = null;
  } else recognition.stop(); // onend then sends what was heard
}

function moveMyMouth() {
  talking("figYou", true);
  clearTimeout(mouthTimer);
  mouthTimer = setTimeout(() => talking("figYou", false), 600);
}

// Is it the student's turn?
const myTurn = () =>
  micOn &&
  !busy &&
  !speaking &&
  !$("room").hidden &&
  !$("safety").open &&
  !document.hidden &&
  document.activeElement !== $("typeInput");

function listen() {
  if (!Recognition) {
    $("status").textContent = "Your turn. Type what you would say.";
    return;
  }
  if (!micOn) {
    $("status").textContent = "Microphone paused.";
    return;
  }
  if (recognition || !myTurn()) return;
  heard = "";
  recognition = new Recognition();
  recognition.lang = CONFIG.speechLang;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.onresult = (e) => {
    heard = Array.from(e.results)
      .map((r) => r[0].transcript)
      .join(" ");
    $("status").textContent = heard;
    moveMyMouth();
    clearTimeout(silenceTimer);
    silenceTimer = setTimeout(() => stopListening(false), 1800); // a pause means you have finished
  };
  recognition.onerror = (e) => {
    if (["no-speech", "aborted"].includes(e.error)) return; // just listen again
    micOn = false;
    showMicButton();
    $("status").textContent =
      e.error === "not-allowed"
        ? "The microphone is blocked. Allow it in the address bar, or type instead."
        : "Voice input failed. Press Turn microphone on to retry, or type instead.";
  };
  recognition.onend = () => {
    clearTimeout(silenceTimer);
    const text = heard.trim();
    heard = "";
    recognition = null;
    if (text) takeTurn(text);
    else if (micOn) setTimeout(listen, 300);
  };
  recognition.start();
  $("status").textContent = "Your turn. Just speak.";
}

function showMicButton() {
  $("micBtn").textContent = micOn ? "Pause microphone" : "Turn microphone on";
}

// ---------- Conversation ----------
function addLine(who, text, source) {
  const li = document.createElement("li");
  li.className = who;
  const label = document.createElement("b");
  label.textContent =
    who === "margaret" ? `Margaret${source ? ` (${source})` : ""}` : "You";
  li.append(label, document.createTextNode(text));
  $("log").append(li);
  $("log").scrollTop = $("log").scrollHeight;
}
function showMood() {
  const mood = moodFor(state.trust);
  $("cue").textContent = CUES[mood];
  $("cue").dataset.mood = mood;
  $("scene").dataset.mood = mood;
}
function margaretSays(text, source) {
  state.log.push({ who: "margaret", text });
  addLine("margaret", text, source);
  showMood();
  speak(text);
}
function setBusy(value) {
  busy = value;
  for (const el of [$("micBtn"), $("endBtn")]) el.disabled = value;
  if (!Recognition) $("micBtn").disabled = true;
}

async function post(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(32000),
  });
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

async function takeTurn(text) {
  if (!text.trim()) return;
  // Safety comes before everything, even while Margaret is still thinking.
  const urgent = checkSafety(text);
  if (urgent !== "none") {
    addLine("student", text);
    return stepOut(urgent);
  }
  if (busy) return;
  // Ignore the same sentence arriving twice (double press or microphone echo).
  if (text.trim() === lastSent.text && Date.now() - lastSent.at < 3000) return;
  lastSent = { text: text.trim(), at: Date.now() };
  stopListening(true);

  const mine = session;
  setBusy(true);
  addLine("student", text);
  const signals = observe(state, text);
  showMood();
  $("status").textContent = "Margaret is thinking...";
  let reply = null;
  if (useAI) {
    try {
      const data = await post("/api/reply", {
        log: state.log,
        mood: moodFor(state.trust),
        mayAgree: mayAgree(state),
        concern: state.scenario,
        memory: {
          studentName: state.studentName,
          promises: state.promises,
          topics: state.topics,
          agreed: state.agreed,
          studentAskedAgain: signals.repeated,
        },
      });
      if (mine !== session) return;
      if (data.studentDistressed === true) {
        setBusy(false);
        return stepOut("distress");
      }
      if (typeof data.reply === "string" && data.reply.trim()) {
        reply = data.reply.trim();
        const limit = mayAgree(state);
        const calm = ["warming", "comfortable"].includes(moodFor(state.trust));
        if (
          (data.agreed === "shower" && limit === "shower") ||
          (data.agreed === "wash" && limit !== "none") ||
          (data.agreed === "later" && calm)
        )
          state.agreed = data.agreed;
      }
    } catch {
      if (mine !== session) return;
      console.warn("AI did not answer; used a built-in reply.");
    }
  }
  setBusy(false);
  margaretSays(reply || ruleReply(state, signals));
}

// ---------- Stepping out of character ----------
function stepOut(risk) {
  session++;
  stopListening(true);
  quiet();
  setBusy(false);
  $("safetyText").textContent =
    risk === "crisis"
      ? "It sounds like you may not be safe. You matter more than this exercise. Please tell someone now and do not stay on your own."
      : "It sounds like this might be hard for you right now. That is all right. Please take a break and speak to a trainer.";
  if (risk === "button")
    $("safetyText").textContent =
      "You chose to stop. Take whatever time you need.";
  $("trainerText").textContent =
    `Speak to ${CONFIG.trainerName}. ${CONFIG.trainerContact}`;
  $("helplineText").textContent = CONFIG.helpline;
  $("resumeBtn").hidden = risk === "crisis";
  if (!$("safety").open) $("safety").showModal();
}

// ---------- Feedback ----------
function renderFeedback(result) {
  $("outcome").textContent = result.outcome;
  $("overall").textContent = result.areas.length
    ? overallRating(result.areas)
    : "";
  $("areas").replaceChildren(
    ...result.areas.map((a) => {
      const div = document.createElement("div");
      div.className = "area";
      const h = document.createElement("h3");
      const rating = document.createElement("span");
      rating.textContent = a.rating;
      h.append(a.title, rating);
      const well = document.createElement("p");
      well.textContent = `What worked: ${a.well}`;
      const next = document.createElement("p");
      next.textContent = `Try next: ${a.next}`;
      const list = document.createElement("ul");
      for (const line of a.evidence || []) {
        const item = document.createElement("li");
        item.textContent = line;
        list.append(item);
      }
      div.append(h, well, list, next);
      return div;
    }),
  );
}

async function finish() {
  session++;
  const mine = session;
  stopListening(true);
  quiet();
  let result = buildFeedback(state);
  $("room").hidden = true;
  $("feedback").hidden = false;
  renderFeedback(result);
  $("history").open = false;
  let n = 0;
  $("historyList").replaceChildren(
    ...state.log.map((m) => {
      const li = document.createElement("li");
      li.textContent = `${m.who === "student" ? "You" : "Margaret"}: ${m.text}`;
      const turn = m.who === "student" ? state.turns[n++] : null;
      if (turn && tagsFor(turn).length) {
        const note = document.createElement("small");
        note.textContent = `Noticed: ${tagsFor(turn).join(", ")}`;
        li.append(note);
      }
      return li;
    }),
  );
  $("feedback").focus();
  if (useAI && result.areas.length) {
    $("outcome").textContent = "Writing your feedback...";
    try {
      const data = await post("/api/feedback", { log: state.log });
      const ratings = ["Strong", "Developing", "Needs work"];
      if (
        typeof data.overall === "string" &&
        data.areas?.length === 3 &&
        data.areas.every(
          (a) => ratings.includes(a.rating) && a.title && a.well && a.next,
        ) &&
        quotesAreReal(data.areas, state.turns)
      ) {
        applyConcerns(data.areas, state.turns);
        result = data;
      }
    } catch {
      /* keep the built-in feedback */
    }
    if (mine === session) renderFeedback(result);
  }
}

function start() {
  session++;
  const keys = Object.keys(SCENARIOS);
  const chosen = $("scenario").value;
  state = createState(
    chosen === "random"
      ? keys[Math.floor(Math.random() * keys.length)]
      : chosen,
  );
  lastSent = { text: "", at: 0 };
  setBusy(false);
  $("log").replaceChildren();
  $("status").textContent = "";
  $("intro").hidden = $("feedback").hidden = true;
  $("room").hidden = false;
  micOn = true;
  showMicButton();
  let next;
  do next = Math.floor(Math.random() * OPENINGS.length);
  while (next === lastOpening);
  lastOpening = next;
  margaretSays(OPENINGS[next]);
}

$("startBtn").onclick = start;
$("againBtn").onclick = start;
$("endBtn").onclick = finish;
$("micBtn").onclick = () => {
  micOn = !micOn;
  showMicButton();
  if (!micOn) stopListening(true);
  if (!speaking) listen();
};
// Typing pauses the microphone, so it does not talk over you.
$("typeInput").onfocus = () => {
  stopListening(true);
  $("status").textContent = "Typing. The microphone is waiting.";
};
$("typeInput").onblur = () => setTimeout(listen, 300);
document.addEventListener("visibilitychange", () =>
  document.hidden ? stopListening(true) : listen(),
);
$("typeForm").onsubmit = (e) => {
  e.preventDefault();
  const text = $("typeInput").value;
  if (busy && checkSafety(text) === "none") return; // keep the words in the box until she has replied
  $("typeInput").value = "";
  stopListening(true);
  quiet();
  moveMyMouth();
  $("typeInput").blur();
  takeTurn(text);
};
$("helpBtn").onclick = () => stepOut("button");
$("resumeBtn").onclick = () => {
  $("safety").close();
  listen();
};
// Ending after a safety stop: no scores, just a calm way out.
$("leaveBtn").onclick = () => {
  $("safety").close();
  state = createState();
  $("room").hidden = $("feedback").hidden = true;
  $("intro").hidden = false;
};
$("safety").addEventListener("cancel", (e) => e.preventDefault());
