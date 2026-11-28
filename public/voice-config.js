/* Legacy browser-side STT config — leave empty. Put your key in .env (SARVAM_API_KEY) instead; the server proxies /api/stt. */
/* Voice provider configuration.
 *
 * The app first tries the browser's built-in Web Speech API (Chrome/Edge),
 * which needs no key and supports kn-IN / en-IN.
 *
 * If you serve this page where Web Speech is unavailable (e.g. Firefox) or
 * you want a provider-grade Kannada model (recommended: Sarvam AI saarika:v2,
 * which supports kn-IN and en-IN), fill in an STT endpoint below.
 * The adapter POSTs multipart/form-data with:
 *   file        -> the recorded audio blob (webm/ogg)
 *   language_code -> "kn-IN" or "en-IN" (follows the language toggle)
 *   model       -> whatever you set here
 * and reads the transcript from the first of:
 *   data.transcript | data.text | data.results[0].alternatives[0].transcript
 * (This matches Sarvam AI's /speech-to-text response shape; adjust in voice.js
 * if your provider differs.)
 */
window.VOICE_CONFIG = {
  sttEndpoint: "",        // e.g. "https://api.sarvam.ai/speech-to-text"
  apiKey: "",             // provider API key, sent as "Authorization: Bearer <key>"
  model: "saarika:v2",    // provider model name
  maxSeconds: 10          // auto-stop for the cloud-recording fallback
};
