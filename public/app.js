(() => {
'use strict';

const root = document.getElementById('app');
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}
const svg = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); return s; };
const ICON = {
  send: 'M2 21l21-9L2 3v7l15 2-15 2z',
  clip: 'M16.5 6v11.5a4 4 0 0 1-8 0V5a2.5 2.5 0 0 1 5 0v10.5a1 1 0 0 1-2 0V6H10v9.5a2.5 2.5 0 0 0 5 0V5a4 4 0 0 0-8 0v12.5a5.5 5.5 0 0 0 11 0V6z',
  more: 'M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  chat: 'M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM6 9h12v2H6zm8 5H6v-2h8zm4-6H6V6h12z',
  back: 'M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z',
  group: 'M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1 1.2.8 2 2 2 3.4V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z',
  updates: 'M12 2a10 10 0 1 0 10 10A10.01 10.01 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8.01 8.01 0 0 1-8 8zm0-13a5 5 0 1 0 5 5 5.01 5.01 0 0 0-5-5z',
  calls: 'M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24 11.36 11.36 0 0 0 3.57.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.36 11.36 0 0 0 .57 3.57 1 1 0 0 1-.25 1.02z',
  voiceCall: 'M12 14a4 4 0 0 0 4-4V5a4 4 0 1 0-8 0v5a4 4 0 0 0 4 4zm-7-4h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.92V20h3v2H8v-2h3v-3.08A7 7 0 0 1 5 10z',
  videoCall: 'M3 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zm16 5 3-2v6l-3-2z',
  settings: 'M19.4 13a7.8 7.8 0 0 0 0-2l2-1.5-2-3.5-2.4 1a7.2 7.2 0 0 0-1.7-1L15 3h-4l-.4 3a7.2 7.2 0 0 0-1.7 1l-2.4-1-2 3.5 2 1.5a7.8 7.8 0 0 0 0 2l-2 1.5 2 3.5 2.4-1a7.2 7.2 0 0 0 1.7 1L11 21h4l.4-3a7.2 7.2 0 0 0 1.7-1l2.4 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
  palette: 'M12 3a9 9 0 1 0 9 9c0-1.1-.9-2-2-2h-1.3a1.7 1.7 0 0 1-1.3-2.8c.3-.4.5-.9.5-1.4A2.8 2.8 0 0 0 14.1 3H12zM7.5 12a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm4 1a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm-4 8a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z',
};
const iconBtn = (d, title, onclick) => h('button', { class: 'icon-btn', title, 'aria-label': title, onclick }, svg(ICON[d]));

function toast(msg) {
  const t = h('div', { class: 'toast' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 3200);
}
async function api(path, opts = {}) {
  const o = { credentials: 'same-origin', ...opts };
  if (o.json !== undefined) { o.method = o.method || 'POST'; o.headers = { 'Content-Type': 'application/json' }; o.body = JSON.stringify(o.json); delete o.json; }
  let r;
  try { r = await fetch('/api' + path, o); } catch { throw new Error('No connection to Komal server'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || 'Something went wrong'); e.status = r.status; throw e; }
  return d;
}
const hue = (id) => (id * 67) % 360;
const MAX_VIDEO_SECONDS = 30;
const MAX_STATUS_VIDEO_SECONDS = 45;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_CUSTOM_WALLPAPER_BYTES = 2 * 1024 * 1024;
const CUSTOM_WALLPAPER_KEY = 'komal-custom-chat-wallpaper';
const CHAT_THEMES = [
  { id: 'default', label: 'Classic', image: '' },
  { id: 'sunset', label: 'Sunset', image: '/themes/hiking/sunset.jpg' },
  { id: 'open-sky', label: 'Open sky', image: '/themes/hiking/sky.jpg' },
  { id: 'safari', label: 'Safari', image: '/themes/hiking/safari.jpg' },
  { id: 'safari-park', label: 'Safari park', image: '/themes/hiking/safari-park.jpg' },
  { id: 'mount-kenya', label: 'Mount Kenya', image: '/themes/hiking/mount-kenya.jpg' },
  { id: 'mountain-view', label: 'Mountain view', image: '/themes/hiking/mountain-view.jpg' },
  { id: 'dry-sky', label: 'Dry sky', image: '/themes/hiking/dry-sky.jpg' },
  { id: 'dry-mountain', label: 'Dry mountain', image: '/themes/hiking/dry-mountain.jpg' },
];
const initials = (n) => (String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => [...w][0] || '').join('') || '?').toUpperCase();
const firstName = (user) => String(user?.name || '').trim().split(/\s+/)[0] || 'Komal';
function avatar(user, cls = '') {
  const a = h('div', { class: 'av ' + cls });
  if (user && user.photo) a.append(h('img', { src: '/avatar/' + user.photo, alt: '', loading: 'lazy' }));
  else { a.style.background = `hsl(${hue(user?.id || 0)} 45% 48%)`; a.textContent = initials(user?.name); }
  return a;
}
function verifiedBadge(user) {
  if (!user?.verified) return null;
  const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  mark.setAttribute('viewBox', '0 0 24 24');
  mark.setAttribute('aria-hidden', 'true');
  const seal = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  seal.setAttribute('d', 'M12 1.2 14.3 3l2.9-.2 1.2 2.6 2.6 1.2-.2 2.9 1.8 2.3-1.8 2.3.2 2.9-2.6 1.2-1.2 2.6-2.9-.2L12 22.4l-2.3-1.8-2.9.2-1.2-2.6L3 17l.2-2.9L1.4 12l1.8-2.3L3 6.8l2.6-1.2 1.2-2.6 2.9.2z');
  seal.setAttribute('fill', '#1d9bf0');
  const check = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  check.setAttribute('d', 'm9.7 16.4-4-4 1.5-1.5 2.5 2.5 7-7 1.5 1.5z');
  check.setAttribute('fill', '#fff');
  mark.append(seal, check);
  return h('span', { class: 'verified-badge', title: 'Verified owner', 'aria-label': 'Verified owner' }, mark);
}
function groupAvatar(cls = '') { const a = h('div', { class: 'av ' + cls }, svg(ICON.group)); a.style.background = '#6b7c85'; return a; }
const pad = (n) => String(n).padStart(2, '0');
const hm = (t) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
function dayLabel(t) {
  const d = new Date(t), n = new Date();
  if (sameDay(t, n)) return 'Today';
  if (sameDay(t, n.getTime() - 864e5)) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' });
}
function listTime(t) {
  const n = new Date();
  if (sameDay(t, n)) return hm(t);
  if (sameDay(t, n.getTime() - 864e5)) return 'Yesterday';
  const d = new Date(t);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}
