# Anganwadi Voice Register — ORYZO redesign

## Run it
```
docker compose up --build      # then open http://localhost:3000
```
No `.env` and no keys are needed to start. Without Docker: `node server.js` (Node 18+, zero dependencies).
`preview.html` (shipped separately) is the same front-end as one file (records then stay in the browser only).

## APIs & voice engines
| Job | Engine | Key (env) |
|---|---|---|
| **English recording** | [Wispr Flow API](https://api-docs.wisprflow.ai) via `POST /api/wispr` (16 kHz WAV, `language:["en"]`) | `WISPR_API_KEY` (approval-gated: platform.wisprflow.ai) |
| **Kannada recording** | Sarvam **Saaras v4** (`kn-IN`) via `POST /api/stt` | `SARVAM_API_KEY` |
| **Read-back, Kannada + English** | Sarvam **Bulbul v3** (`kn-IN` / `en-IN`, number normalisation on) via `POST /api/tts` | `SARVAM_API_KEY` |
| Fallback for all of the above | Browser Web Speech (recognition + synthesis), no key | — |
| Saved visits | `GET/PUT /api/records` (Docker volume) | — |

Missing keys never block startup: the app falls back to the browser engines and says "key not set".
If no Kannada voice is installed on the device, the UI says so instead of mispronouncing.

Read-back text is built for speech (`readbackSpoken()` in `app.js`): numbers become words
(9.5 -> ಒಂಬತ್ತೂವರೆ, 8 -> ಎಂಟು), "ಸೆಂ.ಮೀ" is spoken as "ಸೆಂಟಿಮೀಟರ್", English says "centimetres".
Tune the voice with `TTS_SPEAKER` / `TTS_MODEL` / `TTS_PACE` in `.env`.

## Where records are stored
Confirmed visits ("Yes") are saved to the **Records** section. They are written to the server (`data/records.json`,
a Docker volume) and mirrored in the browser's `localStorage` (key `anganwadi.records.v1`) as an offline fallback. Each record can be deleted,
all can be cleared, and **Download CSV** exports them (UTF-8 with BOM, so Kannada opens correctly in Excel).
Audio and transcripts are never stored. The store is single-tenant (no login) — fine for a prototype; add auth + a database before real use.

## Kannada font
The Akshar font file wasn't included in the upload, so it can't be bundled. Drop it at
`public/fonts/Akshar-Kannada.woff2` (or `.ttf`) and it is picked up automatically. Until then the stack uses an
installed Akshar / Tunga / Nirmala UI, then the Noto Sans Kannada webfont.

## Files
| file | role |
|---|---|
| `server.js` | zero-dependency Node server + API |
| `Dockerfile`, `docker-compose.yml`, `.env.example` | one-command start |
| `public/index.html` | structure + SVG fallback mic for browsers without WebGL2 |
| `public/styles.css` | tokens, type, components, responsive, reduced-motion |
| `public/scene.js` | WebGL2 microphone + floor + listening animation |
| `public/app.js`, `voice.js`, `voice-config.js` | parser, state machine, STT (Web Speech + cloud fallback) |
| `public/fonts/` | Young Serif (woff + ttf), OFL licence |
