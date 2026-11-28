/* Voice engine: speech-to-text with live level metering.
 *
 * Engine routing (per language toggle):
 *   English -> Wispr Flow API via /api/wispr (needs WISPR_API_KEY)
 *   Kannada -> Sarvam Saaras via /api/stt   (needs SARVAM_API_KEY)
 *   otherwise -> browser Web Speech API (no key). Read-back: Voice.speak() -> Sarvam Bulbul via /api/tts,
 *   else the best installed browser voice (and it reports when no Kannada voice exists).
 *
 * Strategy A — Web Speech API (SpeechRecognition), fallback when no provider key is set.
 *   kn-IN / en-IN follow the language toggle; interim transcripts stream to
 *   the UI; Chrome ends the session automatically on silence.
 *
 * Strategy B — record-and-upload fallback: when the browser has no SpeechRecognition,
 *   audio is recorded with MediaRecorder and POSTed to VOICE_CONFIG.sttEndpoint.
 *   Tap the mic again (or maxSeconds elapses) to stop and transcribe.
 *
 * Audio is used only for transcription and released immediately after —
 * nothing is stored locally or sent anywhere else.
 */
window.Voice = (function () {
  const cfg = window.VOICE_CONFIG || {};
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const hasCloud = !!(cfg.sttEndpoint && cfg.apiKey);   // legacy: key in the browser (not recommended)
  const srv = { stt: false, tts: false, wispr: false, sttModel: "", sttMode: "transcribe" };   // keys live on the server
  const cfgListeners = [];
  try { fetch("/api/config").then(r => r.json()).then(c => { Object.assign(srv, c); cfgListeners.forEach(f => f()); }).catch(() => {}); } catch (e) {}

  // which engine handles recording for this language
  function pickProvider(langCode) {
    const kn = langCode.indexOf("kn") === 0;
    if (!kn && srv.wispr) return "wispr";
    if (kn && (srv.stt || hasCloud)) return "sarvam";   // Saaras: strongest Kannada model found
    if (SR) return "webspeech";
    if (srv.stt || hasCloud) return "sarvam";
    return null;
  }

  /* ---- 16 kHz mono WAV (what Wispr Flow expects), base64 ---- */
  async function toWavBase64(blob) {
    const AC = window.AudioContext || window.webkitAudioContext;
    const c = new AC();
    const dec = await c.decodeAudioData(await blob.arrayBuffer());
    c.close().catch(() => {});
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(dec.duration * 16000)), 16000);
    const src = off.createBufferSource(); src.buffer = dec; src.connect(off.destination); src.start();
    const pcm = (await off.startRendering()).getChannelData(0);
    const dv = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); dv.setUint32(4, 36 + pcm.length * 2, true); w(8, "WAVEfmt ");
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, 16000, true); dv.setUint32(28, 32000, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
    w(36, "data"); dv.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) { const x = Math.max(-1, Math.min(1, pcm[i])); dv.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
    const bytes = new Uint8Array(dv.buffer); let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  let session = 0;          // bumped on every start/stop — guards stale callbacks
  let active = false;
  let stream = null, ctx = null, analyser = null;
  let recog = null, recorder = null, chunks = [], timer = null;
  let userStop = false;     // set when the user taps the mic to end the session

  const live = id => id === session && active;

  function meterLoop(id, onLevel) {
    const buf = new Uint8Array(analyser.fftSize);
    (function tick() {
      if (!live(id)) return;
      analyser.getByteTimeDomainData(buf);
      let m = 0;
      for (const x of buf) m = Math.max(m, Math.abs(x - 128) / 128);
      onLevel(Math.min(1, m * 3), m);
      requestAnimationFrame(tick);
    })();
  }

  async function openMic(id) {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    ctx.createMediaStreamSource(stream).connect(analyser);
  }

  function releaseMic() {
    clearTimeout(timer); timer = null;
    if (recog) { try { recog.onend = null; recog.onerror = null; recog.abort(); } catch (e) {} recog = null; }
    if (recorder && recorder.state !== "inactive") { try { recorder.stop(); } catch (e) {} }
    recorder = null;
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    if (ctx) { ctx.close().catch(() => {}); ctx = null; }
    window.micLevel = 0; window.micActive = false;
  }

  function fail(id, cb, key) {
    if (!live(id)) return;
    active = false; session++; releaseMic();
    cb.onError(key);
    cb.onState(false);
  }

  /* ---- Strategy A: Web Speech ---- */
  function startWebSpeech(id, langCode, cb) {
    let finalText = "";
    recog = new SR();
    recog.lang = langCode;
    recog.interimResults = true;
    recog.continuous = false;
    recog.onresult = e => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t; else interim += t;
      }
      if (finalText) cb.onInterim(finalText.trim());
      else if (interim) cb.onInterim(interim);
    };
    recog.onerror = e => {
      if (!live(id)) return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed") return fail(id, cb, "micDenied");
      if (e.error === "network") return fail(id, cb, "netErr");
      if (e.error === "no-speech" || e.error === "audio-capture") return fail(id, cb, "noise");
      return fail(id, cb, "nostt");
    };
    recog.onend = () => {
      recog = null;
      if (!live(id)) return;
      const t = finalText.trim();
      active = false; session++; releaseMic();
      if (userStop) { /* intentional stop: stay silent */ }
      else if (t) return cb.onFinal(t), cb.onState(false);
      else cb.onError("noise");
      cb.onState(false);
    };
    try { recog.start(); } catch (e) { return fail(id, cb, "nostt"); }
  }

  /* ---- Strategy B: record & upload ---- */
  function startCloud(id, langCode, cb, prov) {
    chunks = [];
    const mime = (window.MediaRecorder && MediaRecorder.isTypeSupported("audio/webm"))
      ? "audio/webm" : "audio/ogg";
    recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = async () => {
      const wasUser = userStop;
      recorder = null;
      if (!live(id)) return;
      active = false; session++; releaseMic();
      if (wasUser && !chunks.length) { cb.onState(false); return; }
      const blob = new Blob(chunks, { type: mime });
      chunks = [];
      if (blob.size < 400) { cb.onError("noise"); return cb.onState(false); }
      cb.onUploading && cb.onUploading();
      try {
        let r;
        if (prov === "wispr") {
          r = await fetch("/api/wispr", { method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audio: await toWavBase64(blob), language: ["en"] }) });
        } else {
          const fd = new FormData();
          fd.append("file", blob, "visit." + (mime.includes("ogg") ? "ogg" : "webm"));
          fd.append("language_code", langCode);
          fd.append("model", srv.stt && !hasCloud ? srv.sttModel : (cfg.model || ""));
          if (srv.stt && !hasCloud && srv.sttMode) fd.append("mode", srv.sttMode);
          r = srv.stt && !hasCloud
            ? await fetch("/api/stt", { method: "POST", body: fd })
            : await fetch(cfg.sttEndpoint, { method: "POST", headers: { Authorization: "Bearer " + cfg.apiKey }, body: fd });
        }
        if (!r.ok) throw new Error("http " + r.status);
        const data = await r.json().catch(() => ({}));
        const t = (data.transcript || data.text ||
          (data.results && data.results[0] && data.results[0].alternatives &&
           data.results[0].alternatives[0].transcript) || "").trim();
        if (t) cb.onFinal(t); else cb.onError("noise");
      } catch (e) {
        cb.onError("netErr");
      }
      cb.onState(false);
    };
    recorder.start(250);
    timer = setTimeout(() => { if (live(id)) stop(); }, (cfg.maxSeconds || 20) * 1000);
  }

  /* ---- public API ---- */
  function start(langCode, cb) {
    stop();                                  // never two sessions at once
    const id = ++session;
    active = true; userStop = false;
    window.micActive = true;
    (async () => {
      try { await openMic(id); }
      catch (e) { return fail(id, cb, "micDenied"); }
      if (!live(id)) return releaseMic();
      const prov = pickProvider(langCode);
      let spoke = false, quietSince = 0;
      meterLoop(id, (lvl, raw) => {
        window.micLevel = lvl;
        cb.onLevel(raw);
        if (prov && prov !== "webspeech") {                 // recorded engines: stop ~1.6 s after the speaker goes quiet
          const now = performance.now();
          if (raw > .09) { spoke = true; quietSince = 0; }
          else if (spoke) { if (!quietSince) quietSince = now; else if (now - quietSince > 1600) stop(); }
        }
      });
      if (prov === "webspeech") startWebSpeech(id, langCode, cb);
      else if (prov) startCloud(id, langCode, cb, prov);
      else fail(id, cb, "nostt");
    })();
    return id;
  }

  function stop() {
    if (!active) return;
    userStop = true;
    if (recorder && recorder.state !== "inactive") {
      try { recorder.stop(); } catch (e) {}   // onstop finishes the flow
      return;
    }
    if (recog) { try { recog.stop(); } catch (e) {} return; } // onend finishes
    session++; active = false; releaseMic();
  }

  /* ---- read-back voice ---- */
  let audioEl = null, speakTok = 0, voices = [];
  const loadVoices = () => { try { voices = speechSynthesis.getVoices() || []; } catch (e) {} };
  if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener("voiceschanged", loadVoices); }

  function pickVoice(lang) {                      // best installed browser voice for the language
    const want = lang === "kn" ? ["kn-in", "kn"] : ["en-in", "en-gb", "en-us", "en"];
    const lc = v => (v.lang || "").toLowerCase().replace("_", "-");
    for (const w of want) {
      const hit = voices.filter(v => lc(v) === w || (w.length === 2 && lc(v).indexOf(w) === 0));
      if (hit.length) return hit.find(v => /natural|neural|online|google/i.test(v.name)) || hit[0];
    }
    return null;
  }
  function cancelSpeech() {
    speakTok++;
    if (audioEl) { try { audioEl.pause(); } catch (e) {} audioEl = null; }
    try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch (e) {}
  }
  // resolves "cloud" | "browser" | "novoice" (no voice for that language on this device)
  async function speak(text, lang) {
    cancelSpeech();
    const tok = speakTok;
    if (!text) return "browser";
    if (srv.tts) {
      try {
        const r = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, lang }) });
        if (!r.ok) throw new Error("tts " + r.status);
        const blob = await r.blob();
        if (tok !== speakTok) return "cloud";       // superseded by a newer request
        const url = URL.createObjectURL(blob);
        audioEl = new Audio(url);
        audioEl.onended = () => URL.revokeObjectURL(url);
        await audioEl.play();
        return "cloud";
      } catch (e) { /* fall through to the browser voice */ }
    }
    if (!("speechSynthesis" in window)) return "novoice";
    if (!voices.length) loadVoices();
    const vo = pickVoice(lang);
    if (!vo && lang === "kn") return "novoice";
    const u = new SpeechSynthesisUtterance(text);
    u.lang = vo ? vo.lang : (lang === "kn" ? "kn-IN" : "en-IN");
    if (vo) u.voice = vo;
    u.rate = .92;
    speechSynthesis.speak(u);
    return "browser";
  }

  return {
    start, stop, speak, cancelSpeech,
    isActive: () => active,
    usingWebSpeech: () => !!SR,
    usingCloud: () => !SR && (hasCloud || srv.stt),
    engines: l => ({ stt: pickProvider(Voice_lc(l)), tts: srv.tts ? "sarvam" : "browser" }),
    onConfig: f => cfgListeners.push(f),
    langCode: l => (l === "kn" ? "kn-IN" : "en-IN")
  };
  function Voice_lc(l) { return l === "kn" ? "kn-IN" : "en-IN"; }
})();