function seenText(t) {
  if (!t) return '';
  const n = new Date();
  if (sameDay(t, n)) return 'last seen today at ' + hm(t);
  if (sameDay(t, n.getTime() - 864e5)) return 'last seen yesterday at ' + hm(t);
  const d = new Date(t);
  return `last seen ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}
function linkify(text) {
  return text.split(/(https?:\/\/[^\s<>"']+)/g).map((p, i) =>
    i % 2 ? h('a', { href: p, target: '_blank', rel: 'noopener noreferrer nofollow' }, p) : p);
}

async function decodeImage(file) {
  try {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.decoding = 'async';
    image.src = url;
    try {
      await image.decode();
      if (!image.naturalWidth || !image.naturalHeight) throw new Error('Invalid image dimensions');
      return {
        source: image, width: image.naturalWidth, height: image.naturalHeight,
        close: () => URL.revokeObjectURL(url),
      };
    } catch {
      URL.revokeObjectURL(url);
      throw new Error('This image format could not be decoded. Export it as JPG or PNG and try again.');
    }
  }
}

/* image → small JPEG (fast uploads, less data) */
async function shrink(file, max, quality, square) {
  const image = await decodeImage(file);
  try {
    let sx = 0, sy = 0, sw = image.width, sh = image.height;
    if (square) { const s = Math.min(sw, sh); sx = (sw - s) / 2; sy = (sh - s) / 2; sw = sh = s; }
    const k = Math.min(1, max / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * k)), hh = Math.max(1, Math.round(sh * k));
    const c = document.createElement('canvas'); c.width = w; c.height = hh;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, hh);
    ctx.drawImage(image.source, sx, sy, sw, sh, 0, 0, w, hh);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', quality));
    if (!blob) throw new Error('Could not read that image');
    return { blob, w, h: hh };
  } finally { image.close(); }
}

const S = {
  me: null, convs: new Map(), msgs: new Map(), more: new Map(),
  active: null, typing: new Map(), wsOk: false,
  pushOn: false, installEvt: null, outbox: [], seq: 0,
  call: null, activeCallPrompt: null, callPromptOverlay: null, callPromptTimer: null, liveLocation: null, liveLocations: new Map(),
  view: 'chats', statuses: [], statusUnread: 0, statusesCheckedAt: 0,
  theme: localStorage.getItem('komal-theme') || 'default',
  chatTheme: localStorage.getItem('komal-chat-theme') || 'default',
  e2ee: null, e2eePubCache: new Map(), decryptedMsgs: new Map(), decryptedMedia: new Map(),
};
let els = {};
let swRegistrationPromise;
const isTouch = matchMedia('(pointer:coarse)').matches;
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

function installInstructions() {
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(navigator.userAgent);
  const steps = ios
    ? ['Open this page in Safari.', 'Tap Share, then Add to Home Screen.', 'Open Komal using the new Home Screen icon.']
    : android
      ? ['Open this page in Chrome (not an in-app browser or Incognito tab).', 'Tap Chrome’s ⋮ menu, then Install app or Add to Home screen.', 'Confirm Install.']
      : ['Use Chrome or Edge.', 'Select the install icon in the address bar, or open the browser menu and choose Install Komal.'];
  modal(h('div', {}, h('h3', {}, 'Install Komal'),
    h('p', {}, 'Add Komal to your device so it opens in its own app window.'),
    h('ol', {}, steps.map((step) => h('li', {}, step))),
    android && h('p', {}, 'If Chrome does not show Install app, reload this page and try again.')));
}
async function installApp() {
  if (isInstalled()) return toast('Komal is already installed on this device.');
  if (!S.installEvt) return installInstructions();
  const prompt = S.installEvt;
  S.installEvt = null;
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') toast('Komal is installing.');
    else installInstructions();
  } catch {
    installInstructions();
  }
}

function passwordField(props) {
  const input = h('input', { ...props, type: 'password' });
  const toggle = h('button', {
    class: 'pass-toggle',
    type: 'button',
    'aria-label': 'Show password',
    onclick: () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle.textContent = show ? 'Hide' : 'Show';
      toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    },
  }, 'Show');
  const wrap = h('div', { class: 'pass-wrap' }, input, toggle);
  return { input, wrap };
}

function showForgotPassword(initialEmail = '') {
  root.replaceChildren();
  const err = h('div', { class: 'err' });
  const emailInput = h('input', { type: 'email', placeholder: 'you@example.com', value: initialEmail, autocomplete: 'email', required: true });
  const otpInput = h('input', { type: 'text', inputmode: 'numeric', maxlength: 4, pattern: '\\d{4}', placeholder: '4-digit OTP', autocomplete: 'one-time-code', required: true });
  const { input: newPass, wrap: newPassWrap } = passwordField({ placeholder: 'At least 8 characters', autocomplete: 'new-password', required: true });
  const { input: confirmPass, wrap: confirmPassWrap } = passwordField({ placeholder: 'Confirm new password', autocomplete: 'new-password', required: true });

  const container = h('div', { class: 'card' });
  let verifiedToken = null;
  let verifiedName = '';

  const renderEmailStep = () => {
    err.textContent = '';
    const sendBtn = h('button', { class: 'btn', type: 'submit' }, 'Send 4-digit OTP');
    const form = h('form', {
      onsubmit: async (e) => {
        e.preventDefault(); err.textContent = ''; sendBtn.disabled = true;
        try {
          await api('/auth/forgot-password', { json: { email: emailInput.value.trim() } });
          toast('4-digit OTP sent to your email.');
          renderOtpStep();
        } catch (x) { err.textContent = x.message; sendBtn.disabled = false; }
      },
    },
      h('label', { class: 'field' }, h('span', {}, 'Email address'), emailInput),
      err, sendBtn,
      h('button', { class: 'btn ghost', type: 'button', onclick: () => showAuth('login') }, 'Back to login'));
    container.replaceChildren(
      h('h1', {}, 'Forgot password'),
      h('p', { class: 'sub' }, 'Enter the email address linked to your Komal account to receive a 4-digit OTP.'),
      form);
    emailInput.focus();
  };

  const renderOtpStep = () => {
    err.textContent = '';
    otpInput.value = '';
    const verifyBtn = h('button', { class: 'btn', type: 'submit' }, 'Verify 4-digit OTP');
    const resendBtn = h('button', {
      class: 'btn ghost', type: 'button',
      onclick: async () => {
        err.textContent = ''; resendBtn.disabled = true;
        try {
          await api('/auth/forgot-password', { json: { email: emailInput.value.trim() } });
          toast('A new 4-digit OTP has been sent to your email.');
        } catch (x) { err.textContent = x.message; }
        resendBtn.disabled = false;
      },
    }, 'Resend OTP');
    const form = h('form', {
      onsubmit: async (e) => {
        e.preventDefault(); err.textContent = ''; verifyBtn.disabled = true;
        try {
          const res = await api('/auth/verify-otp', { json: { email: emailInput.value.trim(), otp: otpInput.value.trim() } });
          verifiedToken = res.otpToken;
          verifiedName = res.name || 'Komal user';
          renderChoiceStep();
        } catch (x) { err.textContent = x.message; verifyBtn.disabled = false; }
      },
    },
      h('label', { class: 'field' }, h('span', {}, `4-digit OTP sent to ${emailInput.value.trim()}`), otpInput),
      err, verifyBtn, resendBtn,
      h('button', { class: 'btn ghost', type: 'button', onclick: renderEmailStep }, 'Change email'));
    container.replaceChildren(
      h('h1', {}, 'Enter 4-digit OTP'),
      h('p', { class: 'sub' }, 'Check your email inbox for your 4-digit code.'),
      form);
    otpInput.focus();
  };

  const renderChoiceStep = () => {
    err.textContent = '';
    const loginNoResetBtn = h('button', {
      class: 'btn ghost otp-direct-btn', type: 'button',
      onclick: async () => {
        err.textContent = ''; loginNoResetBtn.disabled = true;
        try {
          await api('/auth/otp-login', { json: { otpToken: verifiedToken } });
          boot();
        } catch (x) { err.textContent = x.message; loginNoResetBtn.disabled = false; }
      },
    }, 'Log in without resetting password');

    const resetBtn = h('button', { class: 'btn', type: 'submit' }, 'Reset password & log in');
    const resetForm = h('form', {
      onsubmit: async (e) => {
        e.preventDefault(); err.textContent = '';
        if (newPass.value.length < 8) { err.textContent = 'Password must be at least 8 characters.'; return; }
        if (newPass.value !== confirmPass.value) { err.textContent = 'Passwords do not match. Please confirm your new password.'; return; }
        resetBtn.disabled = true;
        try {
          await api('/auth/reset-password', { json: { otpToken: verifiedToken, password: newPass.value, confirmPassword: confirmPass.value } });
          boot(newPass.value);
        } catch (x) { err.textContent = x.message; resetBtn.disabled = false; }
      },
    },
      h('label', { class: 'field' }, h('span', {}, 'New password'), newPassWrap),
      h('label', { class: 'field' }, h('span', {}, 'Confirm new password'), confirmPassWrap),
      err, resetBtn);

    container.replaceChildren(
      h('h1', {}, `Welcome back, ${verifiedName}`),
      h('p', { class: 'sub' }, 'OTP verified! Choose to reset your password below, or log in right away without resetting.'),
      loginNoResetBtn,
      h('div', { class: 'auth-divider' }, 'OR RESET PASSWORD'),
      resetForm);
    newPass.focus();
  };

  renderEmailStep();
  root.append(h('div', { class: 'auth' },
    h('div', { class: 'brand' }, h('div', { class: 'logo' }, 'K'), 'Komal'),
    container));
}

function showAuth(mode = 'login') {
  root.replaceChildren();
  let photoBlob = null;
  const params = new URLSearchParams(location.search);
  const err = h('div', { class: 'err' });
  const phone = h('input', { type: 'tel', placeholder: '+254 712 345 678', autocomplete: 'tel', required: true });
  const email = h('input', { type: 'email', placeholder: 'you@example.com', autocomplete: 'email', required: mode === 'register' });
  const { input: pass, wrap: passWrap } = passwordField({
    placeholder: mode === 'login' ? 'Your password' : 'At least 8 characters',
    autocomplete: mode === 'login' ? 'current-password' : 'new-password',
    required: true,
  });
  const name = h('input', { type: 'text', placeholder: 'Your name', maxlength: 40, autocomplete: 'name' });
  const invite = h('input', { type: 'text', placeholder: 'Optional referral code', autocapitalize: 'off', autocomplete: 'off', value: params.get('invite') || '' });
  const circle = h('div', { class: 'circle' }, '📷');
  const pick = h('label', { class: 'photo-pick' }, circle, h('span', {}, 'Add your profile photo', h('br'), 'Use the same one as on WhatsApp'),
    h('input', {
      type: 'file', accept: 'image/*', onchange: async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try { const r = await shrink(f, 400, 0.85, true); photoBlob = r.blob; circle.replaceChildren(h('img', { src: URL.createObjectURL(r.blob), alt: '' })); }
        catch (x) { err.textContent = x.message; }
      },
    }));
  const btn = h('button', { class: 'btn', type: 'submit' }, mode === 'login' ? 'Log in' : 'Create my Komal account');
  const installBtn = !isInstalled() && h('button', {
    class: 'btn ghost', type: 'button', onclick: installApp,
  }, 'Install Komal app');
  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault(); err.textContent = ''; btn.disabled = true;
      try {
        if (mode === 'login') await api('/login', { json: { phone: phone.value, password: pass.value } });
        else {
          await api('/register', { json: { phone: phone.value, password: pass.value, name: name.value, email: email.value, invite: invite.value } });
          if (photoBlob) { const fd = new FormData(); fd.append('file', photoBlob, 'p.jpg'); await api('/me/photo', { method: 'POST', body: fd }).catch(() => {}); }
        }
        boot(pass.value);
      } catch (x) { err.textContent = x.message; btn.disabled = false; }
    },
  },
    mode === 'register' && pick,
    h('label', { class: 'field' }, h('span', {}, 'Phone number'), phone),
    mode === 'register' && h('label', { class: 'field' }, h('span', {}, 'Your name'), name),
    mode === 'register' && h('label', { class: 'field' }, h('span', {}, 'Email address (for account recovery)'), email),
    h('label', { class: 'field' }, h('span', {}, 'Password'), passWrap),
    mode === 'register' && h('label', { class: 'field' }, h('span', {}, 'Referral code (optional)'), invite),
    err, btn,
    mode === 'login' && h('button', { class: 'btn ghost', type: 'button', onclick: () => showForgotPassword() }, 'Forgot password? (Use Email OTP)'),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => showAuth(mode === 'login' ? 'register' : 'login') },
      mode === 'login' ? 'New here? Create an account' : 'I already have an account'));
  root.append(h('div', { class: 'auth' },
    h('div', { class: 'brand' }, h('div', { class: 'logo' }, 'K'), 'Komal'),
    h('div', { class: 'card' },
      h('h1', {}, mode === 'login' ? 'Welcome back' : 'Join Komal'),
      h('p', { class: 'sub' }, mode === 'login' ? 'Log in with your phone number.' : 'Your phone number is your Komal ID — friends find you with it.'),
      form, installBtn)));
  (mode === 'login' ? phone : name).focus();
}

async function boot(authPassword = null) {
  try {
    const { me } = await api('/me');
    S.me = me;
  } catch { return showAuth('login'); }
  await initE2EE(authPassword).catch((e) => {
    console.warn('E2EE init error:', e.message);
    toast('End-to-end encryption is not ready: ' + e.message);
  });
  const { convs } = await api('/convs');
  await Promise.all(convs.map(async (c) => {
    if (c.last) c.last = await e2eeDecryptMsg(c.last);
  }));
  S.convs = new Map(convs.map((c) => [c.id, c]));
  buildMain();
  renderList();
  loadStatuses(true);
  connect();
  setupPush();
  const params = new URLSearchParams(location.search);
  if (params.get('admin') === 'ads' && S.me.verified) openView('settings');
  else if (params.get('admin') === 'verification' && S.me.verified) openView('settings');
  else if (params.get('view') === 'calls') openView('calls');
  else if (params.get('view') === 'settings') openView('settings');
  else if (params.get('answer')) answerCallFromNotification(params.get('answer'));
  else if (params.get('incoming')) checkIncomingCall();
  else {
    const c = +params.get('c');
    if (c && S.convs.has(c)) openConv(c);
  }
}

function buildMain() {
  root.replaceChildren();
  document.documentElement.dataset.theme = S.theme;
  applyChatTheme();
  els.search = h('input', { type: 'search', placeholder: 'Search chats', oninput: renderList, 'aria-label': 'Search chats' });
  els.list = h('div', { class: 'list' });
  els.banner = h('div');
  els.conn = h('div', { class: 'banner hidden' }, 'Connecting…');
  const statusButton = h('button', { class: 'icon-btn status-top', title: 'Updates', 'aria-label': 'Updates', onclick: openStatuses },
    svg(ICON.updates), h('span', { class: 'status-count hidden' }));
  const side = h('aside', { class: 'side' },
    h('div', { class: 'side-head' },
      h('div', { onclick: openProfile, style: 'cursor:pointer' }, avatar(S.me, 'sm')),
      els.brandTitle = h('div', { class: 'title' }, firstName(S.me), verifiedBadge(S.me)),
      iconBtn('chat', 'New chat', openNewChat),
      statusButton,
      iconBtn('more', 'Menu', (e) => openMenu(e.currentTarget))),
    els.conn, els.banner,
    h('div', { class: 'searchbox' }, els.search),
    els.list);
  els.chat = h('main', { class: 'chat' });
  els.viewPanel = h('main', { class: 'view-panel hidden' });
  const navItems = [
    ['chats', 'Chats', ICON.chat], ['statuses', 'Updates', ICON.updates],
    ['calls', 'Calls', ICON.calls], ['settings', 'Settings', ICON.settings],
  ];
  els.navButtons = new Map();
  els.nav = h('nav', { class: 'bottom-nav', 'aria-label': 'Main navigation' }, navItems.map(([name, label, icon]) => {
    const count = name === 'statuses' ? h('span', { class: 'status-count hidden' }) : null;
    const button = h('button', { class: 'nav-button', 'data-view': name, onclick: () => openView(name) },
      svg(icon), h('span', {}, label), count);
    els.navButtons.set(name, button);
    return button;
  }));
  els.shell = h('div', { class: 'shell' }, side, els.chat, els.viewPanel, els.nav);
  root.append(els.shell);
  els.shell.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1 || event.target.closest('input,textarea,button,select,.overlay,.status-viewer,.status-editor')) return;
    els.swipeStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });
  els.shell.addEventListener('touchend', (event) => {
    if (!els.swipeStart || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - els.swipeStart.x;
    const dy = event.changedTouches[0].clientY - els.swipeStart.y;
    els.swipeStart = null;
    if (Math.abs(dx) < 80 || Math.abs(dy) > 70) return;
    if (S.view === 'chats' && S.active) {
      if (dx > 0) { showEmpty(); renderList(); }
      return;
    }
    const pages = ['chats', 'statuses', 'calls', 'settings'];
    const index = pages.indexOf(S.view);
    const next = pages[index + (dx > 0 ? 1 : -1)];
    if (next) openView(next);
  }, { passive: true });
  showEmpty();
  renderNav();
  updateBanner();
}
function showEmpty() {
  S.active = null;
  els.chat.replaceChildren(h('div', { class: 'chat-empty' }, h('div', { class: 'logo-big' }, 'K'),
    h('h2', {}, 'Komal for friends'), h('div', {}, 'Send photos and messages privately.', h('br'), 'Tap the chat icon and enter a friend’s number to begin.')));
  els.shell.classList.remove('chat-open');
}
function openView(name) {
  S.view = name;
  els.viewPanel.classList.toggle('hidden', name === 'chats');
  if (name === 'chats') {
    els.shell.classList.remove('view-open');
    showEmpty();
    renderList();
  } else {
    S.active = null;
    els.shell.classList.remove('chat-open');
    els.shell.classList.add('view-open');
    if (name === 'statuses') loadStatuses(true);
    else if (name === 'calls') renderCallsView();
    else if (name === 'settings') renderSettingsView();
  }
  renderNav();
}
function applyChatTheme() {
  const savedCustom = localStorage.getItem(CUSTOM_WALLPAPER_KEY) || '';
  const validCustom = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(savedCustom);
  const theme = CHAT_THEMES.find((item) => item.id === S.chatTheme) ||
    (S.chatTheme === 'custom' && validCustom ? { id: 'custom', label: 'My gallery photo', image: savedCustom } : CHAT_THEMES[0]);
  S.chatTheme = theme.id;
  document.documentElement.dataset.chatTheme = theme.id;
  const wallpaper = theme.image
    ? `linear-gradient(rgba(5, 14, 11, .26), rgba(5, 14, 11, .26)), url("${theme.image}")`
    : 'none';
  document.documentElement.style.setProperty('--chat-wallpaper', wallpaper);
}
function setChatTheme(id) {
  const theme = CHAT_THEMES.find((item) => item.id === id) ||
    (id === 'custom' && localStorage.getItem(CUSTOM_WALLPAPER_KEY) ? { id, label: 'My gallery photo' } : null);
  if (!theme) return;
  S.chatTheme = theme.id;
  localStorage.setItem('komal-chat-theme', theme.id);
  applyChatTheme();
  document.querySelectorAll('.chat-theme-option').forEach((button) => {
    const selected = button.dataset.chatThemeChoice === theme.id;
    button.setAttribute('aria-pressed', String(selected));
    button.classList.toggle('selected', selected);
  });
  toast(`${theme.label} wallpaper applied to all your chats.`);
}
function chatThemeLabel(id = S.chatTheme) {
  return CHAT_THEMES.find((item) => item.id === id)?.label || (id === 'custom' ? 'My gallery photo' : 'Classic');
}
function chatThemeChoiceNodes(selectedTheme, onSelect, customUrl) {
  const options = CHAT_THEMES.map((theme) => h('button', {
      class: 'chat-theme-option' + (selectedTheme === theme.id ? ' selected' : ''),
      type: 'button', 'data-chat-theme-choice': theme.id,
      'aria-label': `${theme.label} chat wallpaper`,
      'aria-pressed': String(selectedTheme === theme.id),
      onclick: () => onSelect(theme.id),
    },
    theme.image
      ? h('img', { class: 'chat-theme-thumb', src: theme.image, alt: '', loading: 'lazy' })
      : h('span', { class: 'chat-theme-thumb classic-theme-thumb', 'aria-hidden': 'true' }, 'Aa'),
    h('span', { class: 'chat-theme-label' }, theme.label)));
  if (customUrl) options.push(h('button', {
    class: 'chat-theme-option' + (selectedTheme === 'custom' ? ' selected' : ''),
    type: 'button', 'data-chat-theme-choice': 'custom',
    'aria-label': 'My gallery photo chat wallpaper',
    'aria-pressed': String(selectedTheme === 'custom'),
    onclick: () => onSelect('custom'),
  }, h('img', { class: 'chat-theme-thumb', src: customUrl, alt: '', loading: 'lazy' }),
  h('span', { class: 'chat-theme-label' }, 'My gallery photo')));
  return options;
}
function blobAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result || '')), { once: true });
    reader.addEventListener('error', () => reject(new Error('Could not read the selected photo')), { once: true });
    reader.readAsDataURL(blob);
  });
}
function openChatThemePicker(onApplied) {
  let pendingTheme = S.chatTheme;
  let pendingCustomUrl = localStorage.getItem(CUSTOM_WALLPAPER_KEY) || '';
  let newCustomUrl = '';
  const error = h('div', { class: 'err' });
  const gallery = h('input', { type: 'file', accept: 'image/*', class: 'hidden' });
  const grid = h('div', { class: 'chat-theme-grid', role: 'group', 'aria-label': 'Chat wallpapers' });
  const apply = h('button', { class: 'btn', type: 'button', disabled: true, onclick: () => {
    try {
      if (pendingTheme === 'custom') {
        const custom = newCustomUrl || pendingCustomUrl;
        if (!custom) throw new Error('Choose a photo from your gallery first');
        if (newCustomUrl) localStorage.setItem(CUSTOM_WALLPAPER_KEY, newCustomUrl);
      }
      setChatTheme(pendingTheme);
      ov.remove();
      if (onApplied) onApplied();
    } catch (e) { error.textContent = e.message || 'Could not save this wallpaper on your device'; }
  } }, 'Apply wallpaper');
  const renderChoices = () => {
    grid.replaceChildren(...chatThemeChoiceNodes(pendingTheme, (id) => {
      pendingTheme = id;
      renderChoices();
    }, pendingCustomUrl));
    apply.disabled = pendingTheme === S.chatTheme && !newCustomUrl;
    apply.textContent = apply.disabled ? 'Select a wallpaper to apply' : 'Apply wallpaper';
  };
  const chooseFromGallery = h('button', { class: 'btn ghost', type: 'button', onclick: () => gallery.click() }, 'Choose a photo from gallery');
  gallery.addEventListener('change', async () => {
    const file = gallery.files?.[0];
    gallery.value = '';
    error.textContent = '';
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      error.textContent = 'Choose a photo smaller than 25 MB.';
      return;
    }
    chooseFromGallery.disabled = true;
    chooseFromGallery.textContent = 'Preparing photo…';
    try {
      let optimized = await shrink(file, 1920, 0.86, false);
      if (optimized.blob.size > MAX_CUSTOM_WALLPAPER_BYTES) optimized = await shrink(file, 1600, 0.78, false);
      if (optimized.blob.size > MAX_CUSTOM_WALLPAPER_BYTES) throw new Error('Could not reduce that photo below 2 MB');
      pendingCustomUrl = await blobAsDataUrl(optimized.blob);
      newCustomUrl = pendingCustomUrl;
      pendingTheme = 'custom';
      renderChoices();
    } catch (e) {
      error.textContent = e.message || 'Could not prepare that photo';
    } finally {
      chooseFromGallery.disabled = false;
      chooseFromGallery.textContent = 'Choose a photo from gallery';
    }
  });
  let ov;
  ov = modal(h('div', {}, h('h3', {}, 'Chat wallpaper'),
    h('p', { class: 'form-note' }, 'Select a wallpaper, then confirm. It will be used in every chat on this device. Your gallery photo stays in this browser.'),
    grid, chooseFromGallery, error, apply,
    h('button', { class: 'btn ghost', type: 'button', onclick: () => ov.remove() }, 'Cancel')));
  ov.querySelector('.modal').append(gallery);
  renderChoices();
}
function renderNav() {
  if (!els.navButtons) return;
  for (const [name, button] of els.navButtons) button.classList.toggle('active', name === S.view);
  document.querySelectorAll('.status-count').forEach((badge) => {
    badge.textContent = S.statusUnread > 99 ? '99+' : String(S.statusUnread);
    badge.classList.toggle('hidden', !S.statusUnread);
    badge.setAttribute('aria-label', `${S.statusUnread} unwatched status updates`);
  });
  updateAppBadge();
}
function updateAppBadge() {
  const total = [...S.convs.values()].reduce((count, conv) => count + conv.unread, 0) + S.statusUnread;
  document.title = (total ? `(${total}) ` : '') + firstName(S.me);
  if (total && navigator.setAppBadge) navigator.setAppBadge(total).catch(() => {});
  else if (!total && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
}
function updateBanner() {
  els.banner.replaceChildren();
  if (!window.isSecureContext) {
    els.banner.append(h('div', { class: 'banner' }, 'Open Komal through the secure https link to get notifications and install the app.'));
  } else if ('Notification' in window && Notification.permission === 'default') {
    els.banner.append(h('div', { class: 'banner' }, h('span', { style: 'flex:1' }, 'Get notified when friends message you.'),
      h('button', { onclick: askNotifications }, 'Turn on')));
  }
}
async function askNotifications() {
  try {
    const p = await Notification.requestPermission();
    if (p === 'granted') await setupPush();
    else toast('Notifications are off. You can turn them on in your browser settings.');
  } catch {}
  updateBanner();
  if (S.view === 'calls') renderCallsView();
}
function closeMenus() { document.querySelectorAll('.menu').forEach((m) => m.remove()); }
document.addEventListener('click', (e) => { if (!e.target.closest('.menu') && !e.target.closest('[data-menu]')) closeMenus(); });
function popMenu(anchor, items, up) {
  closeMenus();
  const r = anchor.getBoundingClientRect();
  const m = h('div', { class: 'menu' }, items.filter(Boolean).map(([label, fn]) => h('button', { onclick: () => { closeMenus(); fn(); } }, label)));
  anchor.setAttribute('data-menu', '');
  document.body.append(m);
  const mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.left)) + 'px';
  m.style.top = (up ? Math.max(8, r.top - mh - 8) : Math.min(innerHeight - mh - 8, r.bottom + 4)) + 'px';
}
function openMenu(anchor) {
  popMenu(anchor, [
    ['Statuses', openStatuses], ['Calls', () => openView('calls')], ['Settings', () => openView('settings')],
    ['New chat', openNewChat], ['New group', openNewGroup], ['Profile', openProfile],
    S.liveLocation && ['Stop live location sharing', stopLiveLocation],
    !isInstalled() && ['Install Komal app', installApp],
    ['Log out', logout],
  ]);
}
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installEvt = e; });
window.addEventListener('appinstalled', () => { S.installEvt = null; toast('Komal was installed successfully.'); });

async function logout() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) { await api('/push/unsubscribe', { json: { endpoint: sub.endpoint } }).catch(() => {}); await sub.unsubscribe(); }
  } catch {}
  await api('/logout', { method: 'POST', json: {} }).catch(() => {});
  location.href = '/';
}

function u8ToB64(u8) {
  const bytes = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}
function b64ToU8Arr(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function concatU8(a, b) {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0); out.set(b, a.length);
  return out;
}

async function deriveBackupAesKey(password, saltU8) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltU8, iterations: 100000, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
async function wrapPrivateJwk(privJwk, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aes = await deriveBackupAesKey(password, salt);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(JSON.stringify(privJwk)));
  return { salt: u8ToB64(salt), iv: u8ToB64(iv), ct: u8ToB64(ct) };
}
async function unwrapPrivateJwk(backup, password) {
  const aes = await deriveBackupAesKey(password, b64ToU8Arr(backup.salt));
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToU8Arr(backup.iv) }, aes, b64ToU8Arr(backup.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

async function initE2EE(passwordOptional = null) {
  if (!window.crypto?.subtle || !S.me?.id) return;
  const storageKey = `komal-e2ee-v1:${S.me.id}`;
  let local = null;
  try { local = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch {}
  const { key: serverKey } = await api('/e2ee/me');

  if (!local?.privJwk && serverKey?.backup && passwordOptional) {
    try {
      const privJwk = await unwrapPrivateJwk(serverKey.backup, passwordOptional);
      const pubJwk = serverKey.pubJwk;
      local = { pubJwk, privJwk };
      localStorage.setItem(storageKey, JSON.stringify(local));
    } catch {
      throw new Error('Could not restore this account’s encryption key. Your messages remain safe; try signing in again with your current password.');
    }
  }

  if (local?.privJwk && serverKey?.pubJwk &&
      (serverKey.pubJwk.x !== local.pubJwk?.x || serverKey.pubJwk.y !== local.pubJwk?.y) &&
      serverKey.backup && passwordOptional) {
    try {
      const privJwk = await unwrapPrivateJwk(serverKey.backup, passwordOptional);
      if (privJwk.x !== serverKey.pubJwk.x || privJwk.y !== serverKey.pubJwk.y) throw new Error('Key mismatch');
      local = { pubJwk: serverKey.pubJwk, privJwk };
      localStorage.setItem(storageKey, JSON.stringify(local));
    } catch {
      throw new Error('Could not restore this account’s current encryption key. Your messages remain safe; check your password and try again.');
    }
  }

  if (!local?.privJwk && serverKey?.pubJwk) {
    throw new Error('This account already has an encryption key on another device. Sign in with your password on that device to restore the key before sending messages here.');
  }

  if (!local?.privJwk || !local?.pubJwk) {
    const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const pubJwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
    const privJwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
    local = {
      pubJwk: { kty: 'EC', crv: 'P-256', x: pubJwk.x, y: pubJwk.y, ext: true },
      privJwk,
    };
    localStorage.setItem(storageKey, JSON.stringify(local));
  }

  if (serverKey?.pubJwk && (serverKey.pubJwk.x !== local.pubJwk.x || serverKey.pubJwk.y !== local.pubJwk.y)) {
    throw new Error('The encryption key on this device does not match your account key. Messages are locked to protect your conversations.');
  }

  const privKey = await crypto.subtle.importKey('jwk', local.privJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
  S.e2ee = { pubJwk: local.pubJwk, privJwk: local.privJwk, privKey };
  S.e2eePubCache.set(S.me.id, local.pubJwk);

  const needsUpload = !serverKey?.pubJwk || !!passwordOptional;
  if (needsUpload) {
    const backup = passwordOptional ? await wrapPrivateJwk(local.privJwk, passwordOptional) : null;
    await api('/e2ee/key', { json: { pubJwk: local.pubJwk, backup } });
  }
}

async function deriveConvWrapKey(myPrivKey, otherPubJwk, convId) {
  const pubKey = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x: otherPubJwk.x, y: otherPubJwk.y, ext: true },
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  );
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: pubKey }, myPrivKey, 256));
  const ctx = new TextEncoder().encode(`komal-e2ee-v1:${convId}`);
  const digest = await crypto.subtle.digest('SHA-256', concatU8(bits, ctx));
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function e2eeEncryptForConv(convId, plainObj) {
  if (!S.e2ee) await initE2EE();
  if (!S.e2ee) throw new Error('End-to-end encryption requires HTTPS or localhost.');
  const { keys, memberIds } = await api(`/e2ee/keys/${convId}`);
  const conv = S.convs.get(convId);
  const missing = memberIds.filter((uid) => uid !== S.me.id && !keys[uid]);
  if (missing.length) {
    const names = missing.map((uid) => userIn(conv, uid).name).join(', ');
    throw new Error(`Waiting for ${names} to open Komal once to activate end-to-end encryption.`);
  }
  keys[S.me.id] = keys[S.me.id] || S.e2ee.pubJwk;

  const msgKeyBytes = crypto.getRandomValues(new Uint8Array(32));
  const msgAesKey = await crypto.subtle.importKey('raw', msgKeyBytes, { name: 'AES-GCM' }, false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    msgAesKey,
    new TextEncoder().encode(JSON.stringify(plainObj)),
  );

  const wrappedKeys = {};
  for (const uid of memberIds) {
    const pub = keys[uid];
    if (!pub) continue;
    const wrapAes = await deriveConvWrapKey(S.e2ee.privKey, pub, convId);
    const wiv = crypto.getRandomValues(new Uint8Array(12));
    const wct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: wiv }, wrapAes, msgKeyBytes);
    wrappedKeys[String(uid)] = `${u8ToB64(wiv)}.${u8ToB64(wct)}`;
  }
  return 'E2EE1:' + JSON.stringify({
    v: 1,
    sp: { x: S.e2ee.pubJwk.x, y: S.e2ee.pubJwk.y },
    iv: u8ToB64(iv),
    ct: u8ToB64(ct),
    keys: wrappedKeys,
  });
}

async function e2eeEncryptMediaForConv(convId, file, metadata) {
  if (file.size + 16 > MAX_UPLOAD_BYTES) {
    throw new Error('This file is too large to encrypt within the 10 MB upload limit.');
  }
  const keyBytes = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, ['encrypt']);
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await file.arrayBuffer());
  const encryptedFile = new File([ciphertext], 'encrypted.bin', { type: 'application/octet-stream' });
  const body = await e2eeEncryptForConv(convId, {
    _type: 'media',
    key: u8ToB64(keyBytes),
    iv: u8ToB64(iv),
    type: file.type || 'application/octet-stream',
    name: file.name || 'File',
    ...metadata,
  });
  return { encryptedFile, body };
}

async function e2eeDecryptMsg(m) {
  if (!m || m.deleted || typeof m.body !== 'string' || !m.body.startsWith('E2EE1:')) return m;
  const cacheKey = `${m.id}:${m.edited ? 1 : 0}:${m.body.slice(0, 48)}`;
  if (S.decryptedMsgs.has(cacheKey)) return S.decryptedMsgs.get(cacheKey);
  try {
    if (!S.e2ee?.privKey) throw new Error('Key not ready');
    const env = JSON.parse(m.body.slice(6));
    const wrapped = env.keys?.[String(S.me.id)];
    if (!wrapped || !env.sp?.x || !env.sp?.y) throw new Error('No key slot');
    const [wivB64, wctB64] = wrapped.split('.');
    const wrapAes = await deriveConvWrapKey(S.e2ee.privKey, env.sp, m.conv);
    const msgKeyBytes = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToU8Arr(wivB64) },
      wrapAes,
      b64ToU8Arr(wctB64),
    );
    const msgAesKey = await crypto.subtle.importKey('raw', msgKeyBytes, { name: 'AES-GCM' }, false, ['decrypt']);
    const ptBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToU8Arr(env.iv) },
      msgAesKey,
      b64ToU8Arr(env.ct),
    );
    const plain = JSON.parse(new TextDecoder().decode(ptBuf));
    let out;
    if (plain._type === 'location') {
      out = { ...m, kind: 'location', body: JSON.stringify({ lat: plain.lat, lon: plain.lon }), _e2ee: true };
    } else if (plain._type === 'contact') {
      out = { ...m, kind: 'contact', body: JSON.stringify({ name: plain.name, phone: plain.phone }), _e2ee: true };
    } else if (plain._type === 'media') {
      const isImg = String(plain.type || '').startsWith('image/');
      out = {
        ...m,
        kind: isImg ? 'image' : 'file',
        body: plain.caption || (isImg ? '' : plain.name || 'File'),
        w: plain.w || m.w,
        h: plain.h || m.h,
        _e2ee: true,
        _e2eeMedia: plain,
      };
    } else {
      out = { ...m, body: String(plain.text ?? ''), _e2ee: true };
    }
    S.decryptedMsgs.set(cacheKey, out);
    return out;
  } catch {
    return { ...m, kind: 'text', body: '🔒 Encrypted message (cannot be decrypted with current key)', _e2eeLocked: true };
  }
}

async function decryptMsgList(messages) {
  return Promise.all((messages || []).map(e2eeDecryptMsg));
}

function loadDecryptedMediaUrl(m) {
  if (!m?._e2eeMedia?.key || !m.media) return Promise.resolve(m.local || '/media/' + encodeURIComponent(m.media || ''));
  const cacheKey = m.media;
  if (S.decryptedMedia.has(cacheKey)) return S.decryptedMedia.get(cacheKey);
  const promise = (async () => {
    const resp = await fetch('/media/' + encodeURIComponent(m.media), { credentials: 'same-origin' });
    if (!resp.ok) throw new Error('Could not download encrypted media');
    const encBuf = await resp.arrayBuffer();
    const aes = await crypto.subtle.importKey('raw', b64ToU8Arr(m._e2eeMedia.key), { name: 'AES-GCM' }, false, ['decrypt']);
    const ptBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToU8Arr(m._e2eeMedia.iv) }, aes, encBuf);
    const blob = new Blob([ptBuf], { type: m._e2eeMedia.type || 'application/octet-stream' });
    return URL.createObjectURL(blob);
  })().catch((error) => {
    S.decryptedMedia.delete(cacheKey);
    throw error;
  });
  S.decryptedMedia.set(cacheKey, promise);
  return promise;
}

function showE2EEInfo(c) {
  const fingerprints = h('div', { class: 'e2ee-fingerprints' }, h('p', { class: 'empty-list' }, 'Loading conversation key fingerprints…'));
  modal(h('div', {},
    h('h3', {}, '🔒 End-to-End Encryption'),
    h('p', {}, `New messages and attachments in ${convTitle(c)} are encrypted on your device with ECDH P-256 and AES-256-GCM before they are sent.`),
    h('p', {}, 'Komal stores encrypted message text and encrypted attachment bytes. Conversation membership, sender, and message timing remain visible to the service. Messages sent before encryption was enabled may still be stored as plain text.'),
    h('p', {}, 'Encryption keys are kept on your device. Sign in with your password on a new device to restore the encrypted key backup. If that key cannot be restored, older encrypted messages cannot be read from that device.'),
    h('p', {}, 'Compare these fingerprints with each person using a separate trusted channel. The server distributes public keys, so a key mismatch should be treated as a security warning.'),
    fingerprints,
    h('p', { class: 'form-note' }, 'Calls use WebRTC DTLS-SRTP between participants. This does not encrypt profile data, status updates, or live-location records end-to-end.')));
  const fingerprint = async (jwk) => {
    const raw = new TextEncoder().encode(`P-256:${jwk.x}:${jwk.y}`);
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', raw));
    return [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('').match(/.{1,4}/g).join(' ');
  };
  api(`/e2ee/keys/${c.id}`).then(async ({ keys }) => {
    const rows = await Promise.all(c.members.map(async (user) => {
      const key = user.id === S.me.id ? S.e2ee?.pubJwk : keys[user.id];
      return h('div', { class: 'e2ee-fingerprint' },
        h('b', {}, user.id === S.me.id ? `${user.name} (you)` : user.name),
        h('code', {}, key ? await fingerprint(key) : 'Encryption key not registered yet'));
    }));
    fingerprints.replaceChildren(...rows);
  }).catch((error) => {
    fingerprints.replaceChildren(h('p', { class: 'err' }, 'Could not load key fingerprints: ' + error.message));
  });
}

const peer = (c) => c?.members?.find((m) => m.id !== S.me?.id) || S.me || { id: 0, name: 'Komal user' };
const convTitle = (c) => (c?.type === 'group' ? c.name : (peer(c)?.name || 'Chat'));
const convTime = (c) => (c?.last ? c.last.created : (c?.created || 0));
const userIn = (c, id) => c?.members?.find((m) => m.id === id) || { id, name: 'Someone' };
function preview(c) {
  const l = c.last; if (!l) return '';
  const who = l.sender === S.me.id ? 'You: ' : c.type === 'group' ? userIn(c, l.sender).name.split(' ')[0] + ': ' : '';
  const text = l.body && typeof l.body === 'string' && l.body.startsWith('E2EE1:') ? '🔒 Encrypted message' :
    l.kind === 'image' ? '📷 ' + (l.body || 'Photo') :
      l.kind === 'file' ? '📎 ' + (l.body || 'File') :
        l.kind === 'location' ? 'Location' :
          l.kind === 'payment' ? 'PesaPal payment' :
            l.kind === 'contact' ? 'Contact card' : l.body;
  return who + text;
}
function renderList() {
  const qy = els.search.value.trim().toLowerCase();
  const arr = [...S.convs.values()].filter((c) => !qy || convTitle(c).toLowerCase().includes(qy)).sort((a, b) => convTime(b) - convTime(a));
  els.list.replaceChildren(...arr.map((c) => {
    const typing = isTyping(c);
    return h('div', { class: 'item' + (S.active === c.id ? ' active' : ''), onclick: () => openConv(c.id) },
      c.type === 'group' ? groupAvatar() : avatar(peer(c)),
      h('div', { class: 'mid' },
        h('div', { class: 'row1' }, h('div', { class: 'nm' }, convTitle(c), verifiedBadge(c.type === 'direct' ? peer(c) : null)), h('div', { class: 'tm' + (c.unread ? ' unread' : '') }, c.last ? listTime(c.last.created) : '')),
        h('div', { class: 'row2' },
          h('div', { class: 'pv' }, typing ? h('span', { style: 'color:var(--green)' }, 'typing…') : h('span', { class: 't' }, preview(c))),
          c.unread ? h('div', { class: 'badge' }, c.unread > 99 ? '99+' : c.unread) : null)));
  }));
  if (!arr.length) els.list.append(h('div', { class: 'empty-list' }, qy ? 'No chats found.' : 'No chats yet. Tap the chat icon at the top to message a friend by their phone number.'));
  updateAppBadge();
}
function draftKey(convId) { return `komal-draft:${S.me.id}:${convId}`; }
function isTyping(c) {
  for (const u of c.members) if (u.id !== S.me.id && S.typing.has(c.id + ':' + u.id)) return u;
  return null;
}

async function openConv(id) {
  const c = S.convs.get(id); if (!c) return;
  closeMenus();
  const wasActive = S.active === id;
  S.view = 'chats';
  els.shell.classList.remove('view-open');
  S.active = id;
  els.shell.classList.add('chat-open');
  renderNav();
  if (!wasActive && matchMedia('(max-width:760px)').matches) history.pushState({ chat: id }, '');
  buildChat(c);
  renderList();
  if (!S.msgs.has(id)) {
    try {
      const { messages, more } = await api(`/convs/${id}/messages`);
      S.msgs.set(id, await decryptMsgList(messages)); S.more.set(id, more);
    } catch (e) { toast(e.message); return; }
  }
  if (S.active === id) { renderMessages(true); markRead(id); }
}
window.addEventListener('popstate', () => {
  if (S.active && els.shell) { S.view = 'chats'; els.shell.classList.remove('view-open'); showEmpty(); renderList(); renderNav(); }
});

function convStatus(c) {
  const t = isTyping(c);
  if (t) return [c.type === 'group' ? `${t.name.split(' ')[0]} is typing…` : 'typing…', true];
  if (c.type === 'group') return [c.members.map((m) => (m.id === S.me.id ? 'You' : m.name.split(' ')[0])).join(', '), false];
  const p = peer(c);
  if (p.id === S.me.id) return ['Message yourself', false];
  return p.online ? ['online', true] : [seenText(p.last_seen), false];
}
function buildChat(c) {
  const stat = h('div', { class: 'st' });
  const nm = h('div', { class: 'nm' }, convTitle(c), verifiedBadge(c.type === 'direct' ? peer(c) : null));
  els.status = stat;
  els.msgs = h('div', { class: 'msgs' });
  els.msgs.addEventListener('scroll', async () => {
    if (els.msgs.scrollTop < 60 && S.more.get(c.id) && !S.loadingMore) {
      S.loadingMore = true;
      const arr = S.msgs.get(c.id) || [];
      const first = arr.find((m) => typeof m.id === 'number');
      if (first) {
        try {
          const { messages, more } = await api(`/convs/${c.id}/messages?before=${first.id}`);
          S.more.set(c.id, more);
          const prevH = els.msgs.scrollHeight;
          S.msgs.set(c.id, [...await decryptMsgList(messages), ...arr]);
          renderMessages(false);
          els.msgs.scrollTop = els.msgs.scrollHeight - prevH;
        } catch {}
      }
      S.loadingMore = false;
    }
  });
  const ta = h('textarea', { rows: 1, placeholder: 'Type a message', maxlength: 4000, 'aria-label': 'Message' });
  els.input = ta;
  ta.value = localStorage.getItem(draftKey(c.id)) || '';
  ta.style.height = Math.min(140, ta.scrollHeight) + 'px';
  els.live = h('div', { class: 'live-locations hidden' });
  let lastTyping = 0;
  ta.addEventListener('input', () => {
    ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight) + 'px';
    if (ta.value) localStorage.setItem(draftKey(c.id), ta.value);
    else localStorage.removeItem(draftKey(c.id));
    const t = Date.now();
    if (t - lastTyping > 2500 && ta.value) { lastTyping = t; wsSend({ t: 'typing', conv: c.id, typing: true }); }
    else if (!ta.value) wsSend({ t: 'typing', conv: c.id, typing: false });
  });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !isTouch) { e.preventDefault(); sendText(); }
  });
  ta.addEventListener('focus', () => markRead(c.id));
  ta.addEventListener('blur', () => wsSend({ t: 'typing', conv: c.id, typing: false }));
  const gallery = h('input', { type: 'file', accept: 'image/*,video/mp4,video/webm,video/quicktime', multiple: true, class: 'hidden', onchange: (e) => { handleFiles(e.target.files); e.target.value = ''; } });
  const fileLib = h('input', { type: 'file', accept: 'image/*,video/mp4,video/webm,video/quicktime,audio/*,.pdf,.txt,.rtf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.7z', multiple: true, class: 'hidden', onchange: (e) => { handleFiles(e.target.files); e.target.value = ''; } });
  const fileCam = h('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'hidden', onchange: (e) => { handleFiles(e.target.files); e.target.value = ''; } });
  const clipBtn = h('button', { class: 'icon-btn', title: 'Attach', 'aria-label': 'Attach', onclick: (e) => popMenu(e.currentTarget, [
    ['Choose photo or video from gallery', () => gallery.click()], ['Take a photo', () => fileCam.click()],
    ['Choose a file (up to 10 MB)', () => fileLib.click()],
    ['Send money', () => openMpesaUssd(c.id)],
    ['Pay Komal with PesaPal', () => openPesaPalPayment(c.id)],
    ['Share location', () => shareOneTimeLocation(c.id)],
    ['Share live location (1 hour)', () => startLiveLocation(c.id)],
    ['Share a contact', () => shareContact(c.id)],
  ], true) }, svg(ICON.clip));
  const head = h('div', { class: 'chat-head', onclick: () => openInfo(c.id) },
    h('button', { class: 'icon-btn back', 'aria-label': 'Back', onclick: (e) => { e.stopPropagation(); history.state && history.state.chat ? history.back() : (showEmpty(), renderList()); } }, svg(ICON.back)),
    c.type === 'group' ? groupAvatar('sm') : avatar(peer(c), 'sm'),
    h('div', { class: 'who' }, nm, stat),
    iconBtn('palette', 'Chat wallpaper', (e) => { e.stopPropagation(); openChatThemePicker(); }),
    c.type === 'direct' && h('button', { class: 'icon-btn call-head-icon', title: 'Voice call', 'aria-label': 'Voice call', onclick: (e) => { e.stopPropagation(); startCall(c.id, false); } }, svg(ICON.voiceCall)),
    c.type === 'direct' && h('button', { class: 'icon-btn call-head-icon', title: 'Video call', 'aria-label': 'Video call', onclick: (e) => { e.stopPropagation(); startCall(c.id, true); } }, svg(ICON.videoCall)));
  const encryptionBanner = h('button', {
    class: 'e2ee-banner', type: 'button', onclick: () => showE2EEInfo(c),
    'aria-label': 'End-to-end encryption details',
  }, h('span', {}, '🔒 End-to-end encrypted'), h('span', {}, 'New messages are encrypted on your device'));
  els.chat.replaceChildren(head, encryptionBanner, els.live, els.msgs,
    h('div', { class: 'composer' }, clipBtn, fileLib, fileCam, ta,
      h('button', { class: 'send', 'aria-label': 'Send', onclick: sendText }, svg(ICON.send))));
  els.composer = els.chat.querySelector('.composer');
  els.composer.prepend(gallery);
  els.msgs.addEventListener('dragover', (e) => e.preventDefault());
  els.msgs.addEventListener('drop', (e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); });
  document.addEventListener('paste', pasteHandler);
  updateStatus();
  renderLiveLocations(c.id);
  if (!isTouch) ta.focus();
}
function pasteHandler(e) {
  if (!S.active) return;
  const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
  if (files.length) { e.preventDefault(); handleFiles(files); }
}
function updateStatus() {
  const c = S.convs.get(S.active); if (!c || !els.status) return;
  const [txt, live] = convStatus(c);
  els.status.textContent = txt; els.status.className = 'st' + (live ? ' live' : '');
}

function tickNode(m, c) {
  if (m.sender !== S.me.id) return null;
  if (m.pending) return h('span', { class: 'tick' }, '🕓');
  if (c.type === 'direct' && peer(c).id !== S.me.id) {
    if (c.peerRead >= m.id) return h('span', { class: 'tick read' }, '✓✓');
    return h('span', { class: 'tick' }, m.delivered ? '✓✓' : '✓');
  }
  return h('span', { class: 'tick' }, '✓');
}
function msgNode(m, c) {
  const mine = m.sender === S.me.id;
  const meta = h('span', { class: 'meta' + (m.kind === 'image' && !m.body ? ' over' : '') },
    hm(m.created), m.edited && h('span', { class: 'edited-label' }, 'edited'), tickNode(m, c));
  const b = h('div', { class: 'bubble ' + (mine ? 'out' : 'in') + (m.kind === 'image' ? ' has-img' : '') });
  if (c.type === 'group' && !mine) {
    const u = userIn(c, m.sender);
    const w = h('div', { class: 'who' }, u.name, verifiedBadge(u)); w.style.color = `hsl(${hue(u.id)} 55% 45%)`; b.append(w);
  }
  if (m.deleted) {
    b.append(h('span', { class: 'deleted-message' }, mine ? 'You deleted this message' : 'This message was deleted'), meta);
  } else if (m.kind === 'image') {
    const src = m.local || (m._e2eeMedia ? null : '/media/' + m.media);
    const img = h('img', { class: 'photo', src, alt: 'Photo', loading: 'lazy', onclick: () => {
      if (img.getAttribute('src')) viewImage(img.src);
    } });
    if (m._e2eeMedia && !m.local) {
      loadDecryptedMediaUrl(m).then((url) => { img.src = url; })
        .catch((error) => toast('Could not decrypt this photo: ' + error.message));
    }
    if (m.w && m.h) img.style.aspectRatio = `${m.w} / ${m.h}`;
    b.append(h('span', { class: 'img-wrap' }, img, m.pending ? h('div', { class: 'spinner' }, h('i')) : null, !m.body ? meta : null));
    if (m.body) b.append(h('span', { class: 'txt' }, linkify(m.body)), meta);
  } else if (m.kind === 'file') {
    b.append(h('a', {
      class: 'attachment-link',
      href: m._e2eeMedia ? null : (m.media ? '/media/' + encodeURIComponent(m.media) : '#'),
      download: m._e2eeMedia ? null : (m.body || 'file'),
      onclick: m._e2eeMedia ? async (event) => {
        event.preventDefault();
        try {
          const url = await loadDecryptedMediaUrl(m);
          const downloadLink = h('a', { href: url, download: m.body || 'file' });
          document.body.append(downloadLink);
          downloadLink.click();
          downloadLink.remove();
        } catch (error) { toast('Could not decrypt this file: ' + error.message); }
      } : undefined,
    },
      h('span', { class: 'attachment-icon' }, '📎'), h('span', {}, m.body || 'File')));
    b.append(meta);
  } else if (m.kind === 'payment') {
    b.append(h('span', { class: 'txt' }, 'PesaPal payment'));
    b.append(meta);
  } else if (m.kind === 'location') {
    let point;
    try { point = JSON.parse(m.body); } catch {}
    b.append(point && Number.isFinite(point.lat) && Number.isFinite(point.lon)
      ? h('a', { class: 'payment-link', href: `https://www.google.com/maps?q=${encodeURIComponent(point.lat + ',' + point.lon)}`, target: '_blank', rel: 'noopener noreferrer nofollow' }, 'View shared location')
      : h('span', { class: 'txt' }, 'Location unavailable'));
    b.append(meta);
  } else if (m.kind === 'contact') {
    let contact;
    try { contact = JSON.parse(m.body); } catch {}
    if (contact?.name && contact?.phone) {
      b.append(h('div', { class: 'contact-card' },
        h('b', {}, contact.name), h('a', { href: `tel:${encodeURIComponent(contact.phone)}` }, contact.phone),
        h('button', { type: 'button', onclick: async () => {
          try {
            const user = await lookup(contact.phone);
            const { conv } = await api('/convs/direct', { json: { userId: user.id } });
            S.convs.set(conv.id, conv); renderList(); openConv(conv.id);
          } catch (error) { toast(error.message); }
        } }, 'Message in Komal')));
    } else b.append(h('span', { class: 'txt' }, 'Contact unavailable'));
    b.append(meta);
  } else b.append(h('span', { class: 'txt' }, linkify(m.body || '')), meta);
  const row = h('div', { class: 'row ' + (mine ? 'out' : 'in') + (m.pending ? ' pending' : '') }, b);
  if (!m.pending && !m.deleted && Number.isSafeInteger(Number(m.id))) {
    let pressTimer;
    const clearPress = () => { clearTimeout(pressTimer); pressTimer = null; };
    row.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      clearPress();
      pressTimer = setTimeout(() => { pressTimer = null; openMessageActions(m); }, 550);
    });
    row.addEventListener('pointerup', clearPress);
    row.addEventListener('pointermove', clearPress);
    row.addEventListener('pointercancel', clearPress);
    row.addEventListener('contextmenu', (event) => { event.preventDefault(); clearPress(); openMessageActions(m); });
  }
  return row;
}
function openMessageActions(message) {
  const mine = message.sender === S.me.id;
  const copyText = message.body || '';
  const actions = [];
  let menu;
  if (copyText) actions.push(h('button', { class: 'btn ghost', type: 'button', onclick: async () => {
    try { await navigator.clipboard.writeText(copyText); toast('Message copied.'); }
    catch (error) { toast('Could not copy message: ' + error.message); }
    menu.remove();
  } }, 'Copy'));
  if (mine && message.kind === 'text' && !message.deleted) actions.push(h('button', {
    class: 'btn ghost', type: 'button', onclick: () => { menu.remove(); editMessage(message); },
  }, 'Edit'));
  if (mine && Date.now() - message.created <= 30000) actions.push(h('button', {
    class: 'btn danger', type: 'button', onclick: () => deleteMessage(message, 'for-everyone', menu),
  }, 'Delete for everyone'));
  actions.push(h('button', { class: 'btn danger', type: 'button', onclick: () => deleteMessage(message, 'for-me', menu) }, 'Delete for me'));
  menu = modal(h('div', {}, h('h3', {}, 'Message options'), ...actions));
}
function editMessage(message) {
  const text = h('textarea', { class: 'edit-message-input', rows: 4, maxlength: 4000, value: message.body || '' });
  text.value = message.body || '';
  const error = h('div', { class: 'err' });
  let overlay;
  overlay = modal(h('form', { onsubmit: async (event) => {
    event.preventDefault(); error.textContent = '';
    try {
      const updatedText = text.value.trim();
      if (!updatedText) throw new Error('Write a message before saving');
      const body = await e2eeEncryptForConv(message.conv, { text: updatedText });
      const { message: rawMessage } = await api(`/messages/${message.id}`, { method: 'PATCH', json: { body } });
      const updated = await e2eeDecryptMsg(rawMessage);
      const rows = S.msgs.get(message.conv) || [];
      S.msgs.set(message.conv, rows.map((item) => item.id === updated.id ? updated : item));
      const conv = S.convs.get(message.conv); if (conv?.last?.id === updated.id) conv.last = updated;
      overlay.remove(); renderMessages(false); renderList();
    } catch (failure) { error.textContent = failure.message; }
  } }, h('h3', {}, 'Edit message'), text, error,
  h('button', { class: 'btn', type: 'submit' }, 'Save edit')));
  text.focus();
}
async function deleteMessage(message, scope, menu) {
  if (!confirm(scope === 'for-everyone' ? 'Delete this message for everyone?' : 'Delete this message for you?')) return;
  try {
    if (scope === 'for-everyone') {
      const { message: deleted } = await api(`/messages/${message.id}/for-everyone`, { method: 'DELETE' });
      const rows = S.msgs.get(message.conv) || [];
      S.msgs.set(message.conv, rows.map((item) => item.id === deleted.id ? deleted : item));
      const conv = S.convs.get(message.conv); if (conv?.last?.id === deleted.id) conv.last = deleted;
    } else {
      await api(`/messages/${message.id}/for-me`, { method: 'DELETE' });
      const rows = S.msgs.get(message.conv) || [];
      S.msgs.set(message.conv, rows.filter((item) => item.id !== message.id));
      const conv = S.convs.get(message.conv);
      if (conv?.last?.id === message.id) {
        const remaining = [...S.msgs.get(message.conv)].filter((item) => !item.pending);
        conv.last = remaining[remaining.length - 1] || null;
      }
    }
    menu.remove();
    renderMessages(false); renderList();
  } catch (error) { toast('Could not delete message: ' + error.message); }
}
function renderMessages(stick) {
  const c = S.convs.get(S.active); if (!c || !els.msgs) return;
  const arr = S.msgs.get(c.id) || [];
  const nearBottom = els.msgs.scrollHeight - els.msgs.scrollTop - els.msgs.clientHeight < 140;
  const nodes = [];
  let prev = null;
  if (S.more.get(c.id)) nodes.push(h('div', { class: 'load-more' }, 'Scroll up for older messages'));
  for (const m of arr) {
    if (!prev || !sameDay(prev.created, m.created)) nodes.push(h('div', { class: 'day' }, dayLabel(m.created)));
    nodes.push(msgNode(m, c)); prev = m;
  }
  els.msgs.replaceChildren(...nodes);
  if (stick || nearBottom) els.msgs.scrollTop = els.msgs.scrollHeight;
}
function viewImage(src) {
  const v = h('div', { class: 'viewer', onclick: () => v.remove() }, h('img', { src, alt: 'Photo' }));
  document.body.append(v);
}

