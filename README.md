# Story-Begleiter

Screen version of the AI theatrical reading companion for children aged 4–12: an open picture book on a wooden desk
plus the round companion device with a face. German UI and speech. The name lives in one place: `src/config.ts` (`APP.name`).

## Run

```bash
npm install
cp .env.example .env      # add the keys (see below); without keys the app still runs
npm run dev               # app on http://localhost:5173, API on :8787
```

Production: `npm run build && npm start` (serves `dist/` and the API on `PORT`, default 8787). Serve it over HTTPS,
because browsers only allow the microphone on HTTPS (or localhost).

| Variable | What for | Without it |
|---|---|---|
| `ANTHROPIC_API_KEY` | Live answers in the open conversation and improv (Claude) + moderation + yes/no check | Every live answer is replaced by a pre-written safe line (flagged in the log) |
| `ELEVENLABS_API_KEY` | Live voice for AI answers and for help words that have no recording | Browser voice (`speechSynthesis`) |
| `TTS_SIGNING_SECRET` | Signs the voice links (`/api/tts/…`) | Random secret per server start |
| `CLAUDE_MODEL`, `CLAUDE_CHECK_MODEL` | Override the models (default `claude-opus-5-5`, checks `claude-haiku-5-5`) | – |
| `ELEVENLABS_LIVE_MODEL` | Live voice model (default `eleven_flash_v2_5`) | – |

The keys stay on the server and never reach the browser.

## Tests

```bash
npm test                       # 135 unit tests: safety suite, reading matcher, turn-taking
npx tsx scripts/safety-report.ts   # writes SAFETY-REPORT.md (every simulated child input, good and malicious AI)
npm run e2e                    # read-through of all three age modes in Chromium, fake microphone, simulated AI
```

`npm run e2e` starts its own servers with `SIMULIERTE_KI=1` (a simulated AI, never used in production) and
`?schnell=1` (all waits 20× shorter, voices simulated). Screenshots and session logs land in `e2e/out/`.

## Adding a book

One file in `src/books/` (copy `fenna-rettet-den-mond.ts`), add it to `src/books/index.ts`, put the pictures in
`public/books/<id>/`. Then record its fixed lines:

```bash
ELEVENLABS_API_KEY=… npx tsx scripts/record-lines.ts --dry-run   # what is missing + credits
ELEVENLABS_API_KEY=… npx tsx scripts/record-lines.ts
```

Voice IDs are in the book file (`characters.*.voice.voiceId`), so voices can be swapped in one place.

## Where things are

- `src/engine/session.ts` – the story flow per mode, open conversation, reading support
- `src/speech/recognition.ts` – Web Speech API (de-DE), hands-free listening, typed fallback
- `src/audio/voice.ts` – recorded line → live voice → browser voice; mouth follows the audio
- `src/audio/sound.ts` – night ambience + music-box lullaby + all effects, synthesised in the browser; ElevenLabs effect files in `public/audio/sfx/` replace them automatically
- `src/shared/safety/` – bad-word filter and masking, child-input classifier, AI output checks
- `server/pipeline.ts` – the safety chain for every AI answer
- `src/state/log.ts` – on-device session log, metrics, CSV/JSON/text export
