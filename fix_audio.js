const fs = require('fs');
const path = 'c:/Users/moset/Downloads/komal/komal/public/app.js';
let content = fs.readFileSync(path, 'utf-8');
const old = `// Keep call tones out of the microphone path; the OS handles push-notification sound.
function stopCallSounds() {
  // No-op kept for compatibility – called on call end/connect throughout the code
}
function startRingbackTone() {
  // Removed: was causing echo on the caller's side before the callee picked up.
  // The OS notification plays the device ringtone on the callee's side instead.
}
function startIncomingRingtone() {
  // Vibrate while the in-app answer prompt is visible.
  try { navigator.vibrate?.([600, 200, 600, 200, 600, 200, 600, 200, 600]); } catch {}
}`;
const newText = `// Call audio state – keeps ringback/ringtone tones out of the microphone path so there is no echo.
let _callAudioCtx = null;
let _callToneTimer = null;

function _callAudioContext() {
  if (!_callAudioCtx) _callAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return _callAudioCtx;
}

function stopCallSounds() {
  // Stop any ringback/ringtone tones and vibration – called on call end/connect.
  if (_callToneTimer) { clearTimeout(_callToneTimer); _callToneTimer = null; }
  if (_callAudioCtx) {
    try { _callAudioCtx.close(); } catch {}
    _callAudioCtx = null;
  }
  try { navigator.vibrate?.(0); } catch {}
}

function startRingbackTone() {
  // Gentle ringback beep for the caller while waiting for the callee to pick up.
  // Synthesised with the Web Audio API (no external file), so it never feeds back into the mic.
  stopCallSounds();
  const ctx = _callAudioContext();
  const playBeep = () => {
    if (!_callAudioCtx || _callAudioCtx.state === 'closed') return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 440;
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + 0.25);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.25);
    _callToneTimer = setTimeout(playBeep, 3000);
  };
  playBeep();
}

function startIncomingRingtone() {
  // Vibrate + ringtone for the person receiving the call while the answer prompt is visible.
  try { navigator.vibrate?.([600, 200, 600, 200, 600, 200, 600, 200, 600]); } catch {}
  stopCallSounds();
  const ctx = _callAudioContext();
  const playRing = () => {
    if (!_callAudioCtx || _callAudioCtx.state === 'closed') return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    // Two-tone phone-like ring
    o.frequency.setValueAtTime(700, ctx.currentTime);
    o.frequency.linearRampToValueAtTime(950, ctx.currentTime + 0.18);
    g.gain.setValueAtTime(0.12, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.0005, ctx.currentTime + 0.4);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.4);
    _callToneTimer = setTimeout(playRing, 1500);
  };
  playRing();
}`;

if (content.includes(old)) {
  content = content.replace(old, newText);
  fs.writeFileSync(path, content, 'utf-8');
  console.log('SUCCESS: Audio functions block replaced.');
} else {
  console.log('FAILED: Old text block not found.');
}