async function wsSend(o) {
  try {
    if (o.t === 'send') {
      const r = await api('/messages/send', { json: o });
      if (r.message) {
        const message = await e2eeDecryptMsg(r.message);
        const arr = S.msgs.get(o.conv) || [];
        const i = arr.findIndex((m) => m.tmp === o.tmp);
        if (i >= 0) arr[i] = message;
        const conv = S.convs.get(o.conv);
        if (conv?.last?.tmp === o.tmp) conv.last = message;
        if (S.active === o.conv) renderMessages(false);
        renderList();
      }
      return true;
    }
    if (o.t === 'read') { await api('/messages/read', { json: { conv: o.conv } }); return true; }
    if (o.t === 'typing') { await api('/typing', { json: { conv: o.conv, typing: o.typing === true } }); return true; }
  } catch (e) { toast(e.message); }
  return false;
}
function addLocal(convId, m) {
  const arr = S.msgs.get(convId) || []; arr.push(m); S.msgs.set(convId, arr);
  const c = S.convs.get(convId); if (c) c.last = { ...m, id: m.id }; // for preview
  if (c && S.active === c.id) renderMessages(true);
  renderList();
}
async function sendText() {
  const c = S.convs.get(S.active); if (!c) return;
  const body = els.input.value.trim(); if (!body) return;
  let encryptedBody;
  try { encryptedBody = await e2eeEncryptForConv(c.id, { text: body }); }
  catch (error) { toast('Message not sent: ' + error.message); return; }
  els.input.value = ''; els.input.style.height = 'auto';
  localStorage.removeItem(draftKey(c.id));
  wsSend({ t: 'typing', conv: c.id, typing: false });
  const tmp = 't' + Date.now() + '_' + (++S.seq);
  const m = { id: tmp, tmp, conv: c.id, sender: S.me.id, kind: 'text', body, created: Date.now(), pending: true };
  addLocal(c.id, m);
  const payload = { t: 'send', conv: c.id, kind: 'text', body: encryptedBody, tmp };
  if (!await wsSend(payload)) {
    S.msgs.set(c.id, (S.msgs.get(c.id) || []).filter((x) => x.tmp !== tmp));
    els.input.value = body;
    localStorage.setItem(draftKey(c.id), body);
    renderMessages(false); renderList();
  }
  if (!isTouch) els.input.focus();
}
async function handleFiles(list) {
  const files = [...list];
  if (!files.length) return;
  for (const file of files.slice(0, 10)) {
    if (file.size > MAX_UPLOAD_BYTES) { toast(`${file.name} is larger than 10 MB`); continue; }
    if (file.type.startsWith('image/')) await previewAndSend(file);
    else if (file.type.startsWith('video/')) await previewAndSendVideo(file);
    else await sendAttachment(file);
  }
}
async function uploadMedia(file, name = file.name || 'attachment', purpose = 'general') {
  const type = (file.type || 'application/octet-stream').split(';', 1)[0].toLowerCase();
  const { media, uploadUrl, size } = await api('/upload', { json: { name, type, size: file.size, purpose } });
  let response;
  let uploadError = null;
  try {
    response = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': type, 'x-upsert': 'false', 'cache-control': 'max-age=3600' },
      body: file,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      uploadError = new Error(detail.slice(0, 180) || `Supabase Storage returned HTTP ${response.status}`);
    }
  } catch {
    uploadError = new Error('Direct upload could not reach Supabase Storage');
  }
  let uploadedMedia = media;
  if (uploadError) {
    if (file.size > 4 * 1024 * 1024) throw uploadError;
    const query = new URLSearchParams({ name, type, purpose });
    try {
      const uploaded = await api(`/upload/proxy?${query}`, {
        method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file,
      });
      uploadedMedia = uploaded.media;
    } catch (proxyError) {
      throw new Error(`${uploadError.message}; retry failed: ${proxyError.message}`);
    }
  }
  await api('/upload/complete', { json: { media: uploadedMedia, name, type, size, purpose } });
  return { media: uploadedMedia, name };
}
async function sendAttachment(file, convId = S.active) {
  const c = S.convs.get(convId);
  if (!c) return;
  try {
    const { encryptedFile, body } = await e2eeEncryptMediaForConv(c.id, file, {});
    const { media } = await uploadMedia(encryptedFile, 'encrypted.bin');
    const { message: rawMessage } = await api('/messages/send', { json: { conv: c.id, kind: 'file', media, body } });
    const message = await e2eeDecryptMsg(rawMessage);
    const arr = S.msgs.get(c.id) || [];
    arr.push(message); S.msgs.set(c.id, arr); c.last = message;
    renderMessages(true); renderList();
    return true;
  } catch (e) { toast('File failed to send: ' + e.message); return false; }
}
function previewAndSend(file) {
  return new Promise(async (resolve) => {
    const c = S.convs.get(S.active); if (!c) return resolve();
    let r;
    try { r = await shrink(file, 2560, 0.92, false); } catch (e) { toast(e.message); return resolve(); }
    const url = URL.createObjectURL(r.blob);
    const cap = h('input', { type: 'text', placeholder: 'Add a caption…', maxlength: 1000, style: 'width:100%;padding:11px 12px;border:1px solid var(--line);border-radius:10px;background:var(--input);outline:none' });
    const close = () => { ov.remove(); resolve(); };
    const go = () => { ov.remove(); sendImage(c.id, r, url, cap.value.trim()); resolve(); };
    cap.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    const ov = h('div', { class: 'overlay', onclick: (e) => { if (e.target === ov) close(); } },
      h('div', { class: 'modal preview' }, h('h3', {}, 'Send photo'), h('img', { src: url, alt: 'Preview' }), cap,
        h('button', { class: 'btn', onclick: go }, 'Send'), h('button', { class: 'btn ghost', onclick: close }, 'Cancel')));
    document.body.append(ov); cap.focus();
  });
}
function formatVideoTime(seconds) {
  const value = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
}
async function trimVideoClip(video, start, end, maxSeconds = MAX_VIDEO_SECONDS, maxBytes = MAX_UPLOAD_BYTES) {
  const capture = video.captureStream || video.mozCaptureStream;
  if (!capture || typeof MediaRecorder === 'undefined') {
    throw new Error(`Video trimming is not supported in this browser. Choose a video ${maxSeconds} seconds or shorter.`);
  }
  const stream = capture.call(video);
  const supportedTypes = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  const mimeType = supportedTypes.find((type) => MediaRecorder.isTypeSupported?.(type));
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks = [];
  const recording = new Promise((resolve, reject) => {
    recorder.addEventListener('dataavailable', (event) => { if (event.data.size) chunks.push(event.data); });
    recorder.addEventListener('error', () => reject(new Error('Could not trim this video in the browser.')), { once: true });
    recorder.addEventListener('stop', () => resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || 'video/webm' })), { once: true });
  });
  try {
    video.pause();
    if (Math.abs(video.currentTime - start) > 0.05) {
      await new Promise((resolve) => {
        video.addEventListener('seeked', resolve, { once: true });
        video.currentTime = start;
      });
    }
    recorder.start(250);
    await new Promise((resolve, reject) => {
      let timeout;
      const cleanup = () => {
        clearTimeout(timeout);
        video.removeEventListener('timeupdate', checkTime);
        video.removeEventListener('ended', stop);
      };
      const stop = () => {
        cleanup(); video.pause();
        if (recorder.state !== 'inactive') recorder.stop();
        resolve();
      };
      const checkTime = () => { if (video.currentTime >= end || video.ended) stop(); };
      video.addEventListener('timeupdate', checkTime);
      video.addEventListener('ended', stop, { once: true });
      timeout = setTimeout(stop, (end - start + 3) * 1000);
      video.play().then(checkTime).catch((error) => { cleanup(); reject(error); });
    });
    const blob = await recording;
    if (!blob.size) throw new Error('The trimmed video is empty. Try a different clip.');
    if (blob.size > maxBytes) throw new Error(`The trimmed video is larger than ${Math.round(maxBytes / 1024 / 1024)} MB.`);
    const type = (blob.type || 'video/webm').split(';', 1)[0].toLowerCase();
    const extension = type === 'video/mp4' ? 'mp4' : 'webm';
    return new File([blob], `komal-video.${extension}`, { type });
  } catch (error) {
    if (recorder.state !== 'inactive') recorder.stop();
    await recording.catch(() => {});
    throw error;
  } finally {
    stream.getTracks().forEach((track) => track.stop());
    video.pause();
  }
}
function openVideoEditor(file, { title, caption: withCaption = false, onSend, successMessage = '', maxSeconds = MAX_VIDEO_SECONDS, maxBytes = MAX_UPLOAD_BYTES }) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = h('video', { class: 'status-preview-media video-trim-preview', src: url, controls: true, playsinline: true, preload: 'metadata' });
    const start = h('input', { type: 'range', min: 0, max: 0, step: 0.1, value: 0, disabled: true });
    const end = h('input', { type: 'range', min: 0, max: 0, step: 0.1, value: 0, disabled: true });
    const rangeLabel = h('small', { class: 'video-trim-label' }, 'Loading video…');
    const hint = h('small', { class: 'form-note' }, `Select a clip of up to ${maxSeconds} seconds.`);
    const caption = withCaption ? h('textarea', { class: 'status-caption', maxlength: 500, rows: 2, placeholder: 'Add a caption...' }) : null;
    const error = h('div', { class: 'err' });
    const post = h('button', { class: 'btn', type: 'button', disabled: true }, title);
    let duration = 0, startTime = 0, endTime = 0, closed = false, overlay;
    const minimumClip = () => Math.min(1, duration);
    const updateRanges = () => {
      const minClip = minimumClip();
      start.max = Math.max(0, duration - minClip).toFixed(1);
      end.min = (startTime + minClip).toFixed(1);
      end.max = Math.min(duration, startTime + maxSeconds).toFixed(1);
      start.value = startTime.toFixed(1);
      end.value = endTime.toFixed(1);
      rangeLabel.textContent = `Clip: ${formatVideoTime(startTime)} – ${formatVideoTime(endTime)} (${Math.ceil(endTime - startTime)} sec)`;
    };
    start.addEventListener('input', () => {
      startTime = Math.min(Number(start.value), Math.max(0, duration - minimumClip()));
      endTime = Math.max(startTime + minimumClip(), Math.min(endTime, duration, startTime + maxSeconds));
      updateRanges();
      video.currentTime = startTime;
    });
    end.addEventListener('input', () => {
      endTime = Math.max(startTime + minimumClip(), Math.min(Number(end.value), duration, startTime + maxSeconds));
      updateRanges();
    });
    video.addEventListener('loadedmetadata', () => {
      duration = video.duration;
      if (!Number.isFinite(duration) || duration < 0.2) {
        error.textContent = 'Could not read this video duration.';
        return;
      }
      start.disabled = false; end.disabled = false; post.disabled = false;
      startTime = 0; endTime = Math.min(duration, maxSeconds);
      updateRanges();
      hint.textContent = duration > maxSeconds
        ? `This video is ${Math.ceil(duration)} seconds. Choose a clip up to ${maxSeconds} seconds to continue.`
        : `Preview and trim this video. Clips are limited to ${maxSeconds} seconds.`;
    });
    video.addEventListener('error', () => { error.textContent = 'This video could not be previewed.'; });
    const close = () => {
      if (closed) return;
      closed = true; video.pause(); URL.revokeObjectURL(url); overlay.remove(); resolve();
    };
    post.addEventListener('click', async () => {
      if (!duration || endTime - startTime > maxSeconds + 0.05) return;
      post.disabled = true; error.textContent = ''; post.textContent = 'Preparing video…';
      try {
        const needsTrim = duration > maxSeconds + 0.05 || startTime > 0.05 || endTime < duration - 0.05;
        const uploadFile = needsTrim ? await trimVideoClip(video, startTime, endTime, maxSeconds, maxBytes) : file;
        if (uploadFile.size > maxBytes) throw new Error(`The selected video is larger than ${Math.round(maxBytes / 1024 / 1024)} MB.`);
        await onSend(uploadFile, caption?.value.trim() || '', endTime - startTime);
        if (successMessage) toast(successMessage);
        close();
      } catch (failure) {
        error.textContent = failure.message;
        post.disabled = false; post.textContent = title;
      }
    });
    overlay = h('div', { class: 'overlay video-editor-overlay', onclick: (event) => { if (event.target === overlay) close(); } },
      h('div', { class: 'modal video-editor-modal' },
        h('button', { class: 'editor-close', type: 'button', 'aria-label': 'Close', onclick: close }, '×'),
        h('h3', {}, title), video,
        h('label', { class: 'video-trim-control' }, h('span', {}, 'Start'), start),
        h('label', { class: 'video-trim-control' }, h('span', {}, 'End'), end),
        rangeLabel, hint, caption, error, post,
        h('button', { class: 'btn ghost', type: 'button', onclick: close }, 'Cancel')));
    document.body.append(overlay);
  });
}
function previewAndSendVideo(file) {
  const convId = S.active;
  if (!S.convs.has(convId)) return Promise.resolve();
  return openVideoEditor(file, {
    title: 'Send video',
    successMessage: 'Video sent.',
    onSend: async (uploadFile) => {
      if (!await sendAttachment(uploadFile, convId)) throw new Error('Video failed to send. Please retry.');
    },
  });
}
async function sendImage(convId, r, url, body) {
  const tmp = 't' + Date.now() + '_' + (++S.seq);
  const m = { id: tmp, tmp, conv: convId, sender: S.me.id, kind: 'image', body, local: url, w: r.w, h: r.h, created: Date.now(), pending: true };
  addLocal(convId, m);
  try {
    const photo = new File([r.blob], 'photo.jpg', { type: r.blob.type || 'image/jpeg' });
    const { encryptedFile, body: encryptedBody } = await e2eeEncryptMediaForConv(convId, photo, {
      caption: body, w: r.w, h: r.h,
    });
    const { media } = await uploadMedia(encryptedFile, 'encrypted.bin');
    const payload = { t: 'send', conv: convId, kind: 'file', media, body: encryptedBody, tmp };
    if (!await wsSend(payload)) {
      S.msgs.set(convId, (S.msgs.get(convId) || []).filter((x) => x.tmp !== tmp));
      renderMessages(false); renderList();
      URL.revokeObjectURL(url);
    }
  } catch (e) {
    S.msgs.set(convId, (S.msgs.get(convId) || []).filter((x) => x.tmp !== tmp));
    renderMessages(false); toast('Photo failed to send: ' + e.message);
  }
}
function markRead(convId) {
  const c = S.convs.get(convId); if (!c) return;
  if (document.visibilityState === 'visible' && (c.unread || true)) {
    if (c.unread) { c.unread = 0; renderList(); }
    wsSend({ t: 'read', conv: convId });
  }
}

