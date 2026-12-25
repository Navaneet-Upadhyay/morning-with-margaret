# Morning with Margaret

A browser role-play where a care student speaks with **Margaret**, a fictional 82-year-old care home resident with mild memory loss who is reluctant to have a shower.

The aim is to practise **communication, consent and dignity**, not to get her into the shower. She is allowed to say no.

> Prototype for practice only. It is not an assessment tool, and its feedback and distress detection can be wrong.

## Features

- Hands-free voice conversation, with typing as a backup
- Margaret remembers the conversation and reacts to how the student speaks
- Four concerns: fear of falling, cold, embarrassment, tiredness (or one at random)
- Stops the role-play if the student seems distressed, with an always-visible trainer button
- Feedback on communication, consent and dignity, with the conversation to review
- Works without an API key using built-in replies

## Requirements

- Node.js 20.12 or later
- Google Chrome (recommended) or Safari for voice input
- A microphone and speakers
- Optional: a Gemini API key

There are no packages to install.

## Quick start

```
git clone https://github.com/Navaneet-Upadhyay/morning-with-margaret
cd morning-with-margaret
node server.js
```

Open http://localhost:3000 and allow the microphone. Press Ctrl+C to stop the server.

Do not open `index.html` directly or use Live Server: the app needs `server.js`.

## Turn on AI mode (optional)

1. Create a key at https://aistudio.google.com.
2. Copy `.env.example` to `.env`.
3. Add your key:

   ```
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   PORT=3000
   ```

4. Run `node check-ai.js` to confirm the key works.
5. Restart `node server.js`. The terminal shows `AI mode`.

If one model is busy, the server tries others. If all fail, built-in replies take over.

**Never commit `.env`.** It is already listed in `.gitignore`.

## How to use it

1. Choose a concern, or leave **Surprise me**, then press **Knock and go in**.
2. Speak after Margaret finishes. A short pause sends what you said.
3. Greet her, ask how she is, explore her worry, offer a choice and accept her answer.
4. Press **Finish and see feedback** (at least three turns).

Example lines:

- "Good morning Margaret, my name is Priya. How are you feeling today?"
- "What worries you about the bathroom?"
- "Would you like a wash at the basin now, or after your tea?"
- "That's your choice. We can try later."

## How one turn works

1. The browser turns speech into text.
2. The text is checked for distress before anything is sent to the AI.
3. Built-in rules update Margaret's mood and memory and limit what she may agree to.
4. Gemini writes the reply, or built-in rules do if it is unavailable.
5. The browser reads the reply aloud.

## Project structure

```
server.js            local server, Gemini calls, AI instructions
check-ai.js          tests the API key and models
public/
  index.html         page
  styles.css         design
  app.js             voice, conversation, safety screen, feedback screen
  engine.js          safety check, behaviour, memory, scenarios, feedback rules
  config.js          trainer name, helpline, speech language
tests/
  engine.test.js     behaviour and safety tests
```

Before use, set your trainer's details in `public/config.js`.

## Tests

```
node --test
```

These 23 tests were written during development. They are not independent validation, and they do not test Gemini's replies or real microphone input.

## Troubleshooting

| Problem | What to try |
|---|---|
| Replies seem scripted | Check the terminal says `AI mode`; run `node check-ai.js` |
| Error 503 or timeout | The model is busy. Try later or change `GEMINI_MODEL` |
| Error 429 | Free-tier limit reached |
| Microphone not working | Use Chrome, and allow the microphone in the address bar |
| Words often misheard | Set `speechLang` to `en-IN` in `public/config.js` |
| `EADDRINUSE` | Stop the old server, or change `PORT` in `.env` |

## Privacy and safety

- Use no real student or resident details.
- In AI mode, conversation text goes to Google. On unpaid use it may be used to improve Google's products and be read by human reviewers.
- The browser's speech service may process audio.
- The API key is read only by the local server.
- Google's [API terms](https://aistudio.google.com/docs/terms) require users to be 18 or over, restrict apps likely to be used by under-18s and clinical use, and require paid services for users in the EEA, UK or Switzerland.

## Limitations and next steps

Distress detection depends on words, not tone. AI replies and feedback can be inconsistent or inaccurate. No care educator has reviewed the content, and the app runs only on your own computer.

Next: educator review, comparison with trainer judgements, better distress detection, a consented pilot and secure hosting.

## Credits

Designed and tested by **Navaneet Upadhyay**, with the help of AI assistants: Claude (coding) and ChatGPT (review and suggestions).