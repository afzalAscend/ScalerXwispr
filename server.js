/* Anganwadi Voice Register — tiny zero-dependency server (Node 18+).
 *  - serves ./public (the app)
 *  - GET/PUT /api/records   -> visit records, persisted to DATA_DIR/records.json
 *  - POST    /api/wispr     -> English dictation via Wispr Flow API (needs WISPR_API_KEY)
 *  - POST    /api/stt       -> Kannada speech-to-text via Sarvam Saaras (needs SARVAM_API_KEY)
 *  - POST    /api/tts       -> spoken read-back, Kannada + English, via Sarvam Bulbul (needs SARVAM_API_KEY)
 *                              Without keys the app still starts; the browser's own speech is used and the UI says "key not set".
 *  - GET     /api/config    -> tells the UI which optional services are configured
 *  - GET     /api/health
 * No secret is ever sent to the browser.
 */
const http = require("http"), fs = require("fs"), path = require("path");

const PORT = +process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DB = path.join(DATA_DIR, "records.json");
const STT_URL = process.env.STT_ENDPOINT || "https://api.sarvam.ai/speech-to-text";
const STT_MODEL = process.env.STT_MODEL || "saaras:v4";          // Sarvam Saaras: best Kannada model found
const STT_MODE = process.env.STT_MODE || "transcribe";           // transcribe = formatted text + numbers as digits
const TTS_URL = process.env.TTS_ENDPOINT || "https://api.sarvam.ai/text-to-speech";
const TTS_MODEL = process.env.TTS_MODEL || "bulbul:v3";
const TTS_SPEAKER = process.env.TTS_SPEAKER || "shubh";          // any speaker valid for TTS_MODEL
const TTS_PACE = Math.min(2, Math.max(.5, +process.env.TTS_PACE || .95));
const WISPR_URL = process.env.WISPR_ENDPOINT || "https://platform-api.wisprflow.ai/api/v1/dash/api";
const key = () => (process.env.SARVAM_API_KEY || "").trim();
const wkey = () => (process.env.WISPR_API_KEY || "").trim();
const ttsCache = new Map();                                      // repeated prompts cost nothing

const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".json": "application/json", ".png": "image/png", ".ico": "image/x-icon" };

function readRecords() { try { const v = JSON.parse(fs.readFileSync(DB, "utf8")); return Array.isArray(v) ? v : []; } catch { return []; } }
function writeRecords(list) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(list)); fs.renameSync(tmp, DB);   // atomic write
}
function body(req, limit) {
  return new Promise((ok, no) => {
    const chunks = []; let n = 0;
    req.on("data", c => { n += c.length; if (n > limit) { no(new Error("too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => ok(Buffer.concat(chunks))); req.on("error", no);
  });
}
const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); };
const clean = r => ({
  id: String(r.id || "").slice(0, 40), ts: +r.ts || Date.now(), name: String(r.name || "").slice(0, 80),
  age: Number.isFinite(+r.age) && r.age !== null ? +r.age : null, weight: Number.isFinite(+r.weight) && r.weight !== null ? +r.weight : null,
  height: Number.isFinite(+r.height) && r.height !== null ? +r.height : null,
  vac: Array.isArray(r.vac) ? r.vac.map(String).slice(0, 12) : [], notes: String(r.notes || "").slice(0, 500)
});

async function api(req, res, url) {
  if (url === "/api/health") return json(res, 200, { ok: true });
  if (url === "/api/config") return json(res, 200, { stt: !!key(), tts: !!key(), wispr: !!wkey(), sttModel: STT_MODEL, sttMode: STT_MODE });
  if (url === "/api/records") {
    if (req.method === "GET") return json(res, 200, readRecords());
    if (req.method === "PUT") {
      let list; try { list = JSON.parse((await body(req, 2e6)).toString("utf8")); } catch { return json(res, 400, { error: "invalid json" }); }
      if (!Array.isArray(list)) return json(res, 400, { error: "expected an array" });
      writeRecords(list.slice(0, 5000).map(clean)); return json(res, 200, { ok: true });
    }
    return json(res, 405, { error: "method not allowed" });
  }
  if (url === "/api/stt" && req.method === "POST") {
    if (!key()) return json(res, 501, { error: "key not set" });          // graceful: the UI shows "key not set"
    try {
      const buf = await body(req, 12e6);
      const r = await fetch(STT_URL, { method: "POST", headers: { "api-subscription-key": key(), "Content-Type": req.headers["content-type"] || "" }, body: buf });
      const text = await r.text(); res.writeHead(r.status, { "Content-Type": "application/json" }); return res.end(text);
    } catch (e) { return json(res, 502, { error: "speech service unreachable" }); }
  }
  if (url === "/api/wispr" && req.method === "POST") {                 // English dictation: Wispr Flow
    if (!wkey()) return json(res, 501, { error: "key not set" });
    let j; try { j = JSON.parse((await body(req, 12e6)).toString("utf8")); } catch { return json(res, 400, { error: "invalid json" }); }
    if (!j.audio || typeof j.audio !== "string") return json(res, 400, { error: "audio required" });
    try {
      const r = await fetch(WISPR_URL, { method: "POST",
        headers: { Authorization: "Bearer " + wkey(), "Content-Type": "application/json" },
        body: JSON.stringify({ audio: j.audio, language: ["en"],
          context: { app: { type: "other" }, dictionary_context: ["Anganwadi", "BCG", "Polio", "Penta", "Measles", "kilos", "months"] } }) });
      const t = await r.text(); res.writeHead(r.status, { "Content-Type": "application/json" }); return res.end(t);
    } catch { return json(res, 502, { error: "speech service unreachable" }); }
  }
  if (url === "/api/tts" && req.method === "POST") {                   // read-back voice (Kannada + English): Sarvam Bulbul
    if (!key()) return json(res, 501, { error: "key not set" });
    let j; try { j = JSON.parse((await body(req, 20e3)).toString("utf8")); } catch { return json(res, 400, { error: "invalid json" }); }
    const text = String(j.text || "").trim().slice(0, 2500); if (!text) return json(res, 400, { error: "text required" });
    const lc = j.lang === "kn" ? "kn-IN" : "en-IN", ck = lc + "|" + text;
    let audio = ttsCache.get(ck);
    if (!audio) {
      try {
        const r = await fetch(TTS_URL, { method: "POST", headers: { "api-subscription-key": key(), "Content-Type": "application/json" },
          body: JSON.stringify({ text, language_code: lc, model: TTS_MODEL, speaker: TTS_SPEAKER, pace: TTS_PACE,
            speech_sample_rate: 24000, output_audio_codec: "mp3", enable_preprocessing: true }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.audios || !d.audios[0]) return json(res, r.ok ? 502 : r.status, { error: "tts failed" });
        audio = Buffer.from(d.audios[0], "base64");
        if (ttsCache.size > 150) ttsCache.delete(ttsCache.keys().next().value);
        ttsCache.set(ck, audio);
      } catch { return json(res, 502, { error: "speech service unreachable" }); }
    }
    res.writeHead(200, { "Content-Type": "audio/mpeg", "Content-Length": audio.length, "Cache-Control": "no-store" }); return res.end(audio);
  }
  json(res, 404, { error: "not found" });
}

http.createServer(async (req, res) => {
  const url = decodeURIComponent((req.url || "/").split("?")[0]);
  try {
    if (url.startsWith("/api/")) return await api(req, res, url);
    let file = path.normalize(path.join(PUBLIC, url === "/" ? "index.html" : url));
    if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }            // no path traversal
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found"); }
      res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-cache" });
      res.end(data);
    });
  } catch (e) { json(res, 500, { error: "server error" }); }
}).listen(PORT, "0.0.0.0", () => console.log("Anganwadi Voice Register on :" + PORT + (key() ? " | Sarvam STT+TTS on" : " | Sarvam: key not set") + (wkey() ? " | Wispr on" : " | Wispr: key not set")));