function connect() {
  els.conn.classList.add('hidden');
  clearInterval(S.pollTimer);
  clearInterval(S.callPollTimer);
  if (document.visibilityState !== 'visible') return;
  S.wsOk = true;
  refreshAll();
  S.pollTimer = setInterval(refreshAll, 5000);
  S.callPollTimer = setInterval(checkIncomingCall, 2000);
}
async function refreshAll() { // after (re)connect, catch up on anything missed
  try {
    const { convs } = await api('/convs');
    for (const c of convs) {
      if (c.last) c.last = await e2eeDecryptMsg(c.last);
      const old = S.convs.get(c.id);
      if (old && c.last && c.last.id > (old.last?.id || 0) && c.last.sender !== S.me.id) {
        const oldLastId = old.last?.id || 0;
        const { messages: rawMessages } = await api(`/convs/${c.id}/messages?limit=100`);
        const messages = await decryptMsgList(rawMessages);
        if (S.msgs.has(c.id)) {
          const pend = S.msgs.get(c.id).filter((m) => m.pending);
          S.msgs.set(c.id, [...messages, ...pend]);
        }
        for (const message of messages) {
          if (message.id > oldLastId && message.sender !== S.me.id) notify(c, message);
        }
      }
      S.convs.set(c.id, c);
    }
    renderList(); renderMessages(false); updateStatus();
    if (Date.now() - S.statusesCheckedAt > 30000) loadStatuses();
    checkIncomingCall();
    if (S.active) {
      const activeId = S.active;
      try {
        const [{ messages: rawMessages, more }, { typing }] = await Promise.all([
          api(`/convs/${activeId}/messages?limit=100`),
          api(`/convs/${activeId}/typing`),
        ]);
        const messages = await decryptMsgList(rawMessages);
        if (S.active === activeId) {
          const current = S.msgs.get(activeId) || [];
          const merged = new Map(current.map((message) => [message.id, message]));
          for (const message of messages) merged.set(message.id, message);
          const all = [...merged.values()].sort((a, b) => a.created - b.created);
          S.msgs.set(activeId, all);
          S.more.set(activeId, more || S.more.get(activeId));
          const activeConv = S.convs.get(activeId);
          if (activeConv && messages.length) activeConv.last = messages[messages.length - 1];
          const activeTyping = new Set(typing.map((user) => activeId + ':' + user.id));
          for (const key of [...S.typing.keys()]) {
            if (key.startsWith(activeId + ':') && !activeTyping.has(key)) {
              clearTimeout(S.typing.get(key)); S.typing.delete(key);
            }
          }
          for (const user of typing) {
            const key = activeId + ':' + user.id;
            clearTimeout(S.typing.get(key));
            S.typing.set(key, setTimeout(() => {
              S.typing.delete(key); updateStatus(); renderList();
            }, 7000));
          }
          renderMessages(false); updateStatus(); renderList();
        }
      } catch (error) { console.warn('Could not refresh open chat:', error.message); }
      renderLiveLocations(activeId);
      markRead(activeId);
    }
  } catch {}
}
async function ensureConv(id) {
  if (S.convs.has(id)) return S.convs.get(id);
  try { const { conv } = await api('/convs/' + id); S.convs.set(id, conv); return conv; } catch { return null; }
}
async function onEvent(ev) {
  switch (ev.t) {
    case 'msg': {
      const m = await e2eeDecryptMsg(ev.msg);
      const c = await ensureConv(m.conv); if (!c) return;
      const mine = m.sender === S.me.id;
      const arr = S.msgs.get(m.conv);
      if (arr) {
        const i = ev.tmp ? arr.findIndex((x) => x.tmp === ev.tmp) : -1;
        if (i >= 0) { if (arr[i].local) { /* keep decrypted local preview out; server copy used */ } arr[i] = m; }
        else if (!arr.some((x) => x.id === m.id)) arr.push(m);
      }
      c.last = m;
      for (const k of [...S.typing.keys()]) if (k === m.conv + ':' + m.sender) { clearTimeout(S.typing.get(k)); S.typing.delete(k); }
      const viewing = S.active === m.conv && document.visibilityState === 'visible';
      if (!mine) {
        if (viewing) { wsSend({ t: 'read', conv: m.conv }); } else { c.unread++; notify(c, m); }
        beep();
      }
      if (S.active === m.conv) { renderMessages(mine); updateStatus(); }
      renderList();
      break;
    }
    case 'status': {
      const c = S.convs.get(ev.conv); if (!c) return;
      const arr = S.msgs.get(ev.conv) || [];
      if (ev.status === 'delivered') { for (const m of arr) if (m.sender === S.me.id && m.id <= ev.upto) m.delivered = 1; }
      if (ev.status === 'read' && c.type === 'direct') { c.peerRead = Math.max(c.peerRead, ev.upto); for (const m of arr) if (m.sender === S.me.id && m.id <= ev.upto) m.delivered = 1; }
      if (S.active === ev.conv) renderMessages(false);
      break;
    }
    case 'readsync': { const c = S.convs.get(ev.conv); if (c) { c.unread = 0; renderList(); } break; }
    case 'typing': {
      const k = ev.conv + ':' + ev.user;
      clearTimeout(S.typing.get(k));
      S.typing.set(k, setTimeout(() => { S.typing.delete(k); updateStatus(); renderList(); }, 4000));
      if (S.convs.has(ev.conv)) { updateStatus(); renderList(); }
      break;
    }
    case 'presence': {
      for (const c of S.convs.values()) for (const u of c.members) if (u.id === ev.user) { u.online = ev.online; u.last_seen = ev.last_seen; }
      updateStatus(); break;
    }
    case 'user': {
      for (const c of S.convs.values()) c.members = c.members.map((u) => (u.id === ev.user.id ? { ...u, ...ev.user } : u));
      renderList(); if (S.active) { const c = S.convs.get(S.active); if (c) { buildChat(c); renderMessages(true); } }
      break;
    }
    case 'conv': S.convs.set(ev.conv.id, ev.conv); renderList(); break;
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    connect();
    checkIncomingCall();
    if (S.active) markRead(S.active);
  } else {
    clearInterval(S.pollTimer);
    clearInterval(S.callPollTimer);
  }
});
window.addEventListener('focus', () => {
  if (S.me) checkIncomingCall();
});
window.addEventListener('online', connect);

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Location is not available in this browser'));
    navigator.geolocation.getCurrentPosition(resolve, () => reject(new Error('Could not get your location. Check permission and try again.')), {
      enableHighAccuracy: true, timeout: 15000, maximumAge: 5000,
    });
  });
}
async function sendSpecialMessage(convId, kind, body) {
  try {
    const parsed = JSON.parse(body);
    if (kind === 'location' && (!Number.isFinite(parsed.lat) || !Number.isFinite(parsed.lon) ||
        parsed.lat < -90 || parsed.lat > 90 || parsed.lon < -180 || parsed.lon > 180)) {
      throw new Error('Invalid location');
    }
    const plain = { _type: 'location', lat: parsed.lat, lon: parsed.lon };
    const encryptedBody = await e2eeEncryptForConv(convId, plain);
    const { message: rawMessage } = await api('/messages/send', { json: { conv: convId, kind: 'text', body: encryptedBody } });
    const message = await e2eeDecryptMsg(rawMessage);
    const arr = S.msgs.get(convId) || [];
    arr.push(message); S.msgs.set(convId, arr);
    const c = S.convs.get(convId); if (c) c.last = message;
    if (S.active === convId) renderMessages(true);
    renderList();
  } catch (e) { toast(e.message); }
}
async function shareOneTimeLocation(convId) {
  try {
    const { coords } = await getPosition();
    await sendSpecialMessage(convId, 'location', JSON.stringify({ lat: coords.latitude, lon: coords.longitude }));
  } catch (e) { toast(e.message); }
}
async function startLiveLocation(convId) {
  if (S.liveLocation) {
    if (S.liveLocation.conv === convId) return toast('You are already sharing live location in this chat.');
    return toast('Stop your current live location share before starting another.');
  }
  try {
    const { coords } = await getPosition();
    await api('/location/live', { json: { conv: convId, lat: coords.latitude, lon: coords.longitude } });
    const watchId = navigator.geolocation.watchPosition(async ({ coords: point }) => {
      try { await api('/location/live', { json: { conv: convId, lat: point.latitude, lon: point.longitude } }); }
      catch (e) { toast('Live location update failed: ' + e.message); }
    }, () => toast('Live location updates stopped. Check location permission.'), {
      enableHighAccuracy: true, maximumAge: 5000, timeout: 20000,
    });
    S.liveLocation = { conv: convId, watchId };
    renderLiveLocations(convId);
    toast('Live location is shared until stopped or one hour after its last update.');
  } catch (e) { toast(e.message); }
}
async function stopLiveLocation(convId) {
  const current = S.liveLocation;
  const conv = current?.conv || convId;
  if (!conv) return;
  if (current) navigator.geolocation.clearWatch(current.watchId);
  S.liveLocation = null;
  try { await api('/location/live', { json: { conv, stop: true } }); }
  catch (e) { toast('Could not stop live location: ' + e.message); }
  renderLiveLocations(conv);
}
async function renderLiveLocations(convId) {
  if (!els.live || S.active !== convId) return;
  try {
    const { locations } = await api(`/convs/${convId}/locations`);
    if (!els.live || S.active !== convId) return;
    S.liveLocations.set(convId, locations);
    const nodes = locations.map((loc) => {
      const mine = loc.user_id === S.me.id;
      const link = `https://www.google.com/maps?q=${encodeURIComponent(loc.lat + ',' + loc.lon)}`;
      return h('div', { class: 'live-location' },
        h('a', { href: link, target: '_blank', rel: 'noopener noreferrer nofollow' },
          `${mine ? 'You are sharing live location' : `${loc.user?.name || 'A friend'} is sharing live location`} · Open map`),
        mine && h('button', { type: 'button', onclick: () => stopLiveLocation(convId) }, 'Stop'));
    });
    els.live.replaceChildren(...nodes);
    els.live.classList.toggle('hidden', !nodes.length);
  } catch (e) { console.warn('Could not refresh live locations:', e.message); }
}

// Call audio state – keeps ringback/ringtone tones out of the microphone path so there is no echo.
function stopCallSounds() {
  try { navigator.vibrate?.(0); } catch {}
}

async function showDefaultCallAlert(call) {
  try { navigator.vibrate?.([600, 200, 600, 200, 600, 200, 600, 200, 600]); } catch {}
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const registration = await navigator.serviceWorker?.ready;
    if (!registration) return;
    const tag = `call-${call.id}`;
    if ((await registration.getNotifications({ tag })).length) return;
    await registration.showNotification('Komal · 📞 Incoming Call', {
      body: `${call.caller?.name || 'A Komal user'} is calling you`,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag,
      renotify: true,
      requireInteraction: true,
      silent: false,
      vibrate: [600, 200, 600, 200, 600, 200, 600],
      data: { conv: call.conv, call: call.id, callerName: call.caller?.name, video: call.video, expires: call.expires },
    });
  } catch (error) {
    console.warn('Could not play the device default call notification tone:', error.message);
  }
}
async function safeAddIceCandidate(pc, candidate) {
  try {
    if (pc && pc.remoteDescription && candidate) {
      await pc.addIceCandidate(candidate);
    }
  } catch (err) {
    console.warn('Could not add ICE candidate:', err.message);
  }
}

async function startCall(convId, video) {
  if (S.call) return toast('Finish your current call first.');
  try {
    let conv = S.convs.get(convId);
    if (!conv) {
      try {
        const res = await api(`/convs/${convId}`);
        conv = res.conv;
        if (conv) S.convs.set(convId, conv);
      } catch {}
    }
    const { call } = await api('/calls', { json: { conv: convId, video } });
    const remoteUser = (conv && peer(conv)) || S.me || { id: 0, name: 'Komal user' };
    await startCallSession(call.id, remoteUser.name || 'Komal user', video, true, remoteUser);
  } catch (e) {
    if (S.call) await finishCall(true);
    stopCallSounds();
    toast('Could not start call: ' + e.message);
  }
}
async function startCallSession(id, name, video, caller, remoteUser) {
  const state = {
    id, name, video, videoEnabled: video, caller, remoteUser, cameraFacing: 'user',
    pc: null, stream: null, overlay: null, lastSignal: 0, polling: false, pendingCandidates: [],
    videoTransceiver: null, remoteVideoActive: false, waitingForAnswer: caller,
    polite: S.me.id > (remoteUser?.id || 0),
  };
  S.call = state;
  try {
    try {
      if (navigator.audioSession && 'type' in navigator.audioSession) {
        state.previousAudioSessionType = navigator.audioSession.type;
        navigator.audioSession.type = 'play-and-record';
      }
    } catch {}
    state.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      video: video ? {
        facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 },
        frameRate: { ideal: 30, max: 30 },
      } : false,
    });
    if (caller) state.stream.getAudioTracks().forEach((track) => { track.enabled = false; });
    state.videoTrack = state.stream.getVideoTracks()[0] || null;
    const localVideo = h('video', { class: 'call-video local-video' + (video ? '' : ' hidden'), autoplay: true, playsinline: true, muted: true });
    const remoteVideo = h('video', { class: 'call-video remote-video hidden', autoplay: true, playsinline: true, muted: true });
    const remoteStream = new MediaStream();
    const remoteAudio = h('audio', { autoplay: true, playsinline: true, class: 'call-remote-audio' });
    remoteAudio.srcObject = remoteStream;
    localVideo.srcObject = state.stream;
    const remotePlaceholder = h('div', { class: 'call-remote-placeholder' },
      avatar(remoteUser || { name }, 'call-avatar'), h('b', {}, name), h('small', {}, 'Connecting…'));
    const videoStage = h('div', { class: 'call-videos' + (caller ? ' self-primary' : '') + (video ? '' : ' hidden') },
      remoteVideo, remotePlaceholder, localVideo);
    const audioHint = h('div', { class: 'call-audio' + (video ? ' hidden' : '') }, caller ? 'Ringing…' : 'Waiting for the other person…');
    const mute = h('button', { class: 'call-control call-mute', type: 'button', 'aria-label': 'Mute', title: 'Mute', onclick: () => {
      const track = state.stream.getAudioTracks()[0];
      if (track) { track.enabled = !track.enabled; mute.setAttribute('aria-label', track.enabled ? 'Mute' : 'Unmute'); mute.classList.toggle('muted', !track.enabled); }
    } }, svg(ICON.voiceCall));
    mute.disabled = caller;
    const videoButton = h('button', { class: 'call-control call-video-control', type: 'button', 'aria-label': video ? 'Turn off video' : 'Turn on video', title: video ? 'Turn off video' : 'Turn on video', onclick: () => toggleCallVideo(state) }, svg(ICON.videoCall));
    const showSelf = h('button', { class: 'btn ghost' + (video ? '' : ' hidden'), type: 'button', onclick: () => {
        const selfPrimary = videoStage.classList.toggle('self-primary');
        showSelf.textContent = selfPrimary ? 'Show caller' : 'Show my video';
    } }, caller ? 'Show caller' : 'Show my video');
    const switchCamera = h('button', { class: 'btn ghost' + (video ? '' : ' hidden'), type: 'button', onclick: async () => {
        const nextFacing = state.cameraFacing === 'user' ? 'environment' : 'user';
        let nextStream;
        try {
          nextStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { exact: nextFacing } }, audio: false,
          });
          const nextTrack = nextStream.getVideoTracks()[0];
          if (!nextTrack || !state.videoTransceiver) throw new Error('No camera is available');
          await state.videoTransceiver.sender.replaceTrack(nextTrack);
          const oldTrack = state.stream.getVideoTracks()[0];
          if (oldTrack) { state.stream.removeTrack(oldTrack); oldTrack.stop(); }
          state.stream.addTrack(nextTrack);
          state.videoTrack = nextTrack;
          localVideo.srcObject = state.stream;
          state.cameraFacing = nextFacing;
          switchCamera.textContent = nextFacing === 'user' ? 'Switch to back camera' : 'Switch to front camera';
          nextStream = null;
        } catch (error) {
          toast('Could not switch camera: ' + error.message);
        } finally {
          nextStream?.getTracks().forEach((track) => track.stop());
        }
    } }, 'Switch to back camera');
    const fullscreen = h('button', { class: 'btn ghost' + (video ? '' : ' hidden'), type: 'button', onclick: async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else if (state.overlay.requestFullscreen) await state.overlay.requestFullscreen();
          else state.overlay.classList.toggle('call-fullscreen');
        } catch { state.overlay.classList.toggle('call-fullscreen'); }
    } }, 'Full screen');
    const end = h('button', { class: 'call-control call-end', type: 'button', 'aria-label': 'End call', title: 'End call', onclick: () => finishCall(true) }, svg(ICON.calls));
    const callTitle = h('h3', {}, (video ? 'Video' : 'Voice') + ' call · ' + name);
    state.overlay = h('div', { class: 'overlay call-overlay' },
        h('div', { class: 'modal call-modal' },
          callTitle, videoStage, remoteAudio, audioHint,
          h('div', { class: 'call-actions' }, mute, videoButton, showSelf, switchCamera, fullscreen, end)));
    document.body.append(state.overlay);
    // COLLINS THE GURU: use TURN when a direct route cannot cross the network.
    const { iceServers } = await api('/calls/ice-servers');
    state.pc = new RTCPeerConnection({ iceServers });
    for (const track of state.stream.getAudioTracks()) state.pc.addTrack(track, state.stream);
    if (video) {
      state.videoTransceiver = state.pc.addTransceiver(state.stream.getVideoTracks()[0], { direction: 'sendrecv', streams: [state.stream] });
      await tuneVideoSender(state.videoTransceiver.sender);
    } else {
      state.videoTransceiver = state.pc.addTransceiver('video', { direction: 'recvonly' });
    }
    state.pc.ontrack = (event) => {
      stopCallSounds();
      if (!remoteStream.getTracks().some((track) => track.id === event.track.id)) remoteStream.addTrack(event.track);
      if (event.track.kind === 'audio') {
        state.audioConnected = true;
        audioHint.textContent = 'Voice call connected.';
        remoteAudio.srcObject = event.streams && event.streams[0] ? event.streams[0] : remoteStream;
        remoteAudio.play().catch(() => {
          audioHint.textContent = 'Call connected. Tap the call window to enable audio playback.';
          toast('Tap the call window to enable audio playback.');
        });
      } else if (event.track.kind === 'video') {
        state.remoteVideoActive = true;
        state.video = true;
        remoteVideo.srcObject = event.streams && event.streams[0] ? event.streams[0] : remoteStream;
        remoteVideo.classList.remove('hidden');
        remotePlaceholder.classList.add('hidden');
        videoStage.classList.remove('hidden', 'self-primary');
        if (state.videoEnabled) showSelf.classList.remove('hidden');
        fullscreen.classList.remove('hidden');
        callTitle.textContent = 'Video call · ' + name;
        audioHint.classList.add('hidden');
        remoteVideo.play().catch(() => {});
      }
    };
    state.overlay.addEventListener('click', () => {
      getCallAudioContext();
      remoteAudio.play().catch(() => {});
    });
    state.pc.onicecandidate = (event) => {
      if (event.candidate) {
        const cand = event.candidate.toJSON ? event.candidate.toJSON() : {
          candidate: event.candidate.candidate,
          sdpMid: event.candidate.sdpMid,
          sdpMLineIndex: event.candidate.sdpMLineIndex,
          usernameFragment: event.candidate.usernameFragment,
        };
        sendCallSignal(state, { type: 'candidate', candidate: cand });
      }
    };
    state.pc.onconnectionstatechange = () => {
      if (state.pc?.connectionState === 'connected') {
        stopCallSounds();
      } else if (state.pc?.connectionState === 'failed') {
        toast('Call could not connect on this network. A TURN relay may be needed.');
      }
    };
    if (caller) {
      // No ringback tone – eliminates echo. Push notification rings on callee's device.
      const offer = await state.pc.createOffer();
      await state.pc.setLocalDescription(offer);
      const desc = state.pc.localDescription.toJSON ? state.pc.localDescription.toJSON() : {
        type: state.pc.localDescription.type, sdp: state.pc.localDescription.sdp,
      };
      await sendCallSignal(state, { type: 'offer', description: desc });
    }
    state.timer = setInterval(() => pollCallSignals(state), 1000);
    await pollCallSignals(state);
  } catch (e) {
    stopCallSounds();
    await finishCall(true);
    throw new Error(e.name === 'NotAllowedError' ? 'Allow camera and microphone access to call.' : e.message);
  }
}
async function tuneVideoSender(sender) {
  try {
    const parameters = sender.getParameters();
    parameters.encodings = parameters.encodings?.length ? parameters.encodings : [{}];
    parameters.encodings[0].maxBitrate = 1800000;
    parameters.encodings[0].maxFramerate = 30;
    await sender.setParameters(parameters);
  } catch (error) { console.warn('Could not apply video quality preferences:', error.message); }
}
async function toggleCallVideo(state) {
  if (S.call !== state) return;
  if (state.pc.signalingState !== 'stable') {
    toast('Wait for call setup to finish before changing video.');
    return;
  }
  const videoButton = [...state.overlay.querySelectorAll('.call-actions .btn')]
    .find((button) => button.textContent === 'Turn on video' || button.textContent === 'Turn off video');
  if (videoButton) videoButton.disabled = true;
  let camera = null;
  try {
    if (!state.videoEnabled) {
      camera = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: state.cameraFacing }, width: { ideal: 1280 },
          height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 },
        },
        audio: false,
      });
      const track = camera.getVideoTracks()[0];
      if (!track || !state.videoTransceiver) throw new Error('No camera is available');
      await api(`/calls/${state.id}/video`, { method: 'PATCH', json: { enabled: true } });
      await state.videoTransceiver.sender.replaceTrack(track);
      state.videoTransceiver.direction = 'sendrecv';
      state.stream.addTrack(track);
      state.videoTrack = track;
      camera = null;
      state.videoEnabled = true;
      state.video = true;
      const localVideo = state.overlay.querySelector('.local-video');
      localVideo.srcObject = state.stream;
      localVideo.play().catch(() => {});
      localVideo.classList.remove('hidden');
      const stage = state.overlay.querySelector('.call-videos');
      stage.classList.remove('hidden');
      state.overlay.querySelector('.call-audio').classList.add('hidden');
      state.overlay.querySelector('.call-modal h3').textContent = 'Video call · ' + state.name;
      const buttons = state.overlay.querySelectorAll('.call-actions .btn');
      buttons.forEach((button) => {
        if (button.textContent === 'Turn on video') button.textContent = 'Turn off video';
        if (button.textContent === 'Switch to back camera') button.classList.remove('hidden');
        if (button.textContent === 'Show caller' || button.textContent === 'Show my video') button.classList.remove('hidden');
        if (button.textContent === 'Full screen') button.classList.remove('hidden');
      });
      await tuneVideoSender(state.videoTransceiver.sender);
    } else {
      const track = state.videoTrack;
      await state.videoTransceiver.sender.replaceTrack(null);
      state.videoTransceiver.direction = 'recvonly';
      if (track) { state.stream.removeTrack(track); track.stop(); }
      state.videoTrack = null;
      state.videoEnabled = false;
      const localVideo = state.overlay.querySelector('.local-video');
      localVideo.classList.add('hidden');
      const buttons = state.overlay.querySelectorAll('.call-actions .btn');
      buttons.forEach((button) => {
        if (button.textContent === 'Turn off video') button.textContent = 'Turn on video';
        if (button.textContent.startsWith('Switch to ')) button.classList.add('hidden');
      });
      if (!state.remoteVideoActive) state.overlay.querySelector('.call-videos').classList.add('hidden');
      if (!state.remoteVideoActive && state.audioConnected) state.overlay.querySelector('.call-audio').classList.remove('hidden');
    }
    const offer = await state.pc.createOffer();
    await state.pc.setLocalDescription(offer);
    const offerDesc = state.pc.localDescription.toJSON ? state.pc.localDescription.toJSON() : {
      type: state.pc.localDescription.type, sdp: state.pc.localDescription.sdp,
    };
    await sendCallSignal(state, { type: 'offer', description: offerDesc });
  } catch (error) {
    toast(error.name === 'NotAllowedError' ? 'Allow camera access to turn on video.' : 'Could not change call video: ' + error.message);
  } finally {
    camera?.getTracks().forEach((track) => track.stop());
    if (videoButton) videoButton.disabled = false;
  }
}
async function sendCallSignal(state, signal) {
  try { await api(`/calls/${state.id}/signals`, { json: { signal } }); }
  catch (e) { if (S.call === state) toast('Call connection signal failed: ' + e.message); }
}
async function pollCallSignals(state) {
  if (S.call !== state || state.polling) return;
  state.polling = true;
  try {
    const { status, outcome, signals } = await api(`/calls/${state.id}/signals?after=${state.lastSignal}`);
    if (status === 'ended') {
      stopCallSounds();
      const reason = outcome === 'declined' ? 'Call declined' :
        outcome === 'missed' ? 'No answer' :
        outcome === 'cancelled' ? 'Call cancelled' :
        state.caller ? 'Call ended' : null;
      return finishCall(false, reason);
    }
    if (status === 'active') {
      stopCallSounds();
      if (state.waitingForAnswer) {
        state.waitingForAnswer = false;
        state.stream.getAudioTracks().forEach((track) => { track.enabled = true; });
        const mute = state.overlay?.querySelector('.call-mute');
        if (mute) mute.disabled = false;
      }
      const hint = state.overlay?.querySelector('.call-audio');
      if (hint && !state.audioConnected) hint.textContent = 'Connecting audio…';
    }
    for (const item of signals || []) {
      state.lastSignal = Math.max(state.lastSignal, item.id);
      const signal = item.signal;
      if (signal.type === 'offer') {
        const collision = state.pc.signalingState !== 'stable';
        if (collision && !state.polite) continue;
        if (collision) await state.pc.setLocalDescription({ type: 'rollback' });
        await state.pc.setRemoteDescription(signal.description);
        for (const candidate of state.pendingCandidates.splice(0)) await safeAddIceCandidate(state.pc, candidate);
        const answer = await state.pc.createAnswer();
        await state.pc.setLocalDescription(answer);
        const ansDesc = state.pc.localDescription.toJSON ? state.pc.localDescription.toJSON() : {
          type: state.pc.localDescription.type, sdp: state.pc.localDescription.sdp,
        };
        await sendCallSignal(state, { type: 'answer', description: ansDesc });
      } else if (signal.type === 'answer' && state.pc.signalingState === 'have-local-offer') {
        await state.pc.setRemoteDescription(signal.description);
        for (const candidate of state.pendingCandidates.splice(0)) await safeAddIceCandidate(state.pc, candidate);
      } else if (signal.type === 'candidate' && signal.candidate) {
        if (state.pc.remoteDescription) await safeAddIceCandidate(state.pc, signal.candidate);
        else state.pendingCandidates.push(signal.candidate);
      }
    }
  } catch (e) {
    if (S.call === state) console.warn('Call signaling check failed:', e.message);
  } finally { state.polling = false; }
}
async function finishCall(notifyPeer, reason) {
  stopCallSounds();
  const state = S.call;
  if (!state) return;
  S.call = null;
  clearInterval(state.timer);
  try { state.pc?.close(); } catch {}
  for (const track of state.stream?.getTracks() || []) track.stop();
  if (document.fullscreenElement === state.overlay && document.exitFullscreen) {
    try { await document.exitFullscreen(); } catch {}
  }
  state.overlay?.remove();
  try {
    if (state.previousAudioSessionType !== undefined && navigator.audioSession) {
      navigator.audioSession.type = state.previousAudioSessionType;
    }
  } catch {}
  if (reason) toast(reason);
  if (S.view !== 'chats') openView('chats');
  if (notifyPeer) {
    try { await api(`/calls/${state.id}/end`, { json: {} }); }
    catch (e) { toast('Call ended locally, but the other participant may not see it yet: ' + e.message); }
  }
}
async function answerCallFromNotification(callId) {
  if (S.call) return;
  try {
    const { call } = await api('/calls/incoming');
    if (!call || call.id !== callId) {
      if (S.activeCallPrompt === callId) dismissIncomingCallPrompt();
      toast('This call has already ended or expired.');
      return;
    }
    dismissIncomingCallPrompt();
    await clearCallNotification(callId);
    await api(`/calls/${call.id}/accept`, { json: {} });
    await startCallSession(call.id, call.caller?.name || 'Komal user', call.video, false, call.caller);
  } catch (e) {
    toast('Could not answer call: ' + e.message);
    checkIncomingCall();
  }
}
async function checkIncomingCall() {
  if (S.call) return;
  try {
    const { call } = await api('/calls/incoming');
    if (!call || S.call) {
      if (S.activeCallPrompt) {
        dismissIncomingCallPrompt();
        toast('Call was cancelled');
      }
      return;
    }
    if (S.activeCallPrompt === call.id) return;
    if (S.activeCallPrompt && S.activeCallPrompt !== call.id) {
      dismissIncomingCallPrompt();
    }
    S.activeCallPrompt = call.id;
    showDefaultCallAlert(call);
    let ov;
    const dismiss = () => {
      const callId = S.activeCallPrompt;
      stopCallSounds();
      clearTimeout(S.callPromptTimer);
      S.callPromptTimer = null; S.callPromptOverlay = null; S.activeCallPrompt = null;
      ov?.remove();
      if (callId) clearCallNotification(callId);
    };
    ov = modal(h('div', {}, h('h3', {}, `${call.video ? 'Video' : 'Voice'} call from ${call.caller?.name || 'a Komal user'}`),
      h('p', {}, 'Answer using your microphone' + (call.video ? ' and camera.' : '.')),
      h('p', { class: 'form-note' }, 'Unanswered calls end after 30 seconds.'),
      h('button', { class: 'btn', type: 'button', onclick: async () => {
        await answerCallFromNotification(call.id);
      } }, 'Answer'),
      h('button', { class: 'btn danger', type: 'button', onclick: async () => {
        dismiss();
        try { await api(`/calls/${call.id}/end`, { json: {} }); } catch (e) { toast(e.message); }
      } }, 'Decline')));
    S.callPromptOverlay = ov;
    S.callPromptTimer = setTimeout(async () => {
      dismiss();
      try { await api(`/calls/${call.id}/end`, { json: {} }); }
      catch (e) { toast('Call timed out, but could not update call history: ' + e.message); }
    }, Math.max(0, call.expires - Date.now() + 100));
    ov.addEventListener('click', (event) => { if (event.target === ov) dismiss(); });
  } catch (e) { console.warn('Could not check incoming calls:', e.message); }
}
async function clearCallNotification(callId) {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const notifications = await registration?.getNotifications({ tag: `call-${callId}` });
    notifications?.forEach((notification) => notification.close());
  } catch (error) {
    console.warn('Could not clear incoming call notification:', error.message);
  }
}
function dismissIncomingCallPrompt() {
  const callId = S.activeCallPrompt;
  stopCallSounds();
  clearTimeout(S.callPromptTimer);
  S.callPromptTimer = null; S.activeCallPrompt = null;
  S.callPromptOverlay?.remove(); S.callPromptOverlay = null;
  if (callId) clearCallNotification(callId);
}

let actx;
function beep() {
  try {
    if (document.visibilityState !== 'visible') return;
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const play = () => {
      if (actx.state !== 'running') return;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.04;
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.09);
    };
    if (actx.state === 'suspended') actx.resume().then(play).catch((error) => console.warn('Notification tone could not play:', error.message));
    else play();
  } catch (error) { console.warn('Notification tone is unavailable:', error.message); }
}
async function notify(c, m) {
  if (S.pushOn || !('Notification' in window) || Notification.permission !== 'granted' || document.visibilityState === 'visible') return;
  const title = 'Komal';
  const body = '🔒 New encrypted message';
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) reg.showNotification(title, { body, icon: '/icons/icon-192.png', tag: 'c' + c.id, renotify: true, silent: false, vibrate: [120, 60, 120], data: { conv: c.id } });
    else new Notification(title, { body, icon: '/icons/icon-192.png', tag: 'c' + c.id, renotify: true, silent: false });
  } catch (error) { console.warn('Could not show message notification:', error.message); }
}
function b64ToU8(s) {
  const p = '='.repeat((4 - (s.length % 4)) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...b].map((ch) => ch.charCodeAt(0)));
}
async function setupPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) { const { key } = await api('/push/key'); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(key) }); }
    await api('/push/subscribe', { json: sub.toJSON() });
    S.pushOn = true;
  } catch (e) { console.warn('push setup failed', e); }
}
function registerSW() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return Promise.resolve(null);
  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker.register('/sw.js?v=24', { updateViaCache: 'none' }).then((reg) => {
      navigator.serviceWorker.addEventListener('message', (e) => {
        if (e.data && e.data.t === 'open-admin' && ['ads', 'verification'].includes(e.data.admin) && S.me?.verified) openView('settings');
        if (e.data && e.data.t === 'admin-notice' && ['ads', 'verification'].includes(e.data.admin) && S.me?.verified) {
          toast(e.data.body || (e.data.admin === 'verification' ? 'New verification request received.' : 'New advertising request received.'));
          if (S.view === 'settings') renderSettingsView();
        }
        if (e.data && (e.data.t === 'verification-approved' || e.data.t === 'verification-update')) {
          api('/me').then(({ me }) => {
            S.me = me;
            els.brandTitle.replaceChildren(firstName(me), verifiedBadge(me));
            if (S.view === 'settings') renderSettingsView();
            toast(e.data.body || (e.data.approved === false
              ? 'Your verification request was not approved.'
              : 'Your verification badge has been approved.'));
          }).catch((error) => console.warn('Could not refresh verification status:', error.message));
        }
        if (e.data && e.data.t === 'call-ended') {
          if (S.call?.id === e.data.call) finishCall(false, 'Call ended');
          if (S.activeCallPrompt === e.data.call) {
            dismissIncomingCallPrompt();
          }
        }
        if (e.data && e.data.t === 'missed-call') {
          if (S.activeCallPrompt === e.data.call) {
            dismissIncomingCallPrompt();
          }
          toast(e.data.body || 'You missed a Komal call.');
          if (S.view === 'calls') renderCallsView();
        }
        if (e.data && e.data.t === 'open-calls') openView('calls');
        if (e.data && e.data.t === 'open-settings') openView('settings');
        if (e.data && e.data.t === 'open-statuses') openView('statuses');
        if (e.data && e.data.t === 'status-like') {
          toast(e.data.body || 'Someone liked your status.');
          if (S.view === 'statuses') loadStatuses(true);
        }
        if (e.data && e.data.t === 'open' && S.convs.has(e.data.conv)) openConv(e.data.conv);
        if (e.data && e.data.t === 'incoming-call') checkIncomingCall();
        if (e.data && e.data.t === 'answer-call' && e.data.call) {
          answerCallFromNotification(e.data.call);
        }
      });
      return reg;
    }).catch((e) => {
      swRegistrationPromise = null;
      console.warn('SW failed', e);
      return null;
    });
  }
  return swRegistrationPromise;
}

function modal(content) {
  const ov = h('div', { class: 'overlay', onclick: (e) => { if (e.target === ov) ov.remove(); } }, h('div', { class: 'modal' }, content));
  document.body.append(ov); return ov;
}
const STATUS_BACKGROUNDS = ['forest', 'sunset', 'ocean', 'berry', 'gold'];
function statusGroups() {
  const grouped = new Map();
  for (const status of S.statuses) {
    const userId = status.is_ad ? -Number(status.ad_request_id || status.id) : status.user_id;
    if (!grouped.has(userId)) grouped.set(userId, []);
    grouped.get(userId).push(status);
  }
  return [...grouped.entries()].map(([userId, statuses]) => ({
    userId, statuses: statuses.sort((a, b) => a.created - b.created),
    latest: Math.max(...statuses.map((status) => status.created)),
  })).sort((a, b) => b.latest - a.latest);
}
async function loadStatuses(force = false) {
  if (!S.me || (!force && Date.now() - S.statusesCheckedAt < 30000)) return;
  S.statusesCheckedAt = Date.now();
  try {
    const { statuses } = await api('/statuses');
    S.statuses = statuses;
    S.statusUnread = new Set(statuses.filter((status) => status.user_id !== S.me.id && !status.viewedByMe).map((status) => status.user_id)).size;
    renderNav();
    if (S.view === 'statuses') renderStatusesView();
  } catch (error) {
    S.statusesCheckedAt = 0;
    if (S.view === 'statuses') {
      els.viewPanel.replaceChildren(viewHeading('Updates', 'Statuses disappear after 24 hours.'), h('p', { class: 'err' }, error.message));
    } else console.warn('Could not refresh statuses:', error.message);
  }
}
function openStatuses() { openView('statuses'); }
function viewHeading(title, subtitle, action) {
  return h('header', { class: 'view-heading' },
    h('div', {}, h('h1', {}, title), h('p', {}, subtitle)),
    action || null);
}
function renderStatusesView() {
  if (S.view !== 'statuses') return;
  const groups = statusGroups();
  const own = groups.find((group) => group.userId === S.me.id);
  const otherGroups = groups.filter((group) => group.userId !== S.me.id);
  const myStatus = h('button', { class: 'update-row', type: 'button', onclick: () => own ? openStatusStory(S.me.id) : openStatusOptions() },
    h('div', { class: 'status-avatar-wrap' + (own ? ' has-status' : '') }, avatar(S.me, 'lg'),
      h('span', { class: 'status-add-mark' }, '+')),
    h('span', { class: 'update-row-info' }, h('b', {}, 'My status'),
      h('small', {}, own ? `${own.statuses.length} update${own.statuses.length === 1 ? '' : 's'} · Tap to view` : 'Tap to add a status')));
  const recent = otherGroups.length
    ? otherGroups.map((group) => {
      const user = group.statuses[group.statuses.length - 1].user || { id: group.userId, name: 'Komal user' };
      const unread = group.statuses.some((status) => !status.viewedByMe);
      return h('button', { class: 'update-row', type: 'button', onclick: () => openStatusStory(group.userId) },
        h('div', { class: 'status-avatar-wrap has-status' + (unread ? ' unread' : '') }, avatar(user, 'lg')),
        h('span', { class: 'update-row-info' }, h('b', {}, user.name, verifiedBadge(user)),
          h('small', {}, `${listTime(group.latest)} · ${group.statuses.length} update${group.statuses.length === 1 ? '' : 's'}`)),
        unread && h('span', { class: 'update-unread' }, 'New'));
    })
    : [h('p', { class: 'empty-list' }, 'When your friends share updates, you will see them here.')];
  const poster = h('article', { class: 'advertise-card' },
    h('img', { src: '/ads/advertise-komal.svg', alt: 'Advertise your business on Komal, from $2 per month' }),
    h('div', { class: 'advertise-copy' }, h('b', {}, 'Advertise here'),
      h('span', {}, 'Reach people on Komal from $2/month.'),
      h('button', { class: 'btn', type: 'button', onclick: openAdRequest }, 'Create an ad request')));
  const subtitle = S.statusUnread === 1 ? '1 person has a new update' :
    S.statusUnread ? `${S.statusUnread} people have new updates` : 'Share a photo, video, or thought.';
  els.viewPanel.replaceChildren(
    viewHeading('Updates', subtitle,
      h('button', { class: 'btn add-update', type: 'button', onclick: openStatusOptions }, 'Add status')),
    h('section', { class: 'view-section' }, h('h2', {}, 'Your status'), myStatus),
    h('section', { class: 'view-section' }, h('h2', {}, 'Recent updates'), ...recent),
    h('section', { class: 'view-section' }, h('h2', {}, 'For your business'), poster));
  renderNav();
}
function openStatusOptions() {
  const gallery = h('input', { type: 'file', accept: 'image/*,video/mp4,video/webm,video/quicktime', class: 'hidden' });
  const camera = h('input', { type: 'file', accept: 'image/*,video/mp4,video/webm,video/quicktime', capture: 'environment', class: 'hidden' });
  const music = h('input', { type: 'file', accept: 'audio/*', class: 'hidden' });
  const layout = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'hidden' });
  let ov;
  const choose = (input, handler) => {
    input.addEventListener('change', () => {
      const files = [...input.files];
      ov.remove();
      if (files.length) handler(files);
    }, { once: true });
    input.click();
  };
  ov = modal(h('div', { class: 'status-add-sheet' }, h('h3', {}, 'Add status'),
    h('p', { class: 'form-note status-size-note' }, 'Status photos, videos, and audio can be up to 10 MB. Videos can be up to 45 seconds.'),
    h('button', { class: 'status-tool', type: 'button', onclick: () => { ov.remove(); openStatusTextEditor(); } },
      h('span', { class: 'status-tool-icon text-tool' }, 'T'), h('b', {}, 'Text status'), h('small', {}, 'Share a thought on a color background')),
    h('button', { class: 'status-tool', type: 'button', onclick: () => choose(music, (files) => openStatusMediaEditor(files[0])) },
      h('span', { class: 'status-tool-icon music-tool' }, '♫'), h('b', {}, 'Music or audio'), h('small', {}, 'Share an audio track with a caption')),
    h('button', { class: 'status-tool', type: 'button', onclick: () => choose(layout, createStatusLayout) },
      h('span', { class: 'status-tool-icon layout-tool' }, '▦'), h('b', {}, 'Layout'), h('small', {}, 'Make a collage from 2 to 4 photos')),
    h('button', { class: 'status-tool', type: 'button', onclick: () => { ov.remove(); openVoiceStatusEditor(); } },
      h('span', { class: 'status-tool-icon voice-tool' }, 'REC'), h('b', {}, 'Voice status'), h('small', {}, 'Record a voice note up to 60 seconds')),
    h('button', { class: 'status-tool', type: 'button', onclick: () => choose(gallery, (files) => openStatusMediaEditor(files[0])) },
      h('span', { class: 'status-tool-icon photo-tool' }, svg(ICON.updates)), h('b', {}, 'Choose from gallery'), h('small', {}, 'Select a photo or video from your device')),
    h('button', { class: 'status-tool', type: 'button', onclick: () => choose(camera, (files) => openStatusMediaEditor(files[0])) },
      h('span', { class: 'status-tool-icon camera-tool' }, 'CAM'), h('b', {}, 'Take a photo'), h('small', {}, 'Use your device camera'))));
  ov.querySelector('.modal').append(gallery, camera, music, layout);
}
function openStatusTextEditor() {
  let background = 'forest';
  const text = h('textarea', { class: 'status-text-input', maxlength: 500, placeholder: 'Type a status...' });
  const canvas = h('div', { class: 'status-text-canvas forest' }, text);
  const error = h('div', { class: 'err' });
  const palette = h('div', { class: 'status-palette' }, STATUS_BACKGROUNDS.map((name) =>
    h('button', { class: 'palette-dot ' + name, type: 'button', title: name, 'aria-label': name, onclick: () => {
      background = name;
      canvas.className = 'status-text-canvas ' + background;
      palette.querySelectorAll('button').forEach((button) => button.classList.toggle('selected', button.classList.contains(name)));
    } })));
  palette.firstChild.classList.add('selected');
  const close = h('button', { class: 'editor-close', type: 'button', 'aria-label': 'Close', onclick: () => editor.remove() }, '×');
  const post = h('button', { class: 'status-post', type: 'button', onclick: async () => {
    if (!text.value.trim()) { error.textContent = 'Write something for your status'; return; }
    post.disabled = true; error.textContent = '';
    try {
      await api('/statuses', { json: { kind: 'text', body: text.value.trim(), background } });
      editor.remove(); toast('Status shared for 24 hours.'); await loadStatuses(true);
    } catch (e) { error.textContent = e.message; post.disabled = false; }
  } }, 'Share');
  const editor = h('div', { class: 'status-editor' }, close, canvas, h('div', { class: 'status-editor-bottom' }, palette, error, post));
  document.body.append(editor); text.focus();
}
function openStatusMediaEditor(file) {
  if (file.size > MAX_UPLOAD_BYTES) return toast('Status media must be 10 MB or smaller');
  const kind = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : '';
  if (!kind) return toast('Choose a photo, video, or audio track');
  if (kind === 'video') {
    return openVideoEditor(file, {
      title: 'Share status video',
      caption: true,
      maxSeconds: MAX_STATUS_VIDEO_SECONDS,
      onSend: async (uploadFile, captionText, duration) => {
        const { media } = await uploadMedia(uploadFile, uploadFile.name);
        await api('/statuses', { json: { kind: 'video', media, body: captionText, duration } });
        toast('Status shared for 24 hours.'); await loadStatuses(true);
      },
    });
  }
  const url = URL.createObjectURL(file);
  const caption = h('textarea', { class: 'status-caption', maxlength: 500, rows: 2, placeholder: 'Add a caption...' });
  const error = h('div', { class: 'err' });
  const preview = kind === 'image'
    ? h('img', { class: 'status-preview-media', src: url, alt: 'Status preview' })
    : kind === 'video'
      ? h('video', { class: 'status-preview-media', src: url, controls: true, playsinline: true })
      : h('audio', { class: 'status-audio-preview', src: url, controls: true });
  let editor;
  const close = () => { URL.revokeObjectURL(url); editor.remove(); };
  const post = h('button', { class: 'status-post', type: 'button', onclick: async () => {
    post.disabled = true; error.textContent = '';
    try {
      let uploadFile = file;
      let uploadName = file.name;
      if (kind === 'image') {
        const shrunk = await shrink(file, 1920, 0.86, false);
        if (shrunk.blob.size > MAX_UPLOAD_BYTES) throw new Error('Optimized status photos must be 10 MB or smaller');
        uploadFile = shrunk.blob; uploadName = 'status.jpg';
      }
      const { media } = await uploadMedia(uploadFile, uploadName);
      await api('/statuses', { json: { kind, media, body: caption.value.trim() } });
      close(); toast('Status shared for 24 hours.'); await loadStatuses(true);
    } catch (e) { error.textContent = e.message; post.disabled = false; }
  } }, 'Share');
  editor = h('div', { class: 'status-editor media-status-editor' + (kind === 'audio' ? ' audio-status-editor' : '') },
    h('button', { class: 'editor-close', type: 'button', 'aria-label': 'Close', onclick: close }, '×'),
    h('div', { class: 'status-preview-stage' }, preview),
    h('div', { class: 'status-editor-bottom' }, caption, error, post));
  document.body.append(editor); caption.focus();
}
async function createStatusLayout(files) {
  const images = files.filter((file) => file.type.startsWith('image/')).slice(0, 4);
  if (images.length < 2) return toast('Choose at least two photos for a layout.');
  const bitmaps = [];
  try {
    for (const file of images) bitmaps.push(await decodeImage(file));
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1920;
    const context = canvas.getContext('2d');
    context.fillStyle = '#07120f'; context.fillRect(0, 0, canvas.width, canvas.height);
    const gap = 12, margin = 12, innerWidth = canvas.width - margin * 2, innerHeight = canvas.height - margin * 2;
    const cells = images.length === 2
      ? [[margin, margin, innerWidth, (innerHeight - gap) / 2], [margin, margin + (innerHeight + gap) / 2, innerWidth, (innerHeight - gap) / 2]]
      : images.length === 3
        ? [[margin, margin, (innerWidth - gap) / 2, (innerHeight - gap) / 2],
          [margin + (innerWidth + gap) / 2, margin, (innerWidth - gap) / 2, (innerHeight - gap) / 2],
          [margin, margin + (innerHeight + gap) / 2, innerWidth, (innerHeight - gap) / 2]]
        : [[margin, margin, (innerWidth - gap) / 2, (innerHeight - gap) / 2],
          [margin + (innerWidth + gap) / 2, margin, (innerWidth - gap) / 2, (innerHeight - gap) / 2],
          [margin, margin + (innerHeight + gap) / 2, (innerWidth - gap) / 2, (innerHeight - gap) / 2],
          [margin + (innerWidth + gap) / 2, margin + (innerHeight + gap) / 2, (innerWidth - gap) / 2, (innerHeight - gap) / 2]];
    bitmaps.forEach((bitmap, index) => {
      const [x, y, width, height] = cells[index];
      const scale = Math.max(width / bitmap.width, height / bitmap.height);
      const sourceWidth = width / scale, sourceHeight = height / scale;
      context.drawImage(bitmap.source, (bitmap.width - sourceWidth) / 2, (bitmap.height - sourceHeight) / 2,
        sourceWidth, sourceHeight, x, y, width, height);
    });
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    if (!blob) throw new Error('Could not create the photo layout');
    openStatusMediaEditor(new File([blob], 'status-layout.jpg', { type: 'image/jpeg' }));
  } catch (error) { toast('Could not make that photo layout: ' + error.message); }
  finally {
    bitmaps.forEach((bitmap) => bitmap.close());
  }
}
function openVoiceStatusEditor() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    return toast('Voice status recording is not supported in this browser.');
  }
  let recorder = null, stream = null, recording = null, recordingUrl = null, maxTimer = null, closing = false;
  const caption = h('textarea', { class: 'status-caption', maxlength: 500, rows: 2, placeholder: 'Add a caption...' });
  const statusText = h('p', { class: 'voice-status-hint' }, 'Record a voice status, up to 60 seconds.');
  const preview = h('audio', { class: 'status-audio-preview hidden', controls: true });
  const error = h('div', { class: 'err' });
  const start = h('button', { class: 'voice-record-button', type: 'button', onclick: async () => {
    error.textContent = '';
    recording = null; post.disabled = true;
    if (recordingUrl) { URL.revokeObjectURL(recordingUrl); recordingUrl = null; }
    preview.pause(); preview.removeAttribute('src'); preview.classList.add('hidden');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const options = MediaRecorder.isTypeSupported?.('audio/webm;codecs=opus')
        ? { mimeType: 'audio/webm;codecs=opus' }
        : MediaRecorder.isTypeSupported?.('audio/mp4') ? { mimeType: 'audio/mp4' } : undefined;
      recorder = options ? new MediaRecorder(stream, options) : new MediaRecorder(stream);
      const chunks = [];
      recorder.addEventListener('dataavailable', (event) => { if (event.data.size) chunks.push(event.data); });
      recorder.addEventListener('stop', () => {
        stream?.getTracks().forEach((track) => track.stop());
        stream = null;
        start.disabled = false; stop.classList.add('hidden');
        if (closing) return;
        const type = (recorder.mimeType || chunks[0]?.type || 'audio/webm').split(';')[0];
        recording = new Blob(chunks, { type });
        if (!recording.size || recording.size > MAX_UPLOAD_BYTES) {
          error.textContent = recording.size ? 'Recording is over the 10 MB limit. Please record a shorter note.' : 'No audio was recorded.';
          return;
        }
        if (recordingUrl) URL.revokeObjectURL(recordingUrl);
        recordingUrl = URL.createObjectURL(recording);
        preview.src = recordingUrl; preview.classList.remove('hidden');
        statusText.textContent = 'Listen to your recording or record it again.';
        post.disabled = false;
        start.textContent = 'Record again';
      });
      recorder.start();
      start.disabled = true; stop.classList.remove('hidden');
      statusText.textContent = 'Recording...';
      maxTimer = setTimeout(() => { if (recorder?.state === 'recording') recorder.stop(); }, 60000);
    } catch (e) {
      error.textContent = e.name === 'NotAllowedError' ? 'Allow microphone access to record a voice status.' : e.message;
      stream?.getTracks().forEach((track) => track.stop()); stream = null;
      start.disabled = false;
    }
  } }, 'Record');
  const stop = h('button', { class: 'btn ghost hidden', type: 'button', onclick: () => {
    clearTimeout(maxTimer);
    if (recorder?.state === 'recording') recorder.stop();
    start.disabled = false; stop.classList.add('hidden');
  } }, 'Stop');
  const close = () => {
    closing = true;
    clearTimeout(maxTimer);
    if (recorder?.state === 'recording') recorder.stop();
    stream?.getTracks().forEach((track) => track.stop());
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    editor.remove();
  };
  const post = h('button', { class: 'status-post', type: 'button', disabled: true, onclick: async () => {
    if (!recording) return;
    post.disabled = true; error.textContent = '';
    try {
      const extension = recording.type.includes('mp4') ? 'm4a' : 'webm';
      const { media } = await uploadMedia(recording, `voice-status.${extension}`);
      await api('/statuses', { json: { kind: 'audio', media, body: caption.value.trim() } });
      close(); toast('Voice status shared for 24 hours.'); await loadStatuses(true);
    } catch (e) { error.textContent = e.message; post.disabled = false; }
  } }, 'Share voice status');
  const editor = h('div', { class: 'status-editor voice-status-editor' },
    h('button', { class: 'editor-close', type: 'button', 'aria-label': 'Close', onclick: close }, '×'),
    h('div', { class: 'voice-status-content' }, h('div', { class: 'voice-mic-icon' }, 'REC'),
      statusText, preview, h('div', { class: 'voice-status-actions' }, start, stop)),
    h('div', { class: 'status-editor-bottom' }, caption, error, post));
  document.body.append(editor); caption.focus();
}
function openStatusStory(userId) {
  let groups = statusGroups();
  let groupIndex = groups.findIndex((group) => group.userId === userId);
  if (groupIndex < 0) return toast('No active status updates from this person.');
  let itemIndex = 0;
  let timer;
  let touchStart = null;
  let closed = false;
  let personalStatusesSeen = 0;
  const viewer = h('div', { class: 'status-viewer', role: 'dialog', 'aria-label': 'Status updates' });
  const close = () => {
    if (closed) return;
    closed = true; clearTimeout(timer);
    document.removeEventListener('keydown', onKey);
    viewer.remove();
    if (S.view === 'statuses') renderStatusesView();
  };
  const next = () => {
    const group = groups[groupIndex];
    const current = group?.statuses[itemIndex];
    if (current && !current.is_ad) personalStatusesSeen++;
    if (personalStatusesSeen > 0 && personalStatusesSeen % 2 === 0) {
      const adIndex = groups.findIndex((item) => item.statuses[0]?.is_ad);
      if (adIndex >= 0) { groupIndex = adIndex; itemIndex = 0; personalStatusesSeen = 0; render(); return; }
    }
    if (itemIndex + 1 < group.statuses.length) itemIndex++;
    else if (groupIndex + 1 < groups.length) { groupIndex++; itemIndex = 0; }
    else return close();
    render();
  };
  const previous = () => {
    if (itemIndex > 0) itemIndex--;
    else if (groupIndex > 0) { groupIndex--; itemIndex = groups[groupIndex].statuses.length - 1; }
    else return;
    render();
  };
  const onKey = (event) => {
    if (event.key === 'Escape') close();
    else if (event.key === 'ArrowRight') next();
    else if (event.key === 'ArrowLeft') previous();
  };
  viewer.addEventListener('touchstart', (event) => { if (event.touches.length === 1) touchStart = event.touches[0].clientX; }, { passive: true });
  viewer.addEventListener('touchend', (event) => {
    if (touchStart === null || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - touchStart; touchStart = null;
    if (Math.abs(dx) > 60) dx < 0 ? next() : previous();
  }, { passive: true });
  document.addEventListener('keydown', onKey);
  document.body.append(viewer);
  const render = () => {
    clearTimeout(timer);
    groups = statusGroups();
    if (!groups[groupIndex] || !groups[groupIndex].statuses[itemIndex]) return close();
    const group = groups[groupIndex];
    const status = group.statuses[itemIndex];
    const user = status.user || { id: group.userId, name: 'Komal user' };
    const duration = status.is_ad
      ? 10000
      : status.kind === 'video'
      ? Math.min(MAX_STATUS_VIDEO_SECONDS, Number(status.duration) || MAX_STATUS_VIDEO_SECONDS) * 1000
      : status.kind === 'audio' ? 60000 : 6000;
    const progress = h('div', { class: 'story-progress' }, group.statuses.map((item, index) =>
      h('span', { class: index < itemIndex ? 'done' : index === itemIndex ? 'current' : '' },
        index === itemIndex ? h('i', { style: `animation-duration:${duration}ms` }) : null)));
    const media = status.kind === 'image'
      ? h('img', { class: 'story-media', src: '/media/' + encodeURIComponent(status.media), alt: 'Status photo', loading: 'eager', decoding: 'async', fetchpriority: 'high' })
      : status.kind === 'video'
        ? h('video', {
          class: 'story-media', src: '/media/' + encodeURIComponent(status.media),
          autoplay: true, muted: true, controls: true, playsinline: true, preload: 'auto',
          onended: next,
          onpause: () => { const bar = progress.querySelector('.current i'); if (bar) bar.style.animationPlayState = 'paused'; },
          onplay: () => { const bar = progress.querySelector('.current i'); if (bar) bar.style.animationPlayState = 'running'; },
        })
        : status.kind === 'audio'
          ? h('div', { class: 'story-audio' }, h('div', { class: 'voice-mic-icon' }, '♫'),
            h('b', {}, status.user?.name || 'Audio status'),
            h('audio', { src: '/media/' + encodeURIComponent(status.media), controls: true, autoplay: true, onended: next }))
          : h('div', { class: 'story-text ' + (status.background || 'forest') }, status.body || '');
    const caption = status.kind !== 'text' && status.body && status.body !== 'null'
      ? h('div', { class: 'story-caption' }, status.body) : null;
    const closeButton = h('button', { type: 'button', 'aria-label': 'Close status', onclick: close }, '×');
    const canDelete = status.user_id === S.me.id && !status.is_ad;
    const deleteButton = canDelete && h('button', {
      type: 'button', class: 'story-delete', 'aria-label': 'Delete my status',
      onclick: async () => {
        if (!confirm('Delete this status update?')) return;
        try {
          await api(`/statuses/${status.id}`, { method: 'DELETE' });
          S.statuses = S.statuses.filter((item) => item.id !== status.id);
          close(); await loadStatuses(true); toast('Status deleted.');
        } catch (error) { toast('Could not delete status: ' + error.message); }
      },
    }, 'Delete');
    const header = h('header', { class: 'story-header' }, avatar(status.is_ad ? user : user, 'sm'),
      h('span', {}, h('b', {}, status.is_ad ? (user.name || 'Komal') : (user.name || 'Komal'), verifiedBadge(status.is_ad ? null : user)), h('small', {}, status.is_ad ? 'Sponsored · Komal Ads' : new Date(status.created).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))),
      deleteButton, closeButton);
    const likeCount = h('small', { class: 'story-like-count' }, `${status.likeCount || 0} like${status.likeCount === 1 ? '' : 's'}`);
    const actions = status.user_id !== S.me.id
      ? h('div', { class: 'story-actions' },
        h('button', { class: 'story-like' + (status.likedByMe ? ' liked' : ''), type: 'button', onclick: async (event) => {
          const button = event.currentTarget;
          button.disabled = true;
          try {
            const result = await api(`/statuses/${status.id}/like`, {
              method: status.likedByMe ? 'DELETE' : 'POST',
            });
            status.likedByMe = result.liked;
            status.likeCount = result.likeCount;
            button.classList.toggle('liked', result.liked);
            button.textContent = result.liked ? 'Liked' : 'Like status';
            likeCount.textContent = `${result.likeCount} like${result.likeCount === 1 ? '' : 's'}`;
          } catch (error) { toast('Could not update status like: ' + error.message); }
          finally { button.disabled = false; }
        } }, status.likedByMe ? 'Liked' : 'Like status'),
        likeCount)
      : null;
    const adSkip = status.is_ad
      ? h('button', { type: 'button', class: 'story-ad-skip', onclick: next }, 'Skip ad')
      : null;
    viewer.replaceChildren(
      h('div', { class: 'story-progress-wrap' }, progress),
      header,
      h('div', { class: 'story-stage', onclick: (event) => {
        if (event.target.closest('button,video')) return;
        if (event.clientX > innerWidth / 2) next(); else previous();
      } }, media, caption),
      adSkip,
      actions);
    if (!status.viewedByMe && status.user_id !== S.me.id) {
      S.statuses = S.statuses.map((item) => item.id === status.id ? { ...item, viewedByMe: true } : item);
      status.viewedByMe = true;
      S.statusUnread = new Set(S.statuses.filter((item) => item.user_id !== S.me.id && !item.viewedByMe).map((item) => item.user_id)).size;
      renderNav();
      api(`/statuses/${status.id}/view`, { json: {} }).catch((error) => {
        S.statuses = S.statuses.map((item) => item.id === status.id ? { ...item, viewedByMe: false } : item);
        S.statusUnread = new Set(S.statuses.filter((item) => item.user_id !== S.me.id && !item.viewedByMe).map((item) => item.user_id)).size;
        renderNav();
        toast('Could not save status view: ' + error.message);
      });
    }
    if (status.is_ad) timer = setTimeout(next, duration);
    else if (status.kind !== 'audio' && status.kind !== 'video') timer = setTimeout(next, duration);
  };
  render();
}
function openPesaPalPayment(convId) {
  const error = h('div', { class: 'err' });
  const choicePanel = h('div', { class: 'payment-choice' },
    h('h3', {}, 'Pay Komal with PesaPal'),
    h('p', {}, 'PesaPal payments are collected into the Komal merchant account, not transferred to the person in this chat.'),
    h('button', { class: 'btn', type: 'button', onclick: () => renderPaymentForm(false) }, 'Continue to PesaPal'),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => renderPaymentForm(true) }, 'Send a PesaPal prompt'),
    error);
  const overlay = modal(choicePanel);
  const renderPaymentForm = (isPrompt) => {
    error.textContent = '';
    const name = h('input', { type: 'text', maxlength: 80, autocomplete: 'name', value: isPrompt ? '' : S.me.name, required: true });
    const phone = h('input', { type: 'tel', maxlength: 30, autocomplete: 'tel', value: isPrompt ? '' : S.me.phone, placeholder: '+254 712 345 678', required: true });
    const email = h('input', { type: 'email', maxlength: 120, autocomplete: 'email', value: isPrompt ? '' : (S.me.email || ''), placeholder: 'you@example.com', required: true });
    const amount = h('input', { type: 'number', min: '0.01', max: '10000000', step: '0.01', inputmode: 'decimal', required: true });
    const submit = h('button', { class: 'btn', type: 'submit' }, isPrompt ? 'Send PesaPal prompt' : 'Continue to PesaPal');
    const form = h('form', { onsubmit: async (event) => {
      event.preventDefault();
      error.textContent = '';
      submit.disabled = true;
      try {
        const { redirectUrl } = await api('/payments/pesapal/order', {
          json: { name: name.value.trim(), phone: phone.value.trim(), email: email.value.trim(), amount: amount.value },
        });
        const checkout = new URL(redirectUrl);
        if (checkout.protocol !== 'https:' ||
            !(checkout.hostname === 'pesapal.com' || checkout.hostname.endsWith('.pesapal.com'))) {
          throw new Error('PesaPal returned an invalid checkout link.');
        }
        location.assign(checkout.toString());
      } catch (requestError) {
        error.textContent = requestError.message;
        submit.disabled = false;
      }
    } },
      h('h3', {}, isPrompt ? 'Send a payment prompt' : 'Pay Komal with PesaPal'),
      h('p', {}, isPrompt
        ? 'Enter the payer’s details. PesaPal will open its payment request; available methods and any phone prompt depend on your PesaPal account.'
        : 'Enter the payer details and amount to continue to PesaPal.'),
      h('p', { class: 'form-note' }, `Payment goes to the Komal merchant account. Currency: KES. Chat recipient: ${convTitle(S.convs.get(convId))}.`),
      h('label', { class: 'field' }, h('span', {}, 'Full name'), name),
      h('label', { class: 'field' }, h('span', {}, 'Phone number'), phone),
      h('label', { class: 'field' }, h('span', {}, 'Email address'), email),
      h('label', { class: 'field' }, h('span', {}, 'Amount (KES)'), amount),
      error, submit,
      h('button', { class: 'btn ghost', type: 'button', onclick: () => overlay.replaceChildren(h('div', { class: 'modal' }, choicePanel)) }, 'Back'));
    overlay.replaceChildren(h('div', { class: 'modal' }, form));
    name.focus();
  };
}
function openMpesaUssd(convId) {
  const conv = S.convs.get(convId);
  if (!conv || conv.type !== 'direct') {
    toast('M-PESA payments are available from one-to-one chats.');
    return;
  }
  const recipient = peer(conv);
  if (recipient.id === S.me.id || !recipient.phone) {
    toast('Could not find this chat contact’s phone number.');
    return;
  }
  toast(`Opening M-PESA. Select Send Money, enter ${recipient.phone} and the amount, then confirm on your phone.`);
  location.href = `tel:${encodeURIComponent('*334#')}`;
}
async function pickDeviceContact() {
  if (!navigator.contacts || typeof navigator.contacts.select !== 'function') return { unsupported: true };
  try {
    const [contact] = await navigator.contacts.select(['name', 'tel'], { multiple: false });
    if (!contact) return { contact: null };
    const name = Array.isArray(contact.name) ? contact.name[0] : contact.name;
    const phone = Array.isArray(contact.tel) ? contact.tel[0] : contact.tel;
    if (!name || !phone) throw new Error('That contact needs a name and phone number');
    return { contact: { name: String(name).slice(0, 80), phone: String(phone) } };
  } catch (error) {
    if (error.name === 'AbortError') return { contact: null };
    throw error;
  }
}
function openManualContactModal(title, onChoose) {
  const name = h('input', { type: 'text', maxlength: 80, placeholder: 'Contact name', required: true });
  const phone = h('input', { type: 'tel', maxlength: 24, placeholder: '+254 712 345 678', required: true });
  const error = h('div', { class: 'err' });
  let ov;
  ov = modal(h('form', { onsubmit: async (event) => {
    event.preventDefault(); error.textContent = '';
    try {
      await onChoose({ name: name.value.trim(), phone: phone.value.trim() });
      ov.remove();
    } catch (e) { error.textContent = e.message; }
  } }, h('h3', {}, title),
  h('label', { class: 'field' }, h('span', {}, 'Name'), name),
  h('label', { class: 'field' }, h('span', {}, 'Phone number'), phone),
  error, h('button', { class: 'btn', type: 'submit' }, 'Continue')));
  name.focus();
}
async function shareContact(convId) {
  try {
    const selection = await pickDeviceContact();
    if (selection.unsupported) {
      openManualContactModal('Share a contact', (contact) => sendContactMessage(convId, contact));
    } else if (selection.contact) await sendContactMessage(convId, selection.contact);
  } catch (error) { toast(error.message); }
}
async function sendContactMessage(convId, contact) {
  const name = String(contact.name || '').trim().slice(0, 80);
  let phone = String(contact.phone || '').replace(/[\s\-().]/g, '');
  if (phone.startsWith('00')) phone = '+' + phone.slice(2);
  if (phone.startsWith('0')) phone = '+254' + phone.slice(1);
  else if (!phone.startsWith('+')) phone = '+' + phone;
  if (!name || !/^\+[1-9]\d{7,14}$/.test(phone)) {
    throw new Error('Choose a contact with a name and valid phone number.');
  }
  const body = await e2eeEncryptForConv(convId, { _type: 'contact', name, phone });
  const { message: rawMessage } = await api('/messages/send', { json: { conv: convId, kind: 'text', body } });
  const message = await e2eeDecryptMsg(rawMessage);
  const messages = S.msgs.get(convId) || [];
  messages.push(message); S.msgs.set(convId, messages);
  const conv = S.convs.get(convId); if (conv) conv.last = message;
  if (S.active === convId) renderMessages(true);
  renderList();
}
async function lookup(phoneVal) {
  const { user } = await api('/users/lookup?phone=' + encodeURIComponent(phoneVal));
  return user;
}
function openNewChat() {
  const search = h('input', { type: 'search', placeholder: 'Friend’s name or phone number', autocomplete: 'off' });
  const out = h('div'); const err = h('div', { class: 'err' });
  let ov;
  const find = async (e) => {
    e && e.preventDefault(); err.textContent = ''; out.replaceChildren();
    try {
      const { users } = await api('/users/search?q=' + encodeURIComponent(search.value.trim()));
      out.replaceChildren(...users.map((u) => h('div', { class: 'found' }, avatar(u), h('div', { class: 'info' },
        h('b', {}, u.id === S.me.id ? u.name + ' (You)' : u.name, verifiedBadge(u)), h('small', {}, u.phone)),
      h('button', { class: 'btn', style: 'width:auto;padding:8px 16px;margin:0', type: 'button', onclick: async () => {
        try {
          const { conv } = await api('/convs/direct', { json: { userId: u.id } });
          S.convs.set(conv.id, conv); ov.remove(); renderList(); openConv(conv.id);
        } catch (x) { err.textContent = x.message; }
      } }, 'Message'))));
      if (!users.length) out.append(h('p', { class: 'form-note' }, 'No Komal users found. Try a different name or phone number.'));
    } catch (x) { err.textContent = x.message; }
  };
  const chooseContact = async () => {
    try {
      const selection = await pickDeviceContact();
      if (selection.unsupported) return toast('Contact picking is not supported here. Enter the phone number manually.');
      if (selection.contact) { search.value = selection.contact.phone; await find(); }
    } catch (error) { toast(error.message); }
  };
  ov = modal(h('form', { onsubmit: find }, h('h3', {}, 'New chat'),
    h('label', { class: 'field' }, h('span', {}, 'Search by name or phone number'), search),
    h('button', { class: 'btn ghost', type: 'button', onclick: chooseContact }, 'Choose from contacts'),
    err, out,
    h('button', { class: 'btn', type: 'submit' }, 'Search friends'),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => { ov.remove(); openNewGroup(); } }, 'Create a group instead')));
  search.focus();
}
function openNewGroup() {
  const members = new Map();
  const name = h('input', { type: 'text', maxlength: 40, placeholder: 'Group name' });
  const search = h('input', { type: 'search', placeholder: 'Search people you chat with' });
  const chips = h('div', { class: 'chips' });
  const people = h('div', { class: 'group-contact-list' });
  const err = h('div', { class: 'err' });
  let ov;
  const create = h('button', { class: 'btn', type: 'submit' }, 'Create group');
  const drawChips = () => {
    chips.replaceChildren(...[...members.values()].map((u) => h('span', { class: 'chip' }, u.name,
      h('button', { type: 'button', 'aria-label': 'Remove', onclick: () => { members.delete(u.id); drawChips(); renderPeople(); } }, '×'))));
    create.textContent = `Create group (${members.size + 1}/100)`;
  };
  const chattedUsers = [...new Map([...S.convs.values()]
    .filter((conv) => conv.type === 'direct')
    .map((conv) => { const other = peer(conv); return [other.id, other]; })).values()];
  const renderPeople = () => {
    const query = search.value.trim().toLowerCase();
    const matches = chattedUsers.filter((u) => !query ||
      u.name?.toLowerCase().includes(query) || u.phone?.includes(query));
    people.replaceChildren(...(matches.length ? matches.map((u) => {
      const selected = () => members.has(u.id);
      return h('button', {
        type: 'button', class: 'group-contact',
        onclick: () => {
          if (selected()) members.delete(u.id);
          else if (members.size >= 99) { err.textContent = 'A group can include at most 100 members including you'; return; }
          else members.set(u.id, u);
          err.textContent = '';
          drawChips();
          renderPeople();
        },
      }, avatar(u, 'sm'), h('span', { class: 'info' }, h('b', {}, u.name, verifiedBadge(u)), h('small', {}, u.phone)),
        h('span', { class: 'group-contact-check' }, selected() ? '✓' : '+'));
    }) : [h('p', { class: 'empty-list' }, 'No matching chats found.')]));
  };
  search.addEventListener('input', renderPeople);
  ov = modal(h('form', { onsubmit: async (e) => {
    e.preventDefault(); err.textContent = '';
    try {
      if (members.size > 99) throw new Error('A group can include at most 100 members including you');
      const { conv } = await api('/convs/group', { json: { name: name.value, memberIds: [...members.keys()] } });
      S.convs.set(conv.id, conv); ov.remove(); renderList(); openConv(conv.id);
    } catch (x) { err.textContent = x.message; }
  } }, h('h3', {}, 'New group'),
    h('label', { class: 'field' }, h('span', {}, 'Group name'), name),
    h('label', { class: 'field' }, h('span', {}, 'Members'), search),
    chips, people, err, create));
  drawChips();
  renderPeople();
  name.focus();
}
async function renderCallsView() {
  if (S.view !== 'calls') return;
  els.viewPanel.replaceChildren(viewHeading('Calls', 'Call history and scheduled reminders.'),
    h('p', { class: 'empty-list' }, 'Loading calls...'));
  try {
    const [{ calls: history }, { calls: scheduled }] = await Promise.all([
      api('/calls/history'), api('/calls/scheduled'),
    ]);
    if (S.view !== 'calls') return;
    const reminder = !S.pushOn
      ? h('div', { class: 'call-reminder-note' },
        h('span', {}, 'Turn on notifications to receive scheduled call reminders, including when Komal is closed.'),
        h('button', { class: 'btn ghost', type: 'button', onclick: askNotifications }, 'Enable'))
      : null;
    const scheduledRows = scheduled.length ? scheduled.map((call) =>
      h('article', { class: 'call-row scheduled-call' },
        h('div', { class: 'call-mark' }, svg(ICON.calls)),
        h('div', { class: 'call-row-info' },
          h('b', {}, `${call.video ? 'Video' : 'Voice'} call with `, call.peer?.name || 'Komal user', verifiedBadge(call.peer)),
          h('small', {}, new Date(call.scheduledAt).toLocaleString() + (call.mine ? ' · Reminder for you' : ' · Scheduled by friend'))),
        call.mine && h('button', { class: 'small-action danger-text', type: 'button', onclick: async () => {
          try { await api(`/calls/scheduled/${call.id}`, { method: 'DELETE' }); await renderCallsView(); toast('Scheduled call cancelled.'); }
          catch (error) { toast(error.message); }
        } }, 'Cancel'))
    ) : [h('p', { class: 'empty-list' }, 'No upcoming calls.')];
    const historyRows = history.length ? history.map((call) => {
      const direction = call.incoming ? 'Incoming' : 'Outgoing';
      const outcome = call.outcome === 'missed' ? 'Missed' :
        call.outcome === 'declined' ? 'Declined' :
          call.outcome === 'cancelled' ? 'Cancelled' :
            call.status === 'active' ? 'In progress' : call.status === 'ringing' ? 'Ringing' : 'Completed';
      const missed = call.outcome === 'missed';
      return h('article', { class: 'call-row' + (missed ? ' missed' : '') },
        h('div', { class: 'call-mark' + (missed ? ' missed' : '') }, svg(ICON.calls)),
        h('div', { class: 'call-row-info' },
          h('b', {}, call.peer?.name || 'Komal user', verifiedBadge(call.peer)),
          h('small', {}, `${direction} ${call.video ? 'video' : 'voice'} call · ${outcome} · ${new Date(call.created).toLocaleString()}`)),
        h('button', { class: 'small-action', type: 'button', title: 'Call back', onclick: () => startCall(call.conv, call.video) }, 'Call'));
    }) : [h('p', { class: 'empty-list' }, 'Your call history will appear here.')];
    els.viewPanel.replaceChildren(
      viewHeading('Calls', 'Call history and scheduled reminders.',
        h('button', { class: 'btn schedule-button', type: 'button', onclick: openScheduleCall }, 'Schedule call')),
      reminder,
      h('section', { class: 'view-section' }, h('h2', {}, 'Upcoming'), ...scheduledRows),
      h('section', { class: 'view-section' }, h('h2', {}, 'Recent'), ...historyRows));
  } catch (error) {
    if (S.view === 'calls') els.viewPanel.replaceChildren(
      viewHeading('Calls', 'Call history and scheduled reminders.'), h('p', { class: 'err' }, error.message));
  }
}
function openScheduleCall() {
  const conversations = [...S.convs.values()].filter((conv) => conv.type === 'direct');
  if (!conversations.length) return toast('Start a direct chat before scheduling a call.');
  const selected = h('select', {}, conversations.map((conv) =>
    h('option', { value: conv.id }, convTitle(conv))));
  const localDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const soon = new Date(Date.now() + 60 * 60 * 1000);
  const when = h('input', {
    type: 'datetime-local', value: localDate(soon), min: localDate(new Date(Date.now() + 60000)),
    max: localDate(new Date(Date.now() + 90 * 86400000)),
  });
  const video = h('input', { type: 'checkbox' });
  const error = h('div', { class: 'err' });
  let ov;
  ov = modal(h('form', { onsubmit: async (event) => {
    event.preventDefault(); error.textContent = '';
    const scheduledAt = new Date(when.value).getTime();
    if (!Number.isFinite(scheduledAt)) { error.textContent = 'Choose a valid date and time'; return; }
    try {
      if ('Notification' in window && Notification.permission === 'default') await askNotifications();
      await api('/calls/scheduled', { json: { conv: Number(selected.value), scheduledAt, video: video.checked } });
      ov.remove(); toast('Scheduled call invitation sent. Komal will remind you both at that time.'); await renderCallsView();
    } catch (e) { error.textContent = e.message; }
  } }, h('h3', {}, 'Schedule a call'),
  h('label', { class: 'field' }, h('span', {}, 'Call with'), selected),
  h('label', { class: 'field' }, h('span', {}, 'Date and time'), when),
  h('label', { class: 'check-field' }, video, 'Video call'),
  h('p', { class: 'form-note' }, 'Both people with notifications enabled will receive a push reminder.'),
  error, h('button', { class: 'btn', type: 'submit' }, 'Schedule')));
}
async function renderSettingsView() {
  if (S.view !== 'settings') return;
  const theme = h('select', {
    onchange: () => {
      S.theme = theme.value;
      document.documentElement.dataset.theme = S.theme;
      localStorage.setItem('komal-theme', S.theme);
    },
  }, h('option', { value: 'default' }, 'Default (device theme)'), h('option', { value: 'black' }, 'Black'));
  theme.value = S.theme;
  const blocks = h('div', { class: 'settings-block-list' }, h('p', { class: 'empty-list' }, 'Loading blocked contacts...'));
  const blockPhone = h('input', { type: 'tel', placeholder: 'Phone number with country code' });
  const error = h('div', { class: 'err' });
  const loadBlocks = async () => {
    const { blocks: blocked } = await api('/blocks');
    blocks.replaceChildren(...(blocked.length ? blocked.map((item) =>
      h('div', { class: 'blocked-row' }, avatar(item.user, 'sm'),
        h('span', {}, item.user?.name || item.user?.phone || 'Komal user'),
        h('button', { class: 'small-action', type: 'button', onclick: async () => {
          try { await api(`/blocks/${item.blocked_id}`, { method: 'DELETE' }); await loadBlocks(); }
          catch (e) { toast(e.message); }
        } }, 'Unblock')))
      : [h('p', { class: 'empty-list' }, 'You have not blocked anyone.')]));
  };
  const blockForm = h('form', { class: 'block-form', onsubmit: async (event) => {
    event.preventDefault(); error.textContent = '';
    try {
      await api('/blocks', { json: { phone: blockPhone.value } });
      blockPhone.value = ''; await loadBlocks(); toast('Contact blocked.');
    } catch (e) { error.textContent = e.message; }
  } }, blockPhone, h('button', { class: 'btn', type: 'submit' }, 'Block'));
  const contactButton = h('button', { class: 'btn ghost', type: 'button', onclick: async () => {
    try {
      const selection = await pickDeviceContact();
      if (selection.unsupported) return toast('Contact access is not available in this browser. You can still add a number in New chat.');
      if (selection.contact) toast(`Selected ${selection.contact.name}. Contacts are only accessed when you choose one.`);
    } catch (e) { toast(e.message); }
  } }, 'Choose a contact');
  const notificationButton = h('button', { class: 'btn ghost', type: 'button', onclick: askNotifications },
    'Enable push notifications');
  const wallpaperInfo = h('p', { class: 'form-note' }, `Current wallpaper: ${chatThemeLabel()}.`);
  const wallpaperButton = h('button', { class: 'btn ghost', type: 'button', onclick: () =>
    openChatThemePicker(() => { wallpaperInfo.textContent = `Current wallpaper: ${chatThemeLabel()}.`; }) },
  'Choose or upload wallpaper');
  const referralCode = h('code', {}, 'Loading your code…');
  const referralLink = h('input', { type: 'url', readonly: true, 'aria-label': 'Your referral link' });
  const referralProgress = h('p', { class: 'form-note' }, 'Loading referral progress…');
  const referralError = h('div', { class: 'err' });
  const referralCopy = h('button', { class: 'btn ghost', type: 'button', disabled: true, onclick: async () => {
    try {
      await navigator.clipboard.writeText(referralLink.value);
      toast('Referral link copied.');
    } catch (error) { referralError.textContent = 'Could not copy the referral link: ' + error.message; }
  } }, 'Copy referral link');
  const referralSection = h('section', { class: 'view-section settings-section' },
    h('h2', {}, 'Refer a friend'),
    h('p', {}, 'Share your personal referral link. When five people create an account with your code, your verification tick is activated automatically.'),
    h('p', {}, 'Your referral code: ', referralCode),
    referralLink,
    referralCopy,
    referralProgress, referralError);
  const loadReferral = async () => {
    try {
      const referral = await api('/referrals/me');
      referralCode.textContent = referral.code;
      referralLink.value = `${location.origin}/?invite=${encodeURIComponent(referral.code)}`;
      referralCopy.disabled = false;
      referralProgress.textContent = referral.verified
        ? `Your account is verified. ${referral.count} successful referral${referral.count === 1 ? '' : 's'}.`
        : `${referral.count} of ${referral.target} people have joined with your code.`;
    } catch (requestError) {
      referralError.textContent = 'Could not load referral details: ' + requestError.message;
      referralCode.textContent = 'Unavailable';
      referralProgress.textContent = '';
    }
  };
  const privacySection = h('section', { class: 'view-section settings-section' },
    h('h2', {}, 'Privacy and data use'),
    h('p', {}, 'Komal uses these safeguards and handles information as follows:'),
    h('ul', { class: 'privacy-list' },
      h('li', {}, 'Passwords are stored as bcrypt hashes. Sign-in uses a secure, httpOnly session cookie over HTTPS.'),
      h('li', {}, 'New chat message text and attachments are encrypted on your device before upload. Komal stores ciphertext, not the message or file content. Older messages sent before encryption was enabled may not be encrypted.'),
      h('li', {}, 'Chat membership, sender, timestamps, delivery/read state, and public encryption keys are visible to the service. Compare the key fingerprints shown in each chat over a separate trusted channel.'),
      h('li', {}, 'Profile details, account phone number, email, profile photo, statuses, and live-location updates are not end-to-end encrypted. Live locations are shared with chat members and expire after one hour without an update.'),
      h('li', {}, 'Device contacts are accessed only when you choose one. The selected contact details are sent only when you share that contact in a chat.'),
      h('li', {}, 'Push notifications for chat messages use generic text, not message content. Calls and account/verification notices may include details needed to identify the event.'),
      h('li', {}, 'Verification applications send the submitted name, phone, and email to the Komal owner for review. PesaPal receives the payer details and amount for checkout or payment prompts.'),
      h('li', {}, 'You can block contacts and disable browser notifications at any time. Removing a chat hides it from your list; it does not erase the other participant’s copy.')),
    h('p', { class: 'form-note' }, 'Encryption depends on a trusted device and app code. The service distributes public keys, so compare fingerprints before sharing sensitive information. This notice describes current app behavior; it is not a claim of legal compliance or a substitute for your local privacy rights.'));
  const adminError = h('div', { class: 'err' });
  const isOwnerSettings = Number(S.me.id) === 2;
  const adminRequests = isOwnerSettings ? h('div', { class: 'admin-request-list' }, h('p', { class: 'empty-list' }, 'Loading advertising requests...')) : null;
  const adminStatsError = h('div', { class: 'err' });
  const adminStatsMetrics = h('div', { class: 'owner-stats-grid' }, h('p', { class: 'empty-list' }, 'Loading account statistics…'));
  const adminStatsTrend = h('div', { class: 'owner-trend-chart' }, h('p', { class: 'empty-list' }, 'Loading sign-up activity…'));
  const adminStatsWeekly = h('div', { class: 'owner-weekly-chart' }, h('p', { class: 'empty-list' }, 'Loading weekly activity…'));
  const adminStatsAge = h('div', { class: 'owner-age-chart' }, h('p', { class: 'empty-list' }, 'Loading account age…'));
  const adminStatsRecent = h('div', { class: 'owner-stats-recent' }, h('p', { class: 'empty-list' }, 'Loading recent sign-ups…'));
  const adminStatsRefresh = h('button', { class: 'small-action', type: 'button', onclick: () => loadAdminStats() }, 'Refresh');
  const adminStatsSection = isOwnerSettings ? h('section', { class: 'view-section settings-section owner-stats-section' },
    h('div', { class: 'owner-stats-header' },
      h('div', {}, h('span', { class: 'owner-stats-eyebrow' }, 'KOMAL ANALYTICS'),
        h('h2', {}, 'User growth'), h('p', {}, 'Private account activity · visible only to you')),
      adminStatsRefresh),
    adminStatsError, adminStatsMetrics,
    h('div', { class: 'owner-dashboard-grid' },
      h('section', { class: 'owner-chart-panel owner-trend-panel' },
        h('div', { class: 'owner-panel-heading' }, h('h3', {}, 'Sign-up trend'), h('span', {}, 'Last 30 days · UTC')),
        adminStatsTrend),
      h('section', { class: 'owner-chart-panel owner-week-panel' },
        h('div', { class: 'owner-panel-heading' }, h('h3', {}, 'Daily sign-ups'), h('span', {}, 'Last 7 days')),
        adminStatsWeekly),
      h('section', { class: 'owner-chart-panel owner-age-panel' },
        h('div', { class: 'owner-panel-heading' }, h('h3', {}, 'Account age'), h('span', {}, 'All registered users')),
        adminStatsAge),
      h('section', { class: 'owner-chart-panel owner-recent-panel' },
        h('div', { class: 'owner-panel-heading' }, h('h3', {}, 'Recent sign-ups'), h('span', {}, 'Latest 8')),
        adminStatsRecent))) : null;
  const renderOwnerTrend = (daily) => {
    const namespace = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(namespace, 'svg');
    svg.setAttribute('viewBox', '0 0 640 230');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'New account registrations over the last 30 days');
    const maxCount = Math.max(1, ...daily.map((day) => day.count));
    const chart = { left: 48, right: 620, top: 20, bottom: 178 };
    for (let tick = 0; tick <= 3; tick++) {
      const y = chart.bottom - (chart.bottom - chart.top) * tick / 3;
      const line = document.createElementNS(namespace, 'line');
      line.setAttribute('x1', chart.left); line.setAttribute('x2', chart.right);
      line.setAttribute('y1', y); line.setAttribute('y2', y);
      line.setAttribute('class', 'owner-trend-gridline');
      svg.append(line);
      const value = document.createElementNS(namespace, 'text');
      value.setAttribute('x', chart.left - 10); value.setAttribute('y', y + 4);
      value.setAttribute('text-anchor', 'end'); value.setAttribute('class', 'owner-trend-axis');
      value.textContent = String(Math.round(maxCount * tick / 3));
      svg.append(value);
    }
    const points = daily.map((day, index) => ({
      day,
      x: chart.left + (chart.right - chart.left) * index / Math.max(1, daily.length - 1),
      y: chart.bottom - (chart.bottom - chart.top) * day.count / maxCount,
    }));
    const area = document.createElementNS(namespace, 'path');
    area.setAttribute('d', `M ${points[0].x} ${chart.bottom} ${points.map((point) => `L ${point.x} ${point.y}`).join(' ')} L ${points[points.length - 1].x} ${chart.bottom} Z`);
    area.setAttribute('class', 'owner-trend-area');
    svg.append(area);
    const line = document.createElementNS(namespace, 'polyline');
    line.setAttribute('points', points.map((point) => `${point.x},${point.y}`).join(' '));
    line.setAttribute('class', 'owner-trend-line');
    svg.append(line);
    points.forEach(({ day, x, y }, index) => {
      const dot = document.createElementNS(namespace, 'circle');
      dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', '2.5');
      dot.setAttribute('class', 'owner-trend-dot');
      const title = document.createElementNS(namespace, 'title');
      title.textContent = `${day.date}: ${day.count} new accounts`;
      dot.append(title);
      svg.append(dot);
      if (index === 0 || index === points.length - 1 || index % 7 === 0) {
        const label = document.createElementNS(namespace, 'text');
        label.setAttribute('x', x); label.setAttribute('y', '207');
        label.setAttribute('text-anchor', index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle');
        label.setAttribute('class', 'owner-trend-date');
        label.textContent = new Date(`${day.date}T00:00:00Z`).toLocaleDateString([], { month: 'short', day: 'numeric', timeZone: 'UTC' });
        svg.append(label);
      }
    });
    adminStatsTrend.replaceChildren(svg);
  };
  const loadAdminStats = async () => {
    if (!adminStatsSection) return;
    adminStatsError.textContent = '';
    adminStatsRefresh.disabled = true;
    try {
      const stats = await api('/admin/user-stats');
      const metrics = [
        ['All accounts', stats.total, 'owner-stat-total'],
        ['Joined today', stats.daily[stats.daily.length - 1]?.count || 0, 'owner-stat-today'],
        ['Last 7 days', stats.daily.slice(-7).reduce((sum, day) => sum + day.count, 0), 'owner-stat-week'],
        ['Last 30 days', stats.last30Days, 'owner-stat-month'],
      ];
      adminStatsMetrics.replaceChildren(...metrics.map(([label, count, color]) =>
        h('article', { class: `owner-stat-card ${color}` },
          h('span', {}, label), h('strong', {}, new Intl.NumberFormat().format(count)))));
      renderOwnerTrend(stats.daily);
      const weekly = stats.daily.slice(-7);
      const weeklyMax = Math.max(1, ...weekly.map((day) => day.count));
      adminStatsWeekly.replaceChildren(...weekly.map((day) => {
        const label = new Date(`${day.date}T00:00:00Z`).toLocaleDateString([], { weekday: 'short', timeZone: 'UTC' });
        return h('div', { class: 'owner-week-row' },
          h('span', {}, label),
          h('div', { class: 'owner-week-track' },
            h('div', { class: 'owner-week-fill', style: `width:${day.count ? Math.max(3, day.count / weeklyMax * 100) : 0}%` })),
          h('b', {}, day.count));
      }));
      const olderAccounts = Math.max(0, stats.total - stats.last30Days);
      const recentShare = stats.total ? Math.round(stats.last30Days / stats.total * 100) : 0;
      adminStatsAge.replaceChildren(
        h('div', { class: 'owner-age-ring', style: `--recent-share:${recentShare}%` },
          h('div', { class: 'owner-age-ring-center' }, h('b', {}, `${recentShare}%`), h('small', {}, 'last 30 days'))),
        h('div', { class: 'owner-age-legend' },
          h('div', {}, h('i', { class: 'owner-age-dot recent' }), h('span', {}, 'Joined in last 30 days'), h('b', {}, stats.last30Days)),
          h('div', {}, h('i', { class: 'owner-age-dot older' }), h('span', {}, 'Joined earlier'), h('b', {}, olderAccounts))));
      adminStatsRecent.replaceChildren(...(stats.recent.length ? stats.recent.map((user) =>
        h('div', { class: 'owner-stats-user' },
          h('span', { class: 'owner-stats-avatar', 'aria-hidden': 'true' }, initials(user.name)),
          h('b', {}, user.name),
          h('time', {}, new Date(user.created).toLocaleDateString([], { month: 'short', day: 'numeric' }))))
        : [h('p', { class: 'empty-list' }, 'No accounts have signed up yet.')]));
    } catch (error) {
      adminStatsError.textContent = 'Could not load user statistics: ' + error.message;
      adminStatsMetrics.replaceChildren();
      adminStatsTrend.replaceChildren();
      adminStatsWeekly.replaceChildren();
      adminStatsAge.replaceChildren();
      adminStatsRecent.replaceChildren();
    } finally {
      adminStatsRefresh.disabled = false;
    }
  };

  // ── Verification section ───────────────────────────────────────────────────
  const verStatus = h('div', { class: 'verification-status' }, h('p', { class: 'empty-list' }, 'Checking verification status…'));
  const verEmailInput = h('input', { type: 'email', placeholder: 'Your email address', required: true, class: 'field-input', maxlength: 120 });
  const verPhoneInput = h('input', { type: 'tel', placeholder: 'Your phone number', value: S.me.phone || '', required: true, class: 'field-input', maxlength: 30 });
  const verError = h('div', { class: 'err' });
  const verSubmitBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
    const email = verEmailInput.value.trim();
    const phone = verPhoneInput.value.trim();
    if (!email || !phone) { verError.textContent = 'Please enter your email and phone number.'; return; }
    verSubmitBtn.disabled = true;
    verError.textContent = '';
    try {
      const { emailSent, ownerEmailSent, warning } = await api('/verification/apply', { json: { email, phone } });
      verError.textContent = '';
      verStatus.replaceChildren(
        h('div', { class: ownerEmailSent ? 'verification-pending' : 'err' },
          ownerEmailSent
            ? `⏳ Your request was emailed to the Komal owner. ${emailSent ? 'A confirmation email was sent to you too.' : warning || 'Your confirmation email could not be sent.'}`
            : warning || 'Your request was saved, but the owner could not be notified by email.'));
      verForm.classList.add('hidden');
    } catch (e) {
      verError.textContent = e.message;
      verSubmitBtn.disabled = false;
    }
  } }, 'Apply for Verification');
  const verForm = h('div', { class: 'verification-form' },
    h('p', {}, 'Enter your email and phone number to apply for a verified badge. The Komal owner will receive your request by email.'),
    h('label', { class: 'field' }, h('span', {}, 'Email'), verEmailInput),
    h('label', { class: 'field' }, h('span', {}, 'Phone'), verPhoneInput),
    verError, verSubmitBtn);
  const cancelOwnVerification = async (button) => {
    if (!confirm('Remove your verification badge? You can apply again later.')) return;
    button.disabled = true;
    verError.textContent = '';
    try {
      await api('/verification/me', { method: 'DELETE' });
      const { me } = await api('/me');
      S.me = me;
      els.brandTitle.replaceChildren(firstName(me), verifiedBadge(me));
      verStatus.replaceChildren(h('p', { class: 'form-note' }, 'Your verification badge has been removed. You can apply again below.'));
      verForm.classList.remove('hidden');
      await loadReferral();
    } catch (error) {
      verError.textContent = 'Could not remove your verification badge: ' + error.message;
      button.disabled = false;
    }
  };
  const verificationSection = h('section', { class: 'view-section settings-section verification-apply-section' },
    h('h2', {}, 'Apply for verification'),
    verStatus, verForm);
  // Load verification status
  (async () => {
    try {
      const { verified, request } = await api('/verification/status');
      if (verified) {
        verStatus.replaceChildren(
          h('div', { class: 'verification-approved' }, '✅ Your account is verified!'),
          Number(S.me.id) !== 2 && h('button', {
            class: 'btn ghost', type: 'button', onclick: (event) => cancelOwnVerification(event.currentTarget),
          }, 'Remove my verification badge'));
        verForm.classList.add('hidden');
      } else if (request) {
        if (request.status === 'pending') {
        verStatus.replaceChildren(h('div', { class: 'verification-pending' }, '\u23f3 Verification under review \u2013 we will notify you when it is ready.'));
          verForm.classList.add('hidden');
        } else if (request.status === 'rejected') {
          verStatus.replaceChildren(h('div', { class: 'verification-rejected' }, '❌ Your verification was not approved. You may apply again below.'));
        } else {
          verStatus.replaceChildren();
        }
      } else {
        verStatus.replaceChildren();
      }
    } catch (e) { verStatus.replaceChildren(h('p', { class: 'err' }, e.message)); }
  })();

  // ── Admin verification requests panel (owner only) ─────────────────────────
  const verAdminError = h('div', { class: 'err' });
  const verAdminList = isOwnerSettings ? h('div', { class: 'admin-request-list' }, h('p', { class: 'empty-list' }, 'Loading verification requests…')) : null;
  const verifiedUsersList = isOwnerSettings ? h('div', { class: 'admin-request-list' }, h('p', { class: 'empty-list' }, 'Loading verified accounts…')) : null;
  const reviewVerRequest = async (id, action, btn) => {
    btn.disabled = true;
    verAdminError.textContent = '';
    try {
      const { emailSent, warning } = await api(`/admin/verification-requests/${id}/review`, { json: { action } });
      toast(action === 'approve'
        ? emailSent ? 'Verification approved and confirmation email sent.' : warning
        : emailSent ? 'Verification request rejected and email sent.' : warning || 'Verification request rejected.');
      await Promise.all([loadVerAdminRequests(), loadVerifiedUsers()]);
    } catch (e) {
      verAdminError.textContent = e.message;
      btn.disabled = false;
    }
  };
  const loadVerAdminRequests = async () => {
    try {
      const { requests } = await api('/admin/verification-requests');
      verAdminList.replaceChildren(...(requests.length ? requests.map((r) =>
        h('article', { class: 'admin-ad-request' },
          h('div', { class: 'admin-request-header' },
            h('b', {}, r.name || 'User'),
            h('span', { class: 'admin-request-status' }, r.status)),
          h('div', { class: 'admin-request-detail' }, h('b', {}, 'Email'), h('span', {}, r.email)),
          h('div', { class: 'admin-request-detail' }, h('b', {}, 'Phone'), h('span', {}, r.phone)),
          h('small', { class: 'admin-request-date' }, new Date(r.created).toLocaleString()),
          r.status === 'pending' && h('div', { class: 'admin-ad-actions' },
            h('button', { class: 'small-action admin-approve', type: 'button', onclick: (ev) => reviewVerRequest(r.id, 'approve', ev.currentTarget) }, 'Approve \u2714'),
            h('button', { class: 'small-action danger-text', type: 'button', onclick: (ev) => reviewVerRequest(r.id, 'reject', ev.currentTarget) }, 'Reject')))
      ) : [h('p', { class: 'empty-list' }, 'No pending verification requests.')]));
    } catch (e) { verAdminError.textContent = e.message; }
  };
  const revokeVerifiedUser = async (user, button) => {
    if (!confirm(`Remove the verification badge from ${user.name || 'this account'}?`)) return;
    button.disabled = true;
    verAdminError.textContent = '';
    try {
      await api(`/admin/verified-users/${user.id}`, { method: 'DELETE' });
      toast(`Verification removed from ${user.name || 'the account'}.`);
      await loadVerifiedUsers();
    } catch (error) {
      verAdminError.textContent = error.message;
      button.disabled = false;
    }
  };
  const loadVerifiedUsers = async () => {
    try {
      const { users } = await api('/admin/verified-users');
      verifiedUsersList.replaceChildren(...(users.length ? users.map((user) =>
        h('article', { class: 'admin-ad-request' },
          h('div', { class: 'admin-request-header' },
            h('b', {}, user.name || 'Komal user'),
            h('span', { class: 'admin-request-status' }, 'Verified')),
          h('div', { class: 'admin-request-detail' }, h('b', {}, 'Phone'), h('span', {}, user.phone)),
          h('button', {
            class: 'small-action danger-text', type: 'button',
            onclick: (event) => revokeVerifiedUser(user, event.currentTarget),
          }, 'Remove verification')))
        : [h('p', { class: 'empty-list' }, 'No other verified accounts.')]));
    } catch (error) { verAdminError.textContent = error.message; }
  };
  const verificationAdminSection = isOwnerSettings ? h('section', { class: 'view-section settings-section' },
    h('div', { class: 'admin-request-header' }, h('h2', {}, 'Verification applications'),
      h('button', {
        class: 'small-action', type: 'button',
        onclick: () => { loadVerAdminRequests(); loadVerifiedUsers(); },
      }, 'Refresh')),
    h('p', {}, 'Approve or reject applications, or remove a badge from a verified account.'),
    verAdminError,
    h('h3', {}, 'Pending applications'), verAdminList,
    h('h3', {}, 'Verified accounts'), verifiedUsersList) : null;
  const decideAdRequest = async (request, status, button) => {
    button.disabled = true;
    adminError.textContent = '';
    try {
      await api(`/admin/ad-requests/${request.id}`, { method: 'PATCH', json: { status } });
      toast(`Advertising request ${status}.`);
      await loadAdminRequests();
    } catch (e) {
      adminError.textContent = e.message;
      button.disabled = false;
    }
  };
  const deleteAdRequest = async (request, button) => {
    if (!confirm(`Delete this advertising request${request.status === 'approved' ? ' and remove it from statuses' : ''}?`)) return;
    button.disabled = true;
    adminError.textContent = '';
    try {
      await api(`/admin/ad-requests/${request.id}`, { method: 'DELETE' });
      toast('Advertising request deleted.');
      await loadAdminRequests();
    } catch (e) { adminError.textContent = e.message; button.disabled = false; }
  };
  const loadAdminRequests = async () => {
    const { requests } = await api('/admin/ad-requests');
    adminRequests.replaceChildren(...(requests.length ? requests.map((request) =>
      h('article', { class: 'admin-ad-request' },
        h('div', { class: 'admin-request-header' }, h('b', {}, request.business_name),
          h('span', { class: 'admin-request-status' }, request.status)),
        h('p', {}, request.tagline),
        h('div', { class: 'admin-request-detail' }, h('b', {}, 'Advertiser'),
          h('span', {}, request.submittedBy?.name || 'Komal user'),
          h('small', {}, request.submittedBy?.phone || '')),
        h('div', { class: 'admin-request-detail' }, h('b', {}, 'Contact'),
          h('span', {}, request.contact)),
        h('small', { class: 'admin-request-date' }, new Date(request.created).toLocaleString()),
        request.media && h('div', { class: 'admin-request-poster' },
          h('img', { src: '/media/' + encodeURIComponent(request.media), alt: `${request.business_name} poster`, loading: 'lazy', onerror: (event) => {
            event.currentTarget.classList.add('hidden');
            event.currentTarget.after(h('video', { src: '/media/' + encodeURIComponent(request.media), controls: true, playsinline: true, preload: 'metadata', class: 'admin-request-video' }));
          } })),
        h('div', { class: 'admin-ad-actions' },
          request.status === 'pending' && h('button', { class: 'small-action admin-approve', type: 'button', onclick: (event) => decideAdRequest(request, 'approved', event.currentTarget) }, 'Approve'),
          request.status === 'pending' && h('button', { class: 'small-action danger-text', type: 'button', onclick: (event) => decideAdRequest(request, 'rejected', event.currentTarget) }, 'Reject'),
          h('button', { class: 'small-action danger-text', type: 'button', onclick: (event) => deleteAdRequest(request, event.currentTarget) }, 'Delete'))))
      : [h('p', { class: 'empty-list' }, 'No advertising requests yet.')]));
  };
  const sections = [viewHeading('Settings', 'Personalize Komal and manage your contacts.'),
    ...(adminStatsSection ? [adminStatsSection] : []), verificationSection,
    ...(verificationAdminSection ? [verificationAdminSection] : []),
    h('section', { class: 'view-section settings-section' }, h('h2', {}, 'Appearance'),
      h('label', { class: 'field' }, h('span', {}, 'Theme'), theme)),
    h('section', { class: 'view-section settings-section' }, h('h2', {}, 'Chat wallpaper'),
      h('p', { class: 'form-note' }, 'Choose an image to use across all chats on this device. You will confirm before it is applied.'),
      wallpaperInfo, wallpaperButton),
    h('section', { class: 'view-section settings-section' }, h('h2', {}, 'Contacts'),
      h('p', {}, 'Choose contacts only when you search for someone or share a contact card. Your address book is not uploaded or synced.'),
      contactButton),
    h('section', { class: 'view-section settings-section' }, h('h2', {}, 'Notifications'),
      h('p', {}, 'Allow notifications to receive messages and scheduled call reminders when Komal is closed.'),
      notificationButton),
    h('section', { class: 'view-section settings-section' }, h('h2', {}, 'Blocked contacts'),
      h('p', {}, 'Blocked people cannot start or continue direct chats or calls with you, and cannot see your status updates.'),
      blockForm, error, blocks),
    referralSection,
    privacySection];
  if (adminRequests) {
    sections.push(h('section', { class: 'view-section settings-section' },
      h('div', { class: 'admin-request-header' }, h('h2', {}, 'Advertising requests'),
        h('button', { class: 'small-action', type: 'button', onclick: () => loadAdminRequests().catch((e) => { adminError.textContent = e.message; }) }, 'Refresh')),
      h('p', {}, 'Private requests sent to the Komal owner account.'),
      adminError, adminRequests));
  }
  els.viewPanel.replaceChildren(...sections);
  loadReferral();
  if (adminStatsSection) loadAdminStats();
  try { await loadBlocks(); }
  catch (e) { blocks.replaceChildren(h('p', { class: 'err' }, e.message)); }
  if (adminRequests) {
    try { await loadAdminRequests(); }
    catch (e) { adminError.textContent = e.message; adminRequests.replaceChildren(); }
    if (verAdminList) {
      loadVerAdminRequests().catch(() => {});
      loadVerifiedUsers().catch(() => {});
    }
  }
}
function openAdRequest() {
  const business = h('input', { type: 'text', maxlength: 80, placeholder: 'Business name', required: true });
  const tagline = h('input', { type: 'text', maxlength: 160, placeholder: 'What do you offer?', required: true });
  const contact = h('input', { type: 'text', maxlength: 120, value: S.me.phone, placeholder: 'Phone or email', required: true });
  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime', required: true });
  const previewImage = h('img', { class: 'ad-request-image hidden', alt: 'Poster preview' });
  const previewVideo = h('video', { class: 'ad-request-video hidden', controls: true, playsinline: true, preload: 'metadata' });
  const preview = h('div', { class: 'ad-request-preview' }, previewImage, previewVideo,
    h('div', { class: 'ad-preview-copy' }, h('span', {}, 'YOUR BUSINESS'),
      h('b', { class: 'ad-preview-name' }, 'Business name'),
      h('small', { class: 'ad-preview-tagline' }, 'Your offer goes here'),
      h('strong', {}, 'Advertise on Komal')));
  const error = h('div', { class: 'err' });
  let objectUrl = null;
  file.addEventListener('change', () => {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    const chosen = file.files[0];
    if (!chosen) { previewImage.classList.add('hidden'); previewVideo.classList.add('hidden'); previewVideo.pause(); previewVideo.removeAttribute('src'); return; }
    objectUrl = URL.createObjectURL(chosen);
    if (chosen.type.startsWith('video/')) {
      if (chosen.size > 25 * 1024 * 1024) { error.textContent = 'Ad videos must be 25 MB or smaller'; file.value = ''; previewVideo.classList.add('hidden'); return; }
      previewImage.classList.add('hidden');
      previewVideo.src = objectUrl; previewVideo.classList.remove('hidden');
    } else {
      previewVideo.classList.add('hidden'); previewVideo.pause(); previewVideo.removeAttribute('src');
      previewImage.src = objectUrl; previewImage.classList.remove('hidden');
    }
  });
  business.addEventListener('input', () => { preview.querySelector('.ad-preview-name').textContent = business.value || 'Business name'; });
  tagline.addEventListener('input', () => { preview.querySelector('.ad-preview-tagline').textContent = tagline.value || 'Your offer goes here'; });
  let ov;
  ov = modal(h('form', { onsubmit: async (event) => {
    event.preventDefault(); error.textContent = '';
    try {
      const chosen = file.files[0];
      if (!chosen) throw new Error('Choose a poster image or video for your ad.');
      const submitMedia = async (uploadFile, uploadName) => {
        const { media } = await uploadMedia(uploadFile, uploadName, 'ad');
        await api('/ad-requests', { json: {
          businessName: business.value, tagline: tagline.value, contact: contact.value, media,
        } });
        ov.remove(); if (objectUrl) URL.revokeObjectURL(objectUrl);
        toast('Ad request received. Komal will contact you about the placement.');
      };
      if (chosen.type.startsWith('video/')) {
        if (chosen.size > 25 * 1024 * 1024) throw new Error('Ad videos must be 25 MB or smaller');
        await openVideoEditor(chosen, {
          title: 'Preview and trim ad video',
          caption: false,
          maxSeconds: 45,
          maxBytes: 25 * 1024 * 1024,
          onSend: async (uploadFile) => submitMedia(uploadFile, 'ad-video.' + (uploadFile.type.includes('mp4') ? 'mp4' : 'webm')),
          successMessage: '',
        });
        return;
      }
      if (chosen.size > MAX_UPLOAD_BYTES) throw new Error('Poster images must be 10 MB or smaller');
      const poster = await shrink(chosen, 1920, 0.86, false);
      await submitMedia(poster.blob, 'ad-poster.jpg');
    } catch (e) { error.textContent = e.message; }
  } }, h('h3', {}, 'Advertise on Komal'),
  preview,
  h('p', { class: 'form-note' }, 'Placements start at $2/month. Requests are reviewed and confirmed manually; online ad payments are not enabled yet.'),
  h('label', { class: 'field' }, h('span', {}, 'Business name'), business),
  h('label', { class: 'field' }, h('span', {}, 'Short message'), tagline),
  h('label', { class: 'field' }, h('span', {}, 'Contact for follow-up'), contact),
  h('label', { class: 'field' }, h('span', {}, 'Poster image or video (video up to 25 MB)'), file),
  error, h('button', { class: 'btn', type: 'submit' }, 'Submit ad request')));
  ov.addEventListener('click', (event) => {
    if (event.target === ov && objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
  });
}
function openInfo(id) {
  const c = S.convs.get(id); if (!c) return;
  const removeChat = h('button', { class: 'btn danger', type: 'button', onclick: async (event) => {
    if (!confirm('Delete this chat from your chat list? New messages can make it appear again.')) return;
    try {
      await api(`/convs/${id}`, { method: 'DELETE' });
      S.convs.delete(id); S.msgs.delete(id); S.more.delete(id);
      localStorage.removeItem(draftKey(id));
      if (S.active === id) showEmpty();
      event.currentTarget.closest('.overlay')?.remove();
      renderList(); toast('Chat deleted from your list.');
    } catch (error) { toast('Could not delete chat: ' + error.message); }
  } }, 'Delete chat');
  if (c.type === 'direct') {
    const u = peer(c);
    modal(h('div', {}, h('div', { class: 'center' }, avatar(u, 'lg'), h('h3', { style: 'margin:4px 0 0' }, u.name, verifiedBadge(u)), h('div', { style: 'color:var(--muted)' }, u.phone)),
      h('div', { class: 'field' }, h('span', {}, 'About'), h('div', {}, u.about)),
      removeChat,
      u.id !== S.me.id && h('button', { class: 'btn danger', type: 'button', onclick: async () => {
        if (!confirm(`Block ${u.name}? They will not be able to message or call you directly.`)) return;
        try { await api('/blocks', { json: { userId: u.id } }); toast(`${u.name} blocked.`); }
        catch (error) { toast(error.message); }
      } }, 'Block contact')));
  } else {
    modal(h('div', {}, h('div', { class: 'center' }, groupAvatar('lg'), h('h3', { style: 'margin:4px 0 0' }, c.name), h('div', { style: 'color:var(--muted)' }, `${c.members.length} members`)),
      c.members.map((u) => h('div', { class: 'found', style: 'margin:6px 0' }, avatar(u, 'sm'), h('div', { class: 'info' }, h('b', {}, u.id === S.me.id ? u.name + ' (You)' : u.name, verifiedBadge(u)), h('small', {}, u.phone)))),
      removeChat));
  }
}
function openProfile() {
  const name = h('input', { type: 'text', value: S.me.name, maxlength: 40 });
  const displayName = h('div', { class: 'profile-display-name' }, S.me.name, verifiedBadge(S.me));
  name.addEventListener('input', () => displayName.replaceChildren(name.value, verifiedBadge(S.me)));
  const about = h('input', { type: 'text', value: S.me.about, maxlength: 140 });
  const err = h('div', { class: 'err' });
  const av = h('div', { class: 'center' });
  const drawAv = () => av.replaceChildren(h('label', { style: 'cursor:pointer;position:relative', title: 'Change photo' }, avatar(S.me, 'lg'),
    h('input', { type: 'file', accept: 'image/*', class: 'hidden', onchange: async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const r = await shrink(f, 400, 0.85, true); const fd = new FormData(); fd.append('file', r.blob, 'p.jpg'); const { me } = await api('/me/photo', { method: 'POST', body: fd }); S.me = me; drawAv(); toast('Profile photo updated'); }
      catch (x) { err.textContent = x.message; }
    } })), h('small', { style: 'color:var(--muted)' }, 'Tap to change photo'), h('div', { style: 'color:var(--muted)' }, S.me.phone));
  drawAv();
  const ov = modal(h('form', { onsubmit: async (e) => {
    e.preventDefault();
    try {
      const { me } = await api('/me', { method: 'PUT', json: { name: name.value, about: about.value } });
      S.me = me;
      els.brandTitle.replaceChildren(firstName(me), verifiedBadge(me));
      updateAppBadge();
      ov.remove(); toast('Saved');
    } catch (x) { err.textContent = x.message; }
  } }, h('h3', {}, 'Profile'), displayName, av,
    h('label', { class: 'field' }, h('span', {}, 'Name'), name), h('label', { class: 'field' }, h('span', {}, 'About'), about),
    err, h('button', { class: 'btn', type: 'submit' }, 'Save'), h('button', { class: 'btn danger', type: 'button', onclick: logout }, 'Log out')));
}

registerSW();
boot();
})();
