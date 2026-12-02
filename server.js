'use strict';

const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const webpush = require('web-push');
const { createClient } = require('@supabase/supabase-js');

const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_CC = (process.env.DEFAULT_CC || '254').replace(/\D/g, '');
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
const SUPABASE_ORIGIN = new URL(SUPABASE_URL).origin;
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const JWT_SECRET = process.env.JWT_SECRET || SUPABASE_KEY;
const CRON_SECRET = process.env.CRON_SECRET || '';
const OWNER_USER_ID = 2;
const CALL_RING_TIMEOUT_MS = 30 * 1000;
const CALL_ACTIVE_TIMEOUT_MS = 24 * 60 * 60 * 1000;
const CALL_TURN_URLS = (process.env.CALL_TURN_URLS || '').split(',').map((url) => url.trim()).filter(Boolean);
const CALL_TURN_USERNAME = process.env.CALL_TURN_USERNAME || '';
const CALL_TURN_CREDENTIAL = process.env.CALL_TURN_CREDENTIAL || '';
if (CALL_TURN_URLS.some((url) => !/^turns?:/i.test(url))) {
  throw new Error('CALL_TURN_URLS must contain only turn: or turns: URLs');
}
if (CALL_TURN_URLS.length && (!CALL_TURN_USERNAME || !CALL_TURN_CREDENTIAL)) {
  throw new Error('CALL_TURN_USERNAME and CALL_TURN_CREDENTIAL are required when CALL_TURN_URLS is set');
}
if (!CALL_TURN_URLS.length && (CALL_TURN_USERNAME || CALL_TURN_CREDENTIAL)) {
  throw new Error('CALL_TURN_URLS is required when TURN credentials are set');
}
const CALL_ICE_SERVERS = [
  { urls: [
    'stun:stun.l.google.com:19302',
    'stun:stun1.l.google.com:19302',
    'stun:stun2.l.google.com:19302',
  ] },
  ...(CALL_TURN_URLS.length ? [{
    urls: CALL_TURN_URLS, username: CALL_TURN_USERNAME, credential: CALL_TURN_CREDENTIAL,
  }] : []),
];
const INVITE = process.env.INVITE && process.env.INVITE !== 'off' ? process.env.INVITE : null;
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL || '';
const RESEND_CONFIGURED = !!(RESEND_API_KEY && RESEND_FROM_EMAIL);
const LOGIN_NOTIFY_EMAIL = process.env.LOGIN_NOTIFY_EMAIL || 'moseticollins20@gmail.com';
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '';
const PUSH_CONFIGURED = !!(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
if (PUSH_CONFIGURED) webpush.setVapidDetails(`mailto:${LOGIN_NOTIFY_EMAIL}`, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
const PESAPAL_ENV = (process.env.PESAPAL_ENV || 'sandbox').toLowerCase();
if (!['sandbox', 'live'].includes(PESAPAL_ENV)) throw new Error('PESAPAL_ENV must be sandbox or live');
const PESAPAL_BASE_URL = PESAPAL_ENV === 'live' ? 'https://pay.pesapal.com/v3' : 'https://cybqa.pesapal.com/pesapalv3';
const PESAPAL_CONSUMER_KEY = process.env.PESAPAL_CONSUMER_KEY || '';
const PESAPAL_CONSUMER_SECRET = process.env.PESAPAL_CONSUMER_SECRET || '';
const PESAPAL_IPN_ID = process.env.PESAPAL_IPN_ID || '';
const PESAPAL_CALLBACK_URL = process.env.PESAPAL_CALLBACK_URL || '';
const PESAPAL_COUNTRY_CODE = (process.env.PESAPAL_COUNTRY_CODE || 'KE').toUpperCase();
const PESAPAL_CURRENCY = 'KES';
const PESAPAL_CONFIGURED = !!(
  PESAPAL_CONSUMER_KEY && PESAPAL_CONSUMER_SECRET && PESAPAL_IPN_ID && PESAPAL_CALLBACK_URL
);
let pesapalAccessToken = '';
let pesapalAccessTokenExpiresAt = 0;
let pesapalTokenRequest = null;
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'blob:', SUPABASE_ORIGIN],
      mediaSrc: ["'self'", 'blob:', SUPABASE_ORIGIN], connectSrc: ["'self'", 'ws:', 'wss:', 'stun:', SUPABASE_ORIGIN],
      manifestSrc: ["'self'"], workerSrc: ["'self'"], objectSrc: ["'none'"],
      baseUri: ["'self'"], frameAncestors: ["'none'"], formAction: ["'self'"],
    },
  },
  referrerPolicy: { policy: 'no-referrer' },
  crossOriginEmbedderPolicy: false,
}));
app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'interest-cohort=(), browsing-topics=()');
  next();
});
app.use(express.json({ limit: '50kb' }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const apiLimiter = rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false });
app.use('/api', apiLimiter);

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_AD_UPLOAD_BYTES = 25 * 1024 * 1024;
const MAX_PROXY_UPLOAD_BYTES = 4 * 1024 * 1024;
const avatarUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024, files: 1 } });
const UPLOAD_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm', 'video/quicktime',
  'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/webm', 'audio/aac', 'audio/flac',
  'application/pdf', 'text/plain', 'text/csv', 'application/json', 'application/xml', 'application/rtf',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/zip', 'application/x-7z-compressed', 'application/octet-stream',
]);
const now = () => Date.now();
const clean = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

function normPhone(raw) {
  let s = String(raw || '').replace(/[\s\-().]/g, '');
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (s.startsWith('0')) s = '+' + DEFAULT_CC + s.slice(1);
  else if (!s.startsWith('+')) s = '+' + s;
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}
const DATA_DIR = path.join(__dirname, 'data');
const SYSTEM_CACHE_TTL_MS = 5000;
const systemCache = new Map();

async function loadSystemJson(name, fallbackFn, force = false) {
  const cached = systemCache.get(name);
  if (!force && cached && Date.now() - cached.loadedAt < SYSTEM_CACHE_TTL_MS) {
    return cached.data;
  }
  const storagePath = `system/${name}.json`;
  const localPath = path.join(DATA_DIR, `${name}.json`);
  let parsed = null;
  try {
    const { data, error } = await supabase.storage.from('komal-backup').download(storagePath);
    if (!error && data) {
      parsed = JSON.parse(await data.text());
    }
  } catch {}
  if (!parsed) {
    try {
      if (fs.existsSync(localPath)) {
        parsed = JSON.parse(fs.readFileSync(localPath, 'utf8'));
      }
    } catch {}
  }
  const result = parsed && typeof parsed === 'object' ? parsed : fallbackFn();
  systemCache.set(name, { data: result, loadedAt: Date.now() });
  return result;
}

async function saveSystemJson(name, data) {
  const storagePath = `system/${name}.json`;
  const localPath = path.join(DATA_DIR, `${name}.json`);
  const json = JSON.stringify(data, null, 2);
  systemCache.set(name, { data, loadedAt: Date.now() });
  try {
    fs.mkdirSync(path.dirname(localPath), { recursive: true });
    fs.writeFileSync(localPath, json, 'utf8');
  } catch {}
  const { error } = await supabase.storage.from('komal-backup').upload(storagePath, Buffer.from(json, 'utf8'), {
    contentType: 'application/json',
    upsert: true,
    cacheControl: '0',
  });
  if (error) {
    console.error(`Could not sync ${storagePath} to Supabase Storage:`, error.message);
  }
}

let verifiedUserIds = new Set([OWNER_USER_ID]);
let revokedUserIds = new Set();
function normalizeVerifications(raw) {
  const verifiedIds = Array.isArray(raw?.verifiedUserIds) ? raw.verifiedUserIds.map(Number).filter(Boolean) : [];
  const revokedIds = Array.isArray(raw?.revokedUserIds) ? raw.revokedUserIds.map(Number).filter(Boolean) : [];
  const requests = Array.isArray(raw?.requests) ? raw.requests : [];
  if (!verifiedIds.includes(OWNER_USER_ID)) verifiedIds.unshift(OWNER_USER_ID);
  return { verifiedUserIds: [...new Set(verifiedIds)], revokedUserIds: [...new Set(revokedIds)], requests };
}
async function loadVerifications(force = false) {
  const data = normalizeVerifications(await loadSystemJson('verifications', () => ({
    verifiedUserIds: [OWNER_USER_ID],
    revokedUserIds: [],
    requests: [],
  }), force));
  verifiedUserIds = new Set(data.verifiedUserIds);
  revokedUserIds = new Set(data.revokedUserIds);
  return data;
}
async function saveVerifications(data) {
  const normalized = normalizeVerifications(data);
  verifiedUserIds = new Set(normalized.verifiedUserIds);
  revokedUserIds = new Set(normalized.revokedUserIds);
  await saveSystemJson('verifications', normalized);
  return normalized;
}
function revokeVerification(store, userId) {
  store.revokedUserIds = [...new Set([...store.revokedUserIds, Number(userId)])];
  const approvedRequest = store.requests.find((request) =>
    Number(request.user_id) === Number(userId) && request.status === 'approved');
  if (approvedRequest) {
    approvedRequest.status = 'revoked';
    approvedRequest.reviewed_at = now();
  }
}

function makeReferralCode(userId) {
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `KML${userId}${suffix}`;
}
function normalizeUserMeta(raw) {
  const users = raw?.users && typeof raw.users === 'object' ? raw.users : {};
  return { users };
}
async function loadUserMeta(force = false) {
  return normalizeUserMeta(await loadSystemJson('user_meta', () => ({ users: {} }), force));
}
async function saveUserMeta(meta) {
  const normalized = normalizeUserMeta(meta);
  await saveSystemJson('user_meta', normalized);
  return normalized;
}
function ensureUserMetaRecord(meta, userId) {
  const key = String(userId);
  let changed = false;
  if (!meta.users[key]) {
    meta.users[key] = {
      email: Number(userId) === OWNER_USER_ID ? LOGIN_NOTIFY_EMAIL.toLowerCase() : null,
      referralCode: makeReferralCode(userId),
      referredBy: null,
      referrals: [],
    };
    changed = true;
  }
  const rec = meta.users[key];
  if (!rec.referralCode) {
    rec.referralCode = makeReferralCode(userId);
    changed = true;
  }
  if (!Array.isArray(rec.referrals)) {
    rec.referrals = [];
    changed = true;
  }
  if (Number(userId) === OWNER_USER_ID && !rec.email) {
    rec.email = LOGIN_NOTIFY_EMAIL.toLowerCase();
    changed = true;
  }
  return { rec, changed };
}
function findUserIdByEmailInStores(email, meta, verifications) {
  const target = clean(email, 120).toLowerCase();
  if (!target) return null;
  for (const [uid, rec] of Object.entries(meta.users || {})) {
    if (String(rec?.email || '').toLowerCase() === target) return Number(uid);
  }
  if (target === LOGIN_NOTIFY_EMAIL.toLowerCase()) return OWNER_USER_ID;
  const verMatch = (verifications?.requests || []).find((r) => String(r.email || '').toLowerCase() === target);
  return verMatch ? Number(verMatch.user_id) : null;
}
function findUserIdByReferralCode(code, meta) {
  const target = clean(code, 40).toUpperCase();
  if (!target) return null;
  for (const [uid, rec] of Object.entries(meta.users || {})) {
    if (String(rec?.referralCode || '').toUpperCase() === target) return Number(uid);
  }
  return null;
}

app.use('/api', async (_req, _res, next) => {
  try { await loadVerifications(false); } catch {}
  next();
});

function isOwner(user) { return Number(user?.id) === OWNER_USER_ID; }
function isVerified(user) {
  const userId = Number(user?.id);
  return !!user && (userId === OWNER_USER_ID || (verifiedUserIds.has(userId) && !revokedUserIds.has(userId)));
}
function publicUser(user) { return user ? { ...user, verified: isVerified(user) } : user; }
function verificationRequestView(request) {
  return {
    id: request.id, userId: request.user_id, name: request.name, phone: request.phone,
    email: request.email, status: request.status, created: request.created, reviewedAt: request.reviewed_at,
  };
}
function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
async function getUser(id) {
  const { data, error } = await supabase.from('users').select('id,phone,name,about,photo,last_seen').eq('id', id).maybeSingle();
  if (error) throw error;
  return publicUser(data);
}
async function auth(req, res, next) {
  try {
    const payload = jwt.verify(parseCookies(req.headers.cookie).komal, JWT_SECRET, { algorithms: ['HS256'] });
    if (payload.purpose) return res.status(401).json({ error: 'Not signed in' });
    req.user = await getUser(payload.uid);
    if (!req.user) return res.status(401).json({ error: 'Not signed in' });
    next();
  } catch {
    res.status(401).json({ error: 'Not signed in' });
  }
}
function setSession(req, res, uid) {
  const token = jwt.sign({ uid }, JWT_SECRET, { algorithm: 'HS256', expiresIn: '60d' });
  res.cookie('komal', token, { httpOnly: true, sameSite: 'strict', secure: req.secure, maxAge: 60 * 24 * 3600 * 1000, path: '/' });
}
async function adminDashboardAuth(req, res, next) {
  const bearer = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
  if (!bearer) {
    return auth(req, res, () => {
      if (!isOwner(req.user)) return res.status(403).json({ error: 'Admin access required' });
      next();
    });
  }
  let payload;
  try {
    payload = jwt.verify(bearer[1], JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'Dashboard link expired. Reopen it from Settings.' });
  }
  if (payload.purpose !== 'admin-dashboard') {
    return res.status(401).json({ error: 'Invalid dashboard access link' });
  }
  if (!isOwner({ id: payload.uid })) return res.status(403).json({ error: 'Admin access required' });
  try {
    req.user = await getUser(payload.uid);
  } catch (error) {
    console.error('Could not authenticate dashboard access:', error.message);
    return res.status(500).json({ error: 'Could not verify dashboard access' });
  }
  if (!req.user) return res.status(401).json({ error: 'Dashboard owner account not found' });
  next();
}
function pubMsg(m) {
  if (!m) return m;
  const deleted = !!m.deleted_at;
  return {
    id: m.id, conv: m.conv_id, sender: m.sender, kind: deleted ? 'text' : m.kind,
    body: deleted ? '' : m.body, media: deleted ? null : m.media, w: m.w, h: m.h,
    created: m.created, delivered: m.delivered, edited: !!m.edited_at, deleted,
  };
}
async function sendKomalEmail({ to, subject, text }) {
  if (!RESEND_CONFIGURED) throw new Error('Resend email delivery is not configured');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: RESEND_FROM_EMAIL, to: [to], subject, text }),
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Resend API HTTP ${response.status}: ${result.message || result.error || 'Email could not be sent'}`);
}
async function sendLoginEmail(event) {
  const label = event.event_type === 'signup' ? 'New account registered' : 'New login';
  await sendKomalEmail({
    to: LOGIN_NOTIFY_EMAIL,
    subject: `[Komal] ${label}: ${event.name}`,
    text: `${label} on Komal\n\nName: ${event.name}\nPhone: ${event.phone}\nTime (UTC): ${event.logged_in_at}`,
  });
}
async function getPesapalAccessToken() {
  if (pesapalAccessToken && pesapalAccessTokenExpiresAt > Date.now() + 60000) return pesapalAccessToken;
  if (pesapalTokenRequest) return pesapalTokenRequest;
  pesapalTokenRequest = (async () => {
    const response = await fetch(`${PESAPAL_BASE_URL}/api/Auth/RequestToken`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ consumer_key: PESAPAL_CONSUMER_KEY, consumer_secret: PESAPAL_CONSUMER_SECRET }),
      signal: AbortSignal.timeout(10000),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || typeof result.token !== 'string' || !result.token) {
      throw new Error(`PesaPal authentication failed (HTTP ${response.status})`);
    }
    pesapalAccessToken = result.token;
    pesapalAccessTokenExpiresAt = Date.now() + (Number(result.expiryDate ? Date.parse(result.expiryDate) - Date.now() : 0) || 4 * 60 * 1000);
    return pesapalAccessToken;
  })();
  try { return await pesapalTokenRequest; }
  finally { pesapalTokenRequest = null; }
}
async function reportSuccessfulAuth(user, eventType) {
  const event = {
    user_id: user.id,
    name: user.name,
    phone: user.phone,
    event_type: eventType,
    logged_in_at: new Date().toISOString(),
  };
  const tasks = [
    ['Supabase login record', supabase.from('login_events').insert(event)],
    ['Resend login email', sendLoginEmail(event)],
  ];
  const results = await Promise.allSettled(tasks.map(([, task]) => task));
  results.forEach((result, index) => {
    if (result.status === 'rejected') console.error(`Failed to send ${tasks[index][0]}:`, result.reason?.message || result.reason);
    else if (result.value?.error) console.error(`Failed to send ${tasks[index][0]}:`, result.value.error.message);
  });
}
async function memberIds(convId) {
  const { data, error } = await supabase.from('members').select('user_id').eq('conv_id', convId);
  if (error) throw error;
  return (data || []).map((m) => m.user_id);
}
async function statusAudienceIds(userId) {
  const { data: ownMemberships, error: ownError } = await supabase.from('members').select('conv_id').eq('user_id', userId);
  if (ownError) throw ownError;
  const convIds = (ownMemberships || []).map((m) => m.conv_id);
  if (!convIds.length) return [userId];
  const { data: memberships, error } = await supabase.from('members').select('user_id').in('conv_id', convIds);
  if (error) throw error;
  const audience = [...new Set([userId, ...(memberships || []).map((m) => m.user_id)])];
  const [blocking, blockedBy] = await Promise.all([
    supabase.from('blocks').select('blocked_id').eq('blocker_id', userId),
    supabase.from('blocks').select('blocker_id').eq('blocked_id', userId),
  ]);
  if (blocking.error || blockedBy.error) throw blocking.error || blockedBy.error;
  const excluded = new Set([
    ...(blocking.data || []).map((row) => row.blocked_id),
    ...(blockedBy.data || []).map((row) => row.blocker_id),
  ]);
  return audience.filter((id) => id === userId || !excluded.has(id));
}
async function usersBlockEachOther(firstId, secondId) {
  const [first, second] = await Promise.all([
    supabase.from('blocks').select('blocker_id').eq('blocker_id', firstId).eq('blocked_id', secondId).maybeSingle(),
    supabase.from('blocks').select('blocker_id').eq('blocker_id', secondId).eq('blocked_id', firstId).maybeSingle(),
  ]);
  if (first.error || second.error) throw first.error || second.error;
  return !!(first.data || second.data);
}
async function sendPushToMembers(convId, sender, msg) {
  if (!PUSH_CONFIGURED) return;
  try {
    const ids = (await memberIds(convId)).filter((id) => id !== sender.id);
    if (!ids.length) return;
    const [{ data: subscriptions, error }, { data: conv }] = await Promise.all([
      supabase.from('push_subs').select('endpoint,user_id,p256dh,auth').in('user_id', ids),
      supabase.from('convs').select('type,name').eq('id', convId).single(),
    ]);
    if (error) throw error;
    const isEncrypted = typeof msg.body === 'string' && msg.body.startsWith('E2EE1:');
    const previewBody = isEncrypted
      ? '🔒 New encrypted message'
      : (msg.kind === 'image' ? `📷 ${msg.body || 'Photo'}` :
          msg.kind === 'file' ? `📎 ${msg.body || 'File'}` :
            msg.kind === 'location' ? 'Shared a location' :
              msg.kind === 'payment' ? 'Shared a money link' :
                msg.kind === 'contact' ? 'Shared a contact' : (msg.body || '').slice(0, 120));
    const payload = JSON.stringify({
      conv: convId,
      title: conv?.type === 'group' ? conv.name : sender.name,
      body: (conv?.type === 'group' ? `${sender.name}: ` : '') + previewBody,
    });
    await Promise.all((subscriptions || []).map(async (subscription) => {
      try {
        await webpush.sendNotification(
          { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
          payload,
          { TTL: 86400, urgency: 'high' },
        );
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          const { error: deleteError } = await supabase.from('push_subs').delete().eq('endpoint', subscription.endpoint);
          if (deleteError) console.error('Failed to remove expired push subscription:', deleteError.message);
        } else {
          console.error('Push notification failed:', error.message);
        }
      }
    }));
  } catch (error) {
    console.error('Push notification delivery failed:', error.message);
  }
}
async function sendPushToUser(userId, payload) {
  if (!PUSH_CONFIGURED) return;
  const { data: subscriptions, error } = await supabase.from('push_subs').select('endpoint,p256dh,auth').eq('user_id', userId);
  if (error) throw error;
  const ttl = payload.call && Number.isFinite(payload.expires)
    ? Math.max(0, Math.ceil((payload.expires - Date.now()) / 1000))
    : 86400;
  await Promise.all((subscriptions || []).map(async (subscription) => {
    try {
      await webpush.sendNotification(
        { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
        JSON.stringify(payload),
        { TTL: ttl, urgency: 'high' },
      );
    } catch (pushError) {
      if (pushError.statusCode === 404 || pushError.statusCode === 410) {
        const { error: deleteError } = await supabase.from('push_subs').delete().eq('endpoint', subscription.endpoint);
        if (deleteError) console.error('Failed to remove expired push subscription:', deleteError.message);
      } else console.error('Push notification failed:', pushError.message);
    }
  }));
}
async function markMissedCall(callId) {
  const endedAt = now();
  const { data: missed, error } = await supabase.from('calls')
    .update({ status: 'ended', outcome: 'missed', ended_at: endedAt, expires: endedAt })
    .eq('id', callId).eq('status', 'ringing').lte('expires', endedAt).select('callee,caller,video').maybeSingle();
  if (error) throw error;
  if (missed) {
    const message = missed.video ? 'Missed video call' : 'Missed voice call';
    const notifications = [
      [missed.callee, `${message}. Your call history was updated.`],
      [missed.caller, `No answer to your ${missed.video ? 'video' : 'voice'} call. Your call history was updated.`],
    ];
    for (const [userId, body] of notifications) {
      try {
        await sendPushToUser(userId, { missedCall: callId, title: 'Komal', body });
      } catch (pushError) {
        console.error('Missed call notification failed:', pushError.message);
      }
    }
    return { status: 'ended', outcome: 'missed', ended_at: endedAt };
  }
  const { data: current, error: currentError } = await supabase.from('calls')
    .select('status,outcome,ended_at').eq('id', callId).maybeSingle();
  if (currentError) throw currentError;
  return current;
}
async function convView(conv, uid) {
  const { data: memberRows, error: memberError } = await supabase.from('members').select('last_read,user_id').eq('conv_id', conv.id);
  if (memberError) throw memberError;
  const ids = (memberRows || []).map((m) => m.user_id);
  const { data: users, error: usersError } = ids.length
    ? await supabase.from('users').select('id,phone,name,about,photo,last_seen').in('id', ids)
    : { data: [], error: null };
  if (usersError) throw usersError;
  const { data: recent, error: recentError } = await supabase.from('messages').select('*')
    .eq('conv_id', conv.id).order('id', { ascending: false }).limit(100);
  if (recentError) throw recentError;
  const messageIds = (recent || []).map((message) => message.id);
  const { data: hiddenRows, error: hiddenError } = messageIds.length
    ? await supabase.from('hidden_messages').select('message_id').eq('user_id', uid).in('message_id', messageIds)
    : { data: [], error: null };
  if (hiddenError) throw hiddenError;
  const hiddenIds = new Set((hiddenRows || []).map((row) => row.message_id));
  const last = (recent || []).find((message) => !hiddenIds.has(message.id));
  const own = (memberRows || []).find((m) => m.user_id === uid);
  const unreadQuery = supabase.from('messages').select('id', { count: 'exact', head: true }).eq('conv_id', conv.id).gt('id', own?.last_read || 0).neq('sender', uid);
  const { count } = await unreadQuery;
  let peerRead = 0;
  if (conv.type === 'direct') {
    const other = (memberRows || []).find((m) => m.user_id !== uid);
    peerRead = other?.last_read || 0;
  }
  return { id: conv.id, type: conv.type, name: conv.name, created: conv.created, members: (users || []).map(publicUser), last: pubMsg(last), unread: count || 0, peerRead };
}

app.post('/api/register', authLimiter, async (req, res) => {
  try {
    const { phone, name, password, invite, email } = req.body || {};
    const p = normPhone(phone);
    if (!p) return res.status(400).json({ error: 'Enter a valid phone number with country code' });
    const n = clean(name, 40);
    if (!n) return res.status(400).json({ error: 'Please enter your name' });
    if (typeof password !== 'string' || password.length < 8 || password.length > 100) return res.status(400).json({ error: 'Password must be at least 8 characters' });

    const cleanEmail = email ? clean(email, 120).toLowerCase() : '';
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    const meta = await loadUserMeta(true);
    const verifications = await loadVerifications(true);
    if (cleanEmail) {
      const existingEmailUid = findUserIdByEmailInStores(cleanEmail, meta, verifications);
      if (existingEmailUid) return res.status(409).json({ error: 'That email is already linked to another Komal account.' });
    }

    const rawInvite = clean(invite, 40);
    let referrerUid = null;
    if (rawInvite) {
      if (INVITE && rawInvite.toLowerCase() === INVITE.toLowerCase()) {
        referrerUid = null;
      } else {
        referrerUid = findUserIdByReferralCode(rawInvite, meta);
        if (!referrerUid) {
          return res.status(400).json({ error: 'Invalid referral code. Check the code or leave it blank.' });
        }
      }
    } else if (INVITE) {
      return res.status(403).json({ error: 'Invalid invite code' });
    }

    const existing = await supabase.from('users').select('id').eq('phone', p).maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data) return res.status(409).json({ error: 'That number is already registered. Please log in.' });

    const { data, error } = await supabase.from('users').insert({
      phone: p, name: n, about: 'Komal is the future.',
      pass_hash: bcrypt.hashSync(password, 11), created: now(), last_seen: now(),
    }).select('id,name,phone').single();
    if (error) throw error;

    const { rec } = ensureUserMetaRecord(meta, data.id);
    if (cleanEmail) rec.email = cleanEmail;
    rec.referredBy = referrerUid || null;

    if (referrerUid && referrerUid !== data.id) {
      const { rec: refRec } = ensureUserMetaRecord(meta, referrerUid);
      if (!refRec.referrals.some((r) => Number(r.userId) === Number(data.id))) {
        refRec.referrals.push({ userId: data.id, name: data.name, created: now() });
      }
      if (refRec.referrals.length >= 5 && !verifiedUserIds.has(referrerUid) && !revokedUserIds.has(referrerUid)) {
        verifications.verifiedUserIds.push(referrerUid);
        await saveVerifications(verifications);
        try {
          await sendPushToUser(referrerUid, {
            title: 'Verification Tick Earned!',
            body: 'Congratulations! 5 people joined Komal using your referral code. Your verification tick is now active!',
            verificationApproved: true,
          });
        } catch (pushErr) {
          console.error('Failed to notify referrer of auto-verification:', pushErr.message);
        }
        if (refRec.email && RESEND_CONFIGURED) {
          try {
            await sendKomalEmail({
              to: refRec.email,
              subject: '[Komal] You Earned Your Verification Tick!',
              text: 'Congratulations! 5 people created a Komal account using your referral code, so your verification tick has been automatically activated. For any queries, contact moseticollins20@gmail.com.',
            });
          } catch (emailErr) {
            console.error('Failed to email referrer of auto-verification:', emailErr.message);
          }
        }
      }
    }
    await saveUserMeta(meta);

    await reportSuccessfulAuth(data, 'signup');
    setSession(req, res, data.id);
    res.json({ ok: true });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Could not create account' }); }
});
app.post('/api/login', authLimiter, async (req, res) => {
  const p = normPhone(req.body?.phone);
  const { data: row, error } = p
    ? await supabase.from('users').select('id,name,phone,pass_hash').eq('phone', p).maybeSingle()
    : { data: null, error: null };
  if (error) return res.status(500).json({ error: 'Database unavailable' });
  const dummy = bcrypt.hashSync('dummy-password', 11);
  const ok = bcrypt.compareSync(String(req.body?.password || ''), row?.pass_hash || dummy);
  if (!row || !ok) return res.status(401).json({ error: 'Wrong number or password' });
  await reportSuccessfulAuth(row, 'login');
  setSession(req, res, row.id);
  res.json({ ok: true });
});
app.post('/api/logout', (req, res) => { res.clearCookie('komal', { path: '/' }); res.json({ ok: true }); });

// ── Forgot password / 4-digit OTP recovery ───────────────────────────────────
app.post('/api/auth/forgot-password', authLimiter, async (req, res) => {
  try {
    const email = clean(req.body?.email, 120).toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    const [meta, verifications, otpStore] = await Promise.all([
      loadUserMeta(true),
      loadVerifications(true),
      loadSystemJson('otps', () => ({ challenges: {} }), true),
    ]);
    const userId = findUserIdByEmailInStores(email, meta, verifications);
    if (!userId) {
      return res.status(404).json({ error: 'No Komal account is linked to this email address.' });
    }
    const user = await getUser(userId);
    if (!user) return res.status(404).json({ error: 'Account not found.' });

    const otp = String(crypto.randomInt(1000, 10000));
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    otpStore.challenges = otpStore.challenges && typeof otpStore.challenges === 'object' ? otpStore.challenges : {};
    // Prune expired challenges
    const cutoff = now();
    for (const [k, v] of Object.entries(otpStore.challenges)) {
      if (!v || Math.max(v.expires || 0, v.tokenExpires || 0) < cutoff) delete otpStore.challenges[k];
    }
    otpStore.challenges[email] = {
      userId,
      email,
      otpHash,
      expires: cutoff + 10 * 60 * 1000,
      attempts: 0,
      verified: false,
      otpToken: null,
      tokenExpires: 0,
    };
    await saveSystemJson('otps', otpStore);

    await sendKomalEmail({
      to: email,
      subject: `[Komal] Your 4-digit OTP: ${otp}`,
      text: `Hello ${user.name},\n\nYour 4-digit Komal verification OTP is: ${otp}\n\nEnter this 4-digit code in Komal within 10 minutes to log in or reset your password.\nIf you did not request this, you can safely ignore this email.`,
    });
    res.json({ ok: true, message: 'A 4-digit OTP has been sent to your email.' });
  } catch (e) {
    console.error('Forgot password OTP error:', e.message);
    res.status(500).json({ error: 'Could not send OTP email right now. Please try again.' });
  }
});

app.post('/api/auth/verify-otp', authLimiter, async (req, res) => {
  try {
    const email = clean(req.body?.email, 120).toLowerCase();
    const otp = String(req.body?.otp || '').trim();
    if (!email || !/^\d{4}$/.test(otp)) {
      return res.status(400).json({ error: 'Enter your email and the 4-digit OTP.' });
    }
    const otpStore = await loadSystemJson('otps', () => ({ challenges: {} }), true);
    const challenge = otpStore.challenges?.[email];
    if (!challenge || challenge.expires < now()) {
      return res.status(400).json({ error: 'OTP expired or not found. Please request a new code.' });
    }
    if ((challenge.attempts || 0) >= 5) {
      return res.status(429).json({ error: 'Too many wrong attempts. Please request a new OTP.' });
    }
    const candidateHash = crypto.createHash('sha256').update(otp).digest('hex');
    if (candidateHash !== challenge.otpHash) {
      challenge.attempts = (challenge.attempts || 0) + 1;
      await saveSystemJson('otps', otpStore);
      return res.status(400).json({ error: 'Incorrect 4-digit OTP. Please try again.' });
    }
    const otpToken = crypto.randomBytes(24).toString('hex');
    challenge.verified = true;
    challenge.otpToken = otpToken;
    challenge.tokenExpires = now() + 10 * 60 * 1000;
    await saveSystemJson('otps', otpStore);
    const user = await getUser(challenge.userId);
    res.json({ ok: true, otpToken, name: user?.name || 'Komal user', phone: user?.phone || '' });
  } catch (e) {
    console.error('Verify OTP error:', e.message);
    res.status(500).json({ error: 'Could not verify OTP' });
  }
});

async function consumeVerifiedOtpToken(otpToken) {
  const token = String(otpToken || '').trim();
  if (!token) return null;
  const otpStore = await loadSystemJson('otps', () => ({ challenges: {} }), true);
  for (const [email, ch] of Object.entries(otpStore.challenges || {})) {
    if (ch && ch.verified && ch.otpToken === token && ch.tokenExpires >= now()) {
      delete otpStore.challenges[email];
      await saveSystemJson('otps', otpStore);
      return ch;
    }
  }
  return null;
}

app.post('/api/auth/otp-login', authLimiter, async (req, res) => {
  try {
    const ch = await consumeVerifiedOtpToken(req.body?.otpToken);
    if (!ch) return res.status(401).json({ error: 'Your OTP session expired. Please verify a new OTP.' });
    const user = await getUser(ch.userId);
    if (!user) return res.status(404).json({ error: 'Account not found' });
    await reportSuccessfulAuth(user, 'login');
    setSession(req, res, user.id);
    res.json({ ok: true });
  } catch (e) {
    console.error('OTP login error:', e.message);
    res.status(500).json({ error: 'Could not log in with OTP' });
  }
});

app.post('/api/auth/reset-password', authLimiter, async (req, res) => {
  try {
    const { otpToken, password, confirmPassword } = req.body || {};
    if (typeof password !== 'string' || password.length < 8 || password.length > 100) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match. Please confirm your new password.' });
    }
    const ch = await consumeVerifiedOtpToken(otpToken);
    if (!ch) return res.status(401).json({ error: 'Your OTP session expired. Please verify a new OTP.' });
    const passHash = bcrypt.hashSync(password, 11);
    const { data: user, error } = await supabase.from('users').update({ pass_hash: passHash }).eq('id', ch.userId).select('id,name,phone').maybeSingle();
    if (error || !user) return res.status(500).json({ error: 'Could not update password' });
    await reportSuccessfulAuth(user, 'login');
    setSession(req, res, user.id);
    res.json({ ok: true });
  } catch (e) {
    console.error('Reset password error:', e.message);
    res.status(500).json({ error: 'Could not reset password' });
  }
});

app.post('/api/payments/pesapal/order', auth, authLimiter, async (req, res) => {
  if (!PESAPAL_CONFIGURED) {
    return res.status(503).json({ error: 'PesaPal is not fully configured. Ask the Komal administrator to configure the server payment settings.' });
  }
  const payerName = clean(req.body?.name, 80);
  const payerEmail = clean(req.body?.email, 120).toLowerCase();
  const payerPhone = normPhone(req.body?.phone);
  const amountText = String(req.body?.amount ?? '').trim();
  const amount = Number(amountText);
  if (!payerName || !payerPhone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payerEmail)) {
    return res.status(400).json({ error: 'Enter the payer’s full name, a valid phone number, and a valid email address.' });
  }
  if (!/^\d+(?:\.\d{1,2})?$/.test(amountText) || !Number.isFinite(amount) || amount <= 0 || amount > 10000000) {
    return res.status(400).json({ error: `Enter an amount between 0.01 and 10000000 ${PESAPAL_CURRENCY}.` });
  }
  let callbackUrl;
  try {
    callbackUrl = new URL(PESAPAL_CALLBACK_URL);
    if (callbackUrl.protocol !== 'https:') throw new Error('HTTPS required');
  } catch {
    return res.status(503).json({ error: 'PESAPAL_CALLBACK_URL must be an HTTPS URL configured by the Komal administrator.' });
  }
  if (!/^[A-Z]{3}$/.test(PESAPAL_CURRENCY) || !/^[A-Z]{2}$/.test(PESAPAL_COUNTRY_CODE)) {
    return res.status(503).json({ error: 'PesaPal currency or country settings are invalid.' });
  }

  const [firstName, ...lastParts] = payerName.split(/\s+/);
  const lastName = lastParts.join(' ') || firstName;
  try {
    const token = await getPesapalAccessToken();
    const response = await fetch(`${PESAPAL_BASE_URL}/api/Transactions/SubmitOrderRequest`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        id: crypto.randomUUID(),
        currency: PESAPAL_CURRENCY,
        amount,
        description: 'Komal payment',
        callback_url: callbackUrl.toString(),
        notification_id: PESAPAL_IPN_ID,
        billing_address: {
          email_address: payerEmail,
          phone_number: payerPhone.slice(1),
          country_code: PESAPAL_COUNTRY_CODE,
          first_name: firstName,
          last_name: lastName,
        },
      }),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || typeof result.redirect_url !== 'string') {
      console.error('PesaPal order request failed:', `HTTP ${response.status}`);
      return res.status(502).json({ error: 'PesaPal could not create the payment request. Check the merchant configuration and try again.' });
    }
    const redirectUrl = new URL(result.redirect_url);
    if (redirectUrl.protocol !== 'https:' ||
        !(redirectUrl.hostname === 'pesapal.com' || redirectUrl.hostname.endsWith('.pesapal.com'))) {
      console.error('PesaPal returned an unexpected checkout URL host');
      return res.status(502).json({ error: 'PesaPal returned an invalid checkout link.' });
    }
    res.json({ ok: true, redirectUrl: redirectUrl.toString() });
  } catch (error) {
    console.error('PesaPal order request error:', error.message);
    res.status(502).json({ error: 'Could not reach PesaPal. Please try again later.' });
  }
});
const acknowledgePesapalIpn = (req, res) => {
  const orderTrackingId = clean(req.query.OrderTrackingId || req.body?.OrderTrackingId || req.body?.orderTrackingId, 120);
  const orderMerchantReference = clean(req.query.OrderMerchantReference || req.body?.OrderMerchantReference || req.body?.orderMerchantReference, 120);
  const orderNotificationType = clean(req.query.OrderNotificationType || req.body?.OrderNotificationType || req.body?.orderNotificationType, 40);
  if (!orderTrackingId || !orderMerchantReference) {
    return res.status(400).json({ error: 'PesaPal notification is missing the order reference.' });
  }
  res.json({
    orderNotificationType: orderNotificationType || 'IPNCHANGE',
    orderTrackingId,
    orderMerchantReference,
    status: 200,
  });
};
app.get('/api/payments/pesapal/ipn', acknowledgePesapalIpn);
app.post('/api/payments/pesapal/ipn', acknowledgePesapalIpn);

app.get('/api/me', auth, async (req, res) => {
  const meta = await loadUserMeta(false);
  const { rec, changed } = ensureUserMetaRecord(meta, req.user.id);
  if (changed) await saveUserMeta(meta);
  res.json({
    me: {
      ...req.user,
      email: rec.email || null,
      referralCode: rec.referralCode,
      referralCount: rec.referrals.length,
    },
  });
});
app.put('/api/me', auth, async (req, res) => {
  const name = clean(req.body?.name, 40) || req.user.name;
  const about = clean(req.body?.about, 140) || req.user.about;
  const nextEmail = req.body?.email !== undefined ? clean(req.body.email, 120).toLowerCase() : undefined;
  if (nextEmail !== undefined && nextEmail !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }
  const meta = await loadUserMeta(true);
  const verifications = await loadVerifications(false);
  if (nextEmail) {
    const ownerId = findUserIdByEmailInStores(nextEmail, meta, verifications);
    if (ownerId && ownerId !== req.user.id) {
      return res.status(409).json({ error: 'That email is already linked to another Komal account.' });
    }
  }
  const { error } = await supabase.from('users').update({ name, about }).eq('id', req.user.id);
  if (error) return res.status(500).json({ error: 'Could not update profile' });
  const { rec } = ensureUserMetaRecord(meta, req.user.id);
  if (nextEmail !== undefined) {
    rec.email = nextEmail || null;
  }
  await saveUserMeta(meta);
  req.user.name = name; req.user.about = about;
  res.json({
    me: {
      ...req.user,
      email: rec.email || null,
      referralCode: rec.referralCode,
      referralCount: rec.referrals.length,
    },
  });
});

app.get('/api/referrals/me', auth, async (req, res) => {
  const meta = await loadUserMeta(true);
  const { rec, changed } = ensureUserMetaRecord(meta, req.user.id);
  if (changed) await saveUserMeta(meta);
  res.json({
    code: rec.referralCode,
    count: rec.referrals.length,
    target: 5,
    verified: isVerified(req.user),
    referrals: rec.referrals.map((r) => ({ name: r.name, created: r.created })),
  });
});

// ── End-to-End Encryption Key Directory (Public keys + Zero-knowledge encrypted backup) ──
async function loadUserE2EE(userId) {
  return loadSystemJson(`e2ee/${userId}`, () => null, false);
}
app.get('/api/e2ee/me', auth, async (req, res) => {
  const record = await loadSystemJson(`e2ee/${req.user.id}`, () => null, true);
  res.json({ key: record });
});
app.post('/api/e2ee/key', auth, async (req, res) => {
  const { pubJwk, backup } = req.body || {};
  if (!pubJwk || pubJwk.kty !== 'EC' || pubJwk.crv !== 'P-256' || typeof pubJwk.x !== 'string' || typeof pubJwk.y !== 'string') {
    return res.status(400).json({ error: 'Invalid public encryption key' });
  }
  const existing = await loadSystemJson(`e2ee/${req.user.id}`, () => null, true);
  const record = {
    userId: req.user.id,
    pubJwk: { kty: 'EC', crv: 'P-256', x: pubJwk.x, y: pubJwk.y, ext: true },
    backup: backup && typeof backup === 'object' && typeof backup.ct === 'string' && typeof backup.iv === 'string' && typeof backup.salt === 'string'
      ? { salt: backup.salt, iv: backup.iv, ct: backup.ct }
      : (existing?.backup || null),
    updated: now(),
  };
  await saveSystemJson(`e2ee/${req.user.id}`, record);
  res.json({ ok: true, key: record });
});
app.get('/api/e2ee/keys/:convId', auth, async (req, res) => {
  const convId = Number(req.params.convId);
  if (!Number.isSafeInteger(convId) || convId <= 0) return res.status(400).json({ error: 'Invalid conversation' });
  const { data: membership } = await supabase.from('members').select('conv_id').eq('conv_id', convId).eq('user_id', req.user.id).maybeSingle();
  if (!membership) return res.status(404).json({ error: 'Conversation not found' });
  const ids = await memberIds(convId);
  const records = await Promise.all(ids.map(async (uid) => [uid, await loadUserE2EE(uid)]));
  const keys = {};
  for (const [uid, rec] of records) {
    if (rec?.pubJwk) keys[uid] = rec.pubJwk;
  }
  res.json({ keys, memberIds: ids });
});
app.post('/api/me/photo', auth, avatarUpload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  const file = crypto.randomBytes(16).toString('hex') + '.jpg';
  const uploaded = await supabase.storage.from('komal-backup').upload(`avatars/${file}`, req.file.buffer, { contentType: 'image/jpeg', upsert: false });
  if (uploaded.error) return res.status(500).json({ error: 'Could not upload photo' });
  await supabase.from('users').update({ photo: file }).eq('id', req.user.id);
  req.user.photo = file;
  res.json({ me: req.user });
});
app.get('/avatar/:file', auth, async (req, res) => {
  const file = req.params.file;
  if (!/^.+\.jpg$/.test(file)) return res.status(404).end();
  const { data, error } = await supabase.storage.from('komal-backup').download(`avatars/${file}`);
  if (error || !data) return res.status(404).end();
  res.set('Cache-Control', 'private, max-age=31536000, immutable').type('jpg').send(Buffer.from(await data.arrayBuffer()));
});

app.get('/api/users/lookup', auth, async (req, res) => {
  const p = normPhone(req.query.phone);
  if (!p) return res.status(400).json({ error: 'Enter a valid number with country code' });
  const { data, error } = await supabase.from('users').select('id,phone,name,about,photo,last_seen').eq('phone', p).maybeSingle();
  if (error) return res.status(500).json({ error: 'Database unavailable' });
  if (!data) return res.status(404).json({ error: 'No Komal user with that number yet. Invite them!' });
  res.json({ user: publicUser(data) });
});
app.get('/api/users/search', auth, async (req, res) => {
  const query = clean(req.query.q, 80);
  if (query.length < 2) return res.json({ users: [] });
  const phone = normPhone(query);
  let result;
  if (phone) {
    result = await supabase.from('users').select('id,phone,name,about,photo,last_seen').eq('phone', phone).limit(1);
  } else {
    const pattern = query.replace(/[\\%_]/g, '\\$&');
    result = await supabase.from('users').select('id,phone,name,about,photo,last_seen')
      .ilike('name', `%${pattern}%`).order('name').limit(20);
  }
  if (result.error) return res.status(500).json({ error: 'Could not search Komal users' });
  const ids = (result.data || []).map((user) => user.id);
  const [blocking, blockedBy] = await Promise.all([
    ids.length ? supabase.from('blocks').select('blocked_id').eq('blocker_id', req.user.id).in('blocked_id', ids) : { data: [], error: null },
    ids.length ? supabase.from('blocks').select('blocker_id').eq('blocked_id', req.user.id).in('blocker_id', ids) : { data: [], error: null },
  ]);
  if (blocking.error || blockedBy.error) return res.status(500).json({ error: 'Could not check search visibility' });
  const excluded = new Set([
    ...(blocking.data || []).map((row) => row.blocked_id),
    ...(blockedBy.data || []).map((row) => row.blocker_id),
  ]);
  res.json({ users: (result.data || []).filter((user) => user.id === req.user.id || !excluded.has(user.id)).map(publicUser) });
});

app.get('/api/blocks', auth, async (req, res) => {
  const { data: rows, error } = await supabase.from('blocks').select('blocked_id,created')
    .eq('blocker_id', req.user.id).order('created', { ascending: false });
  if (error) return res.status(500).json({ error: 'Could not load blocked contacts' });
  const ids = (rows || []).map((row) => row.blocked_id);
  const { data: users, error: usersError } = ids.length
    ? await supabase.from('users').select('id,name,phone,photo').in('id', ids)
    : { data: [], error: null };
  if (usersError) return res.status(500).json({ error: 'Could not load blocked contacts' });
  const byId = new Map((users || []).map((user) => [user.id, publicUser(user)]));
  res.json({ blocks: (rows || []).map((row) => ({ ...row, user: byId.get(row.blocked_id) || null })) });
});
app.post('/api/blocks', auth, async (req, res) => {
  let blockedId = Number(req.body?.userId);
  if (!Number.isSafeInteger(blockedId) || blockedId <= 0) {
    const phone = normPhone(req.body?.phone);
    if (!phone) return res.status(400).json({ error: 'Enter a valid phone number or choose a contact' });
    const { data: user, error: userError } = await supabase.from('users').select('id').eq('phone', phone).maybeSingle();
    if (userError) return res.status(500).json({ error: 'Could not find that contact' });
    if (!user) return res.status(404).json({ error: 'No Komal user with that number' });
    blockedId = user.id;
  }
  if (blockedId === req.user.id) return res.status(400).json({ error: 'You cannot block yourself' });
  const { data: user, error: userError } = await supabase.from('users').select('id').eq('id', blockedId).maybeSingle();
  if (userError) return res.status(500).json({ error: 'Could not find that contact' });
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { error } = await supabase.from('blocks').upsert({
    blocker_id: req.user.id, blocked_id: blockedId, created: now(),
  }, { onConflict: 'blocker_id,blocked_id' });
  if (error) return res.status(500).json({ error: 'Could not block that contact' });
  res.json({ ok: true });
});
app.delete('/api/blocks/:id', auth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid blocked contact' });
  const { data, error } = await supabase.from('blocks').delete().eq('blocker_id', req.user.id)
    .eq('blocked_id', id).select('blocked_id').maybeSingle();
  if (error) return res.status(500).json({ error: 'Could not unblock that contact' });
  if (!data) return res.status(404).json({ error: 'Blocked contact not found' });
  res.json({ ok: true });
});

app.get('/api/convs', auth, async (req, res) => {
  const { data: memberships, error } = await supabase.from('members').select('conv_id').eq('user_id', req.user.id);
  if (error) return res.status(500).json({ error: 'Database unavailable' });
  const { data: hidden, error: hiddenError } = await supabase.from('hidden_convs').select('conv_id').eq('user_id', req.user.id);
  if (hiddenError) return res.status(500).json({ error: 'Could not load hidden chats' });
  const hiddenIds = new Set((hidden || []).map((row) => row.conv_id));
  const ids = (memberships || []).map((m) => m.conv_id).filter((id) => !hiddenIds.has(id));
  const { data: convs } = await supabase.from('convs').select('*').in('id', ids);
  const views = [];
  for (const conv of convs || []) views.push(await convView(conv, req.user.id));
  res.json({ convs: views });
});
app.get('/api/convs/:id', auth, async (req, res) => {
  const id = Number(req.params.id);
  const membership = await supabase.from('members').select('conv_id').eq('conv_id', id).eq('user_id', req.user.id).maybeSingle();
  if (!membership.data) return res.status(404).json({ error: 'Not found' });
  const { data: conv } = await supabase.from('convs').select('*').eq('id', id).single();
  res.json({ conv: await convView(conv, req.user.id) });
});
app.post('/api/convs/direct', auth, async (req, res) => {
  const other = Number(req.body?.userId);
  if (!Number.isSafeInteger(other) || other <= 0) return res.status(400).json({ error: 'Invalid user' });
  if (other !== req.user.id) {
    try {
      if (await usersBlockEachOther(req.user.id, other)) return res.status(403).json({ error: 'This chat is unavailable because one of you blocked the other' });
    } catch { return res.status(500).json({ error: 'Could not check block settings' }); }
  }
  const otherUser = await supabase.from('users').select('id').eq('id', other).maybeSingle();
  if (!otherUser.data) return res.status(404).json({ error: 'User not found' });
  const key = [req.user.id, other].sort((a, b) => a - b).join(':');
  let { data: conv } = await supabase.from('convs').select('*').eq('direct_key', key).maybeSingle();
  if (!conv) {
    const created = await supabase.from('convs').insert({ type: 'direct', direct_key: key, created_by: req.user.id, created: now() }).select('*').single();
    if (created.error) return res.status(500).json({ error: 'Could not create chat' });
    conv = created.data;
    await supabase.from('members').insert([{ conv_id: conv.id, user_id: req.user.id }, { conv_id: conv.id, user_id: other }]);
  }
  const { error: hiddenError } = await supabase.from('hidden_convs').delete().eq('conv_id', conv.id);
  if (hiddenError) return res.status(500).json({ error: 'Could not reopen this chat' });
  res.json({ conv: await convView(conv, req.user.id) });
});
app.post('/api/convs/group', auth, async (req, res) => {
  const name = clean(req.body?.name, 40);
  const ids = [...new Set((Array.isArray(req.body?.memberIds) ? req.body.memberIds : []).map(Number).filter((id) => id && id !== req.user.id))].slice(0, 99);
  if (!name) return res.status(400).json({ error: 'Give the group a name' });
  if (!ids.length) return res.status(400).json({ error: 'Add at least one other person' });
  const created = await supabase.from('convs').insert({ type: 'group', name, created_by: req.user.id, created: now() }).select('*').single();
  if (created.error) return res.status(500).json({ error: 'Could not create group' });
  await supabase.from('members').insert([req.user.id, ...ids].map((user_id) => ({ conv_id: created.data.id, user_id })));
  res.json({ conv: await convView(created.data, req.user.id) });
});
app.delete('/api/convs/:id', auth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid conversation' });
  const { data: membership, error: membershipError } = await supabase.from('members').select('conv_id')
    .eq('conv_id', id).eq('user_id', req.user.id).maybeSingle();
  if (membershipError) return res.status(500).json({ error: 'Could not check chat membership' });
  if (!membership) return res.status(404).json({ error: 'Conversation not found' });
  const { error } = await supabase.from('hidden_convs').upsert({
    conv_id: id, user_id: req.user.id, hidden_at: now(),
  }, { onConflict: 'conv_id,user_id' });
  if (error) return res.status(500).json({ error: 'Could not delete this chat' });
  res.json({ ok: true });
});
app.get('/api/convs/:id/messages', auth, async (req, res) => {
  const id = Number(req.params.id);
  const membership = await supabase.from('members').select('conv_id').eq('conv_id', id).eq('user_id', req.user.id).maybeSingle();
  if (!membership.data) return res.status(404).json({ error: 'Not found' });
  const before = Number(req.query.before) || Number.MAX_SAFE_INTEGER;
  const limit = Math.min(Number(req.query.limit) || 40, 100);
  const { data, error } = await supabase.from('messages').select('*').eq('conv_id', id).lt('id', before).order('id', { ascending: false }).limit(limit);
  if (error) return res.status(500).json({ error: 'Database unavailable' });
  const rows = (data || []).reverse();
  const messageIds = rows.map((message) => message.id);
  const { data: hidden, error: hiddenError } = messageIds.length
    ? await supabase.from('hidden_messages').select('message_id').eq('user_id', req.user.id).in('message_id', messageIds)
    : { data: [], error: null };
  if (hiddenError) return res.status(500).json({ error: 'Could not load hidden messages' });
  const hiddenIds = new Set((hidden || []).map((row) => row.message_id));
  res.json({ messages: rows.filter((message) => !hiddenIds.has(message.id)).map(pubMsg), more: rows.length === limit });
});

app.post('/api/messages/send', auth, async (req, res) => {
  const convId = Number(req.body?.conv);
  const membership = await supabase.from('members').select('conv_id').eq('conv_id', convId).eq('user_id', req.user.id).maybeSingle();
  if (!membership.data) return res.status(404).json({ error: 'Conversation not found' });
  if (req.body?.kind === 'payment') return res.status(410).json({ error: 'Use the PesaPal checkout to make a payment.' });
  if (typeof req.body?.body !== 'string' || !req.body.body.startsWith('E2EE1:')) {
    return res.status(400).json({ error: 'Messages must be encrypted on your device before sending. Refresh Komal and try again.' });
  }
  const allowedKinds = new Set(['text', 'image', 'file', 'location', 'contact']);
  const kind = allowedKinds.has(req.body.kind) ? req.body.kind : 'text';
  if (kind === 'location' || kind === 'contact') {
    return res.status(400).json({ error: 'This message type must be encrypted by the Komal app before sending.' });
  }
  const { data: conversation, error: conversationError } = await supabase.from('convs').select('type').eq('id', convId).single();
  if (conversationError) return res.status(500).json({ error: 'Could not check conversation settings' });
  if (conversation.type === 'direct') {
    try {
      const ids = await memberIds(convId);
      const other = ids.find((id) => id !== req.user.id);
      if (other && await usersBlockEachOther(req.user.id, other)) return res.status(403).json({ error: 'Message not sent because one of you blocked the other' });
    } catch { return res.status(500).json({ error: 'Could not check block settings' }); }
  }
  const rawBodyStr = String(req.body.body || '');
  const bodyMax = rawBodyStr.startsWith('E2EE1:') ? 16000 : (kind === 'text' ? 4000 : 2000);
  let body = clean(req.body.body, bodyMax) || null;
  let media = null;
  if (kind === 'text' && !body) return res.status(400).json({ error: 'Message cannot be empty' });
  if (kind === 'image' || kind === 'file') {
    media = String(req.body.media || '');
    if (!/^[a-f0-9]{32}\.[a-z0-9]{1,10}$/.test(media)) return res.status(400).json({ error: 'Invalid attachment' });
    const { data: uploaded, error: mediaError } = await supabase.from('media').select('file,uploader').eq('file', media).maybeSingle();
    if (mediaError) return res.status(500).json({ error: 'Could not verify attachment' });
    if (!uploaded || uploaded.uploader !== req.user.id) return res.status(400).json({ error: 'Invalid attachment' });
    if (kind === 'image' && !/^image\/(jpeg|png|webp|gif)$/.test((await supabase.from('media').select('content_type').eq('file', media).maybeSingle()).data?.content_type || '')) {
      return res.status(400).json({ error: 'That image is not supported' });
    }
    if (!body && kind === 'file') {
      const { data: meta } = await supabase.from('media').select('file_name').eq('file', media).maybeSingle();
      body = meta?.file_name || 'File';
    }
  }
  const { error: unhideError } = await supabase.from('hidden_convs').delete().eq('conv_id', convId);
  if (unhideError) return res.status(500).json({ error: 'Could not reopen this chat' });
  const { data, error } = await supabase.from('messages').insert({
    conv_id: convId, sender: req.user.id, kind, body, media,
    w: Number(req.body.w) || null, h: Number(req.body.h) || null, created: now(), delivered: 0,
  }).select('*').single();
  if (error) return res.status(500).json({ error: 'Could not send message' });
  await supabase.from('members').update({ last_read: data.id }).eq('conv_id', convId).eq('user_id', req.user.id);
  await sendPushToMembers(convId, req.user, data);
  res.json({ message: pubMsg(data) });
});
app.post('/api/messages/read', auth, async (req, res) => {
  const convId = Number(req.body?.conv);
  const membership = await supabase.from('members').select('conv_id').eq('conv_id', convId).eq('user_id', req.user.id).maybeSingle();
  if (!membership.data) return res.status(404).json({ error: 'Conversation not found' });
  const { data: last } = await supabase.from('messages').select('id').eq('conv_id', convId).order('id', { ascending: false }).limit(1).maybeSingle();
  if (last) await supabase.from('members').update({ last_read: last.id }).eq('conv_id', convId).eq('user_id', req.user.id);
  res.json({ ok: true });
});
app.get('/api/convs/:id/typing', auth, async (req, res) => {
  const convId = Number(req.params.id);
  const { data: membership, error: membershipError } = await supabase.from('members').select('conv_id')
    .eq('conv_id', convId).eq('user_id', req.user.id).maybeSingle();
  if (membershipError) return res.status(500).json({ error: 'Could not check chat membership' });
  if (!membership) return res.status(404).json({ error: 'Conversation not found' });
  const { data: rows, error } = await supabase.from('typing_events').select('user_id,updated')
    .eq('conv_id', convId).neq('user_id', req.user.id).gt('updated', now() - 7000);
  if (error) return res.status(500).json({ error: 'Could not load typing status' });
  const ids = (rows || []).map((row) => row.user_id);
  const { data: users, error: usersError } = ids.length
    ? await supabase.from('users').select('id,name').in('id', ids)
    : { data: [], error: null };
  if (usersError) return res.status(500).json({ error: 'Could not load typing users' });
  const byId = new Map((users || []).map((user) => [user.id, publicUser(user)]));
  res.json({ typing: (rows || []).map((row) => byId.get(row.user_id)).filter(Boolean) });
});
app.post('/api/typing', auth, async (req, res) => {
  const convId = Number(req.body?.conv);
  const { data: membership, error: membershipError } = await supabase.from('members').select('conv_id')
    .eq('conv_id', convId).eq('user_id', req.user.id).maybeSingle();
  if (membershipError) return res.status(500).json({ error: 'Could not check chat membership' });
  if (!membership) return res.status(404).json({ error: 'Conversation not found' });
  if (req.body?.typing !== true) {
    const { error } = await supabase.from('typing_events').delete().eq('conv_id', convId).eq('user_id', req.user.id);
    if (error) return res.status(500).json({ error: 'Could not clear typing status' });
    return res.json({ ok: true });
  }
  const { data: previous, error: previousError } = await supabase.from('typing_events').select('updated')
    .eq('conv_id', convId).eq('user_id', req.user.id).maybeSingle();
  if (previousError) return res.status(500).json({ error: 'Could not check typing status' });
  const updated = now();
  const { error } = await supabase.from('typing_events').upsert({
    conv_id: convId, user_id: req.user.id, updated,
  }, { onConflict: 'conv_id,user_id' });
  if (error) return res.status(500).json({ error: 'Could not update typing status' });
  if (!previous || updated - previous.updated > 30000) {
    try {
      const recipients = (await memberIds(convId)).filter((id) => id !== req.user.id);
      await Promise.all(recipients.map((userId) => sendPushToUser(userId, {
        title: 'Komal', typing: convId, conv: convId, body: `${req.user.name} is typing a message.`,
      })));
    } catch (pushError) {
      console.error('Typing notification failed:', pushError.message);
    }
  }
  res.json({ ok: true });
});
app.patch('/api/messages/:id', auth, async (req, res) => {
  const id = Number(req.params.id);
  const rawBody = String(req.body?.body || '');
  if (!rawBody.startsWith('E2EE1:')) {
    return res.status(400).json({ error: 'Edited messages must be encrypted on your device before saving.' });
  }
  const body = clean(req.body?.body, rawBody.startsWith('E2EE1:') ? 16000 : 4000);
  if (!Number.isSafeInteger(id) || id <= 0 || !body) return res.status(400).json({ error: 'Write a message before saving' });
  const { data: message, error: messageError } = await supabase.from('messages').select('*').eq('id', id).maybeSingle();
  if (messageError) return res.status(500).json({ error: 'Could not load message' });
  if (!message || message.sender !== req.user.id) return res.status(404).json({ error: 'Message not found' });
  if (message.kind !== 'text' || message.deleted_at) return res.status(400).json({ error: 'Only text messages can be edited' });
  const { data: membership, error: membershipError } = await supabase.from('members').select('conv_id')
    .eq('conv_id', message.conv_id).eq('user_id', req.user.id).maybeSingle();
  if (membershipError) return res.status(500).json({ error: 'Could not check chat membership' });
  if (!membership) return res.status(404).json({ error: 'Conversation not found' });
  const { data, error } = await supabase.from('messages').update({ body, edited_at: now() })
    .eq('id', id).is('deleted_at', null).select('*').single();
  if (error) return res.status(500).json({ error: 'Could not edit message' });
  res.json({ message: pubMsg(data) });
});
app.delete('/api/messages/:id/for-me', auth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid message' });
  const { data: message, error: messageError } = await supabase.from('messages').select('id,conv_id').eq('id', id).maybeSingle();
  if (messageError) return res.status(500).json({ error: 'Could not load message' });
  if (!message) return res.status(404).json({ error: 'Message not found' });
  const { data: membership, error: membershipError } = await supabase.from('members').select('conv_id')
    .eq('conv_id', message.conv_id).eq('user_id', req.user.id).maybeSingle();
  if (membershipError) return res.status(500).json({ error: 'Could not check chat membership' });
  if (!membership) return res.status(404).json({ error: 'Conversation not found' });
  const { error } = await supabase.from('hidden_messages').upsert({
    message_id: id, user_id: req.user.id, hidden_at: now(),
  }, { onConflict: 'message_id,user_id' });
  if (error) return res.status(500).json({ error: 'Could not delete message for you' });
  res.json({ ok: true });
});
app.delete('/api/messages/:id/for-everyone', auth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid message' });
  const { data: message, error: messageError } = await supabase.from('messages').select('*').eq('id', id).maybeSingle();
  if (messageError) return res.status(500).json({ error: 'Could not load message' });
  if (!message || message.sender !== req.user.id) return res.status(404).json({ error: 'Message not found' });
  const { data: membership, error: membershipError } = await supabase.from('members').select('conv_id')
    .eq('conv_id', message.conv_id).eq('user_id', req.user.id).maybeSingle();
  if (membershipError) return res.status(500).json({ error: 'Could not check chat membership' });
  if (!membership) return res.status(404).json({ error: 'Conversation not found' });
  if (message.deleted_at) return res.status(409).json({ error: 'Message was already deleted' });
  if (now() - message.created > 30000 || message.created > now()) {
    return res.status(409).json({ error: 'Messages can only be deleted for everyone within 30 seconds' });
  }
  const { data, error } = await supabase.from('messages').update({ deleted_at: now(), body: null, media: null })
    .eq('id', id).eq('sender', req.user.id).is('deleted_at', null).select('*').maybeSingle();
  if (error) return res.status(500).json({ error: 'Could not delete message for everyone' });
  if (!data) return res.status(409).json({ error: 'Message could not be deleted for everyone' });
  res.json({ message: pubMsg(data) });
});

app.post('/api/upload', auth, async (req, res) => {
  const type = String(req.body?.type || '');
  const size = Number(req.body?.size);
  const purpose = String(req.body?.purpose || 'general');
  if (!UPLOAD_TYPES.has(type)) return res.status(415).json({ error: 'That file type is not supported' });
  const limit = purpose === 'ad' && type.startsWith('video/') ? MAX_AD_UPLOAD_BYTES : MAX_UPLOAD_BYTES;
  if (!Number.isSafeInteger(size) || size < 1 || size > limit) {
    return res.status(413).json({ error: purpose === 'ad' ? 'Ad videos must be 25 MB or smaller' : 'Files must be 10 MB or smaller' });
  }
  const fileName = clean(path.basename(String(req.body?.name || 'attachment')), 120) || 'attachment';
  const ext = path.extname(fileName).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 10) || '.bin';
  const file = crypto.randomBytes(16).toString('hex') + ext;
  const { data, error } = await supabase.storage.from('komal-backup').createSignedUploadUrl(`media/${file}`, { upsert: false });
  if (error || !data?.signedUrl) {
    console.error('Could not create signed upload URL:', error?.message || 'missing signed URL');
    return res.status(500).json({ error: 'Could not prepare file upload' });
  }
  const uploadUrl = data.signedUrl.startsWith('http') ? data.signedUrl : `${SUPABASE_URL}/storage/v1${data.signedUrl}`;
  res.json({ media: file, name: fileName, type, size, uploadUrl });
});
app.post('/api/upload/proxy', auth,
  express.raw({ type: 'application/octet-stream', limit: MAX_PROXY_UPLOAD_BYTES }),
  async (req, res) => {
    const type = String(req.query.type || '');
    const name = clean(path.basename(String(req.query.name || 'attachment')), 120) || 'attachment';
    const purpose = String(req.query.purpose || 'general');
    const fileBody = req.body;
    if (!UPLOAD_TYPES.has(type)) return res.status(415).json({ error: 'That file type is not supported' });
    const limit = purpose === 'ad' && type.startsWith('video/') ? MAX_AD_UPLOAD_BYTES : MAX_PROXY_UPLOAD_BYTES;
    if (!Buffer.isBuffer(fileBody) || fileBody.length < 1 || fileBody.length > limit) {
      return res.status(413).json({ error: limit === MAX_AD_UPLOAD_BYTES ? 'Ad videos must be 25 MB or smaller' : 'Server-assisted uploads must be 4 MB or smaller' });
    }
    const ext = path.extname(name).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 10) || '.bin';
    const file = crypto.randomBytes(16).toString('hex') + ext;
    const { error } = await supabase.storage.from('komal-backup').upload(`media/${file}`, fileBody, {
      contentType: type, cacheControl: '3600', upsert: false,
    });
    if (error) {
      console.error('Server-assisted Storage upload failed:', error.message);
      return res.status(502).json({ error: 'Could not upload file to Supabase Storage' });
    }
    res.json({ media: file, name, type, size: fileBody.length });
  });
app.post('/api/upload/complete', auth, async (req, res) => {
  const file = String(req.body?.media || '');
  const type = String(req.body?.type || '');
  const size = Number(req.body?.size);
  const purpose = String(req.body?.purpose || 'general');
  const name = clean(path.basename(String(req.body?.name || 'attachment')), 120) || 'attachment';
  const limit = purpose === 'ad' && type.startsWith('video/') ? MAX_AD_UPLOAD_BYTES : MAX_UPLOAD_BYTES;
  if (!/^[a-f0-9]{32}\.[a-z0-9]{1,10}$/.test(file) || !UPLOAD_TYPES.has(type) ||
      !Number.isSafeInteger(size) || size < 1 || size > limit) {
    return res.status(400).json({ error: 'Invalid uploaded file details' });
  }
  const { data: objects, error: listError } = await supabase.storage.from('komal-backup')
    .list('media', { search: file, limit: 100 });
  if (listError) return res.status(500).json({ error: 'Could not verify uploaded file' });
  const object = (objects || []).find((item) => item.name === file);
  const storedSize = Number(object?.metadata?.size);
  if (!object || (Number.isFinite(storedSize) && storedSize !== size)) {
    return res.status(409).json({ error: 'Upload is incomplete or file size does not match' });
  }
  const { error } = await supabase.from('media').insert({
    file, uploader: req.user.id, created: now(), file_name: name,
    content_type: type, file_size: size,
  });
  if (error) return res.status(500).json({ error: 'Could not save uploaded file' });
  res.json({ media: file, name, type, size });
});
app.get('/media/:file', auth, async (req, res) => {
  const file = req.params.file;
  if (!/^[a-f0-9]{32}\.[a-z0-9]{1,10}$/.test(file)) return res.status(404).end();
  const { data: media } = await supabase.from('media').select('uploader,file_name,content_type,file_size').eq('file', file).maybeSingle();
  if (!media) return res.status(404).end();
  const { data: message } = await supabase.from('messages').select('conv_id').eq('media', file).limit(1).maybeSingle();
  let allowed = media.uploader === req.user.id;
  if (!allowed && message) {
    const membership = await supabase.from('members').select('conv_id').eq('conv_id', message.conv_id).eq('user_id', req.user.id).maybeSingle();
    allowed = !!membership.data;
  }
  if (!allowed) {
    const { data: status } = await supabase.from('statuses').select('id,user_id,is_ad').eq('media', file)
      .gt('expires', now()).limit(1).maybeSingle();
    if (status) {
      if (status.is_ad) allowed = true;
      else try { allowed = (await statusAudienceIds(req.user.id)).includes(status.user_id); }
      catch { return res.status(500).end(); }
    }
  }
  if (!allowed && isOwner(req.user)) {
    const { data: adRequest, error } = await supabase.from('ad_requests').select('id').eq('media', file).limit(1).maybeSingle();
    if (error) return res.status(500).end();
    allowed = !!adRequest;
  }
  if (!allowed) return res.status(404).end();
  const contentType = media.content_type || ({ '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' })[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const fileSize = Number(media.file_size);
  if (/^image\//.test(contentType) && Number.isFinite(fileSize) && fileSize > 0 && fileSize <= MAX_UPLOAD_BYTES) {
    const { data: image, error: imageError } = await supabase.storage.from('komal-backup').download(`media/${file}`);
    if (imageError || !image) return res.status(404).end();
    const imageBytes = Buffer.from(await image.arrayBuffer());
    res.set({ 'Cache-Control': 'private, max-age=300', 'Content-Type': contentType, 'Content-Length': String(imageBytes.length) });
    return res.send(imageBytes);
  }
  const { data, error } = await supabase.storage.from('komal-backup').createSignedUrl(`media/${file}`, 600, {
    download: !/^(image|video|audio)\//.test(contentType),
  });
  if (error || !data?.signedUrl) return res.status(404).end();
  res.set('Cache-Control', 'private, no-store').redirect(302, data.signedUrl);
});

app.get('/api/statuses', auth, async (req, res) => {
  let audience;
  try { audience = await statusAudienceIds(req.user.id); }
  catch { return res.status(500).json({ error: 'Could not load status audience' }); }
  const [friends, ads] = await Promise.all([
    supabase.from('statuses')
      .select('id,user_id,kind,body,background,media,duration,created,expires,is_ad,ad_request_id')
      .in('user_id', audience).eq('is_ad', false).gt('expires', now()).order('created', { ascending: false }).limit(200),
    supabase.from('statuses')
      .select('id,user_id,kind,body,background,media,duration,created,expires,is_ad,ad_request_id')
      .eq('is_ad', true).gt('expires', now()).order('created', { ascending: false }).limit(100),
  ]);
  if (friends.error || ads.error) return res.status(500).json({ error: 'Could not load statuses' });
  const rows = [...(friends.data || []), ...(ads.data || [])]
    .sort((a, b) => b.created - a.created).slice(0, 250);
  const ids = [...new Set((rows || []).map((s) => s.user_id))];
  const { data: users, error: usersError } = ids.length
    ? await supabase.from('users').select('id,name,photo').in('id', ids)
    : { data: [], error: null };
  if (usersError) return res.status(500).json({ error: 'Could not load status authors' });
  const statusIds = (rows || []).map((status) => status.id);
  const { data: views, error: viewsError } = statusIds.length
    ? await supabase.from('status_views').select('status_id').eq('viewer_id', req.user.id).in('status_id', statusIds)
    : { data: [], error: null };
  if (viewsError) return res.status(500).json({ error: 'Could not load status views' });
  const { data: likes, error: likesError } = statusIds.length
    ? await supabase.from('status_likes').select('status_id,user_id').in('status_id', statusIds)
    : { data: [], error: null };
  if (likesError) return res.status(500).json({ error: 'Could not load status likes' });
  const viewed = new Set((views || []).map((view) => view.status_id));
  const liked = new Set((likes || []).filter((like) => like.user_id === req.user.id).map((like) => like.status_id));
  const likeCounts = new Map();
  for (const like of likes || []) likeCounts.set(like.status_id, (likeCounts.get(like.status_id) || 0) + 1);
  const byId = new Map((users || []).map((u) => [u.id, publicUser(u)]));
  res.json({ statuses: (rows || []).map((s) => ({
    ...s, viewedByMe: s.is_ad || s.user_id === req.user.id || viewed.has(s.id),
    likedByMe: liked.has(s.id), likeCount: likeCounts.get(s.id) || 0,
    user: s.is_ad
      ? (() => { const sender = byId.get(s.user_id); const firstName = String(sender?.name || 'Komal').trim().split(/\s+/)[0]; return { id: s.user_id, name: `${firstName} Ads`, photo: sender?.photo || null }; })()
      : byId.get(s.user_id) || null,
  })) });
});
app.post('/api/statuses/:id/view', auth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid status' });
  const { data: status, error: statusError } = await supabase.from('statuses')
    .select('id,user_id,is_ad').eq('id', id).gt('expires', now()).maybeSingle();
  if (statusError) return res.status(500).json({ error: 'Could not check status' });
  if (!status) return res.status(404).json({ error: 'Status has expired' });
  if (status.is_ad) return res.json({ ok: true });
  let audience;
  try { audience = await statusAudienceIds(req.user.id); }
  catch { return res.status(500).json({ error: 'Could not check status access' }); }
  if (!audience.includes(status.user_id)) return res.status(404).json({ error: 'Status not found' });
  const { error } = await supabase.from('status_views').upsert({
    status_id: id, viewer_id: req.user.id, viewed_at: now(),
  }, { onConflict: 'status_id,viewer_id' });
  if (error) return res.status(500).json({ error: 'Could not save status view' });
  res.json({ ok: true });
});
app.delete('/api/statuses/:id', auth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid status' });
  const { data: status, error: statusError } = await supabase.from('statuses')
    .select('id,user_id,is_ad').eq('id', id).maybeSingle();
  if (statusError) return res.status(500).json({ error: 'Could not load status' });
  if (!status || status.user_id !== req.user.id || status.is_ad) return res.status(404).json({ error: 'Status not found' });
  const { error } = await supabase.from('statuses').delete().eq('id', id).eq('user_id', req.user.id).eq('is_ad', false);
  if (error) return res.status(500).json({ error: 'Could not delete status' });
  res.json({ ok: true });
});
app.post('/api/statuses/:id/like', auth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid status' });
  const { data: status, error: statusError } = await supabase.from('statuses')
    .select('id,user_id,is_ad,expires').eq('id', id).gt('expires', now()).maybeSingle();
  if (statusError) return res.status(500).json({ error: 'Could not load status' });
  if (!status) return res.status(404).json({ error: 'Status not found' });
  if (!status.is_ad) {
    let audience;
    try { audience = await statusAudienceIds(req.user.id); }
    catch { return res.status(500).json({ error: 'Could not check status access' }); }
    if (!audience.includes(status.user_id)) return res.status(404).json({ error: 'Status not found' });
  }
  if (status.user_id === req.user.id) return res.status(400).json({ error: 'You cannot like your own status' });
  const { data: existing, error: existingError } = await supabase.from('status_likes').select('status_id')
    .eq('status_id', id).eq('user_id', req.user.id).maybeSingle();
  if (existingError) return res.status(500).json({ error: 'Could not check status like' });
  if (!existing) {
    const { error } = await supabase.from('status_likes').insert({ status_id: id, user_id: req.user.id, created: now() });
    if (error && error.code !== '23505') return res.status(500).json({ error: 'Could not like status' });
    if (!error) {
      try {
        await sendPushToUser(status.user_id, {
          title: 'Komal', statusLike: id, body: `${req.user.name} liked your status.`,
        });
      } catch (pushError) {
        console.error('Status-like notification failed:', pushError.message);
      }
    }
  }
  const { count, error: countError } = await supabase.from('status_likes').select('status_id', { count: 'exact', head: true }).eq('status_id', id);
  if (countError) return res.status(500).json({ error: 'Could not count status likes' });
  res.json({ liked: true, likeCount: count || 0 });
});
app.delete('/api/statuses/:id/like', auth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid status' });
  const { error } = await supabase.from('status_likes').delete().eq('status_id', id).eq('user_id', req.user.id);
  if (error) return res.status(500).json({ error: 'Could not remove status like' });
  const { count, error: countError } = await supabase.from('status_likes').select('status_id', { count: 'exact', head: true }).eq('status_id', id);
  if (countError) return res.status(500).json({ error: 'Could not count status likes' });
  res.json({ liked: false, likeCount: count || 0 });
});
app.post('/api/statuses', auth, async (req, res) => {
  const kind = req.body?.kind;
  const body = clean(req.body?.body, 500) || null;
  let media = null;
  if (!['text', 'image', 'video', 'audio'].includes(kind)) return res.status(400).json({ error: 'Unsupported status type' });
  if (kind === 'text' && !body) return res.status(400).json({ error: 'Write something for your status' });
  if (kind === 'video' && (!Number.isFinite(Number(req.body?.duration)) || Number(req.body.duration) <= 0 || Number(req.body.duration) > 45)) {
    return res.status(400).json({ error: 'Status videos must be 45 seconds or shorter' });
  }
  if (kind !== 'text') {
    media = String(req.body?.media || '');
    if (!/^[a-f0-9]{32}\.[a-z0-9]{1,10}$/.test(media)) return res.status(400).json({ error: 'Choose a photo, video, or audio track' });
    const { data: file, error } = await supabase.from('media').select('uploader,content_type,file_size').eq('file', media).maybeSingle();
    const prefix = kind === 'image' ? 'image/' : kind === 'video' ? 'video/' : 'audio/';
    if (error) return res.status(500).json({ error: 'Could not verify status media' });
    const fileSize = Number(file?.file_size);
    if (!file || file.uploader !== req.user.id || !file.content_type?.startsWith(prefix) ||
        !Number.isSafeInteger(fileSize) || fileSize < 1 || fileSize > MAX_UPLOAD_BYTES) {
      return res.status(400).json({ error: `Choose a valid ${kind} up to 10 MB` });
    }
  }
  const created = now();
  const { data, error } = await supabase.from('statuses').insert({
    user_id: req.user.id, kind, body, media,
    duration: kind === 'video' ? Number(req.body.duration) : null,
    background: ['forest', 'sunset', 'ocean', 'berry', 'gold'].includes(req.body?.background) ? req.body.background : 'forest',
    created, expires: created + 24 * 60 * 60 * 1000,
  }).select('id,user_id,kind,body,background,media,duration,created,expires,is_ad,ad_request_id').single();
  if (error) return res.status(500).json({ error: 'Could not post status' });
  res.json({ status: { ...data, user: { id: req.user.id, name: req.user.name, photo: req.user.photo } } });
});

app.get('/api/ad-requests', auth, async (req, res) => {
  const { data, error } = await supabase.from('ad_requests')
    .select('id,business_name,tagline,contact,media,status,created')
    .eq('user_id', req.user.id).order('created', { ascending: false }).limit(20);
  if (error) return res.status(500).json({ error: 'Could not load ad requests' });
  res.json({ requests: data || [] });
});
app.post('/api/admin/dashboard-ticket', auth, (req, res) => {
  if (!isOwner(req.user)) return res.status(403).json({ error: 'Admin access required' });
  const ticket = jwt.sign(
    { uid: req.user.id, purpose: 'admin-dashboard' },
    JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '30m' },
  );
  res.set('Cache-Control', 'no-store');
  res.json({ ticket });
});
app.get('/api/admin/user-stats', adminDashboardAuth, async (req, res) => {
  if (!isOwner(req.user)) return res.status(403).json({ error: 'Admin access required' });
  try {
    const dayMs = 24 * 60 * 60 * 1000;
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const days = Array.from({ length: 30 }, (_, index) => today.getTime() - (29 - index) * dayMs);
    const [totalResult, recentResult, dailyResults] = await Promise.all([
      supabase.from('users').select('id', { count: 'exact', head: true }),
      supabase.from('users').select('id,name,created').order('created', { ascending: false }).limit(8),
      Promise.all(days.map((start) => supabase.from('users')
        .select('id', { count: 'exact', head: true }).gte('created', start).lt('created', start + dayMs))),
    ]);
    const failedResult = [totalResult, recentResult, ...dailyResults].find((result) => result.error);
    if (failedResult) throw failedResult.error;
    const daily = days.map((start, index) => ({
      date: new Date(start).toISOString().slice(0, 10),
      count: dailyResults[index].count ?? 0,
    }));
    res.json({
      total: totalResult.count ?? 0,
      last30Days: daily.reduce((sum, day) => sum + day.count, 0),
      daily,
      recent: recentResult.data || [],
    });
  } catch (error) {
    console.error('Could not load admin user statistics:', error.message);
    res.status(500).json({ error: 'Could not load user statistics' });
  }
});
app.get('/api/admin/ad-requests', auth, async (req, res) => {
  if (!isOwner(req.user)) return res.status(403).json({ error: 'Admin access required' });
  const { data: requests, error } = await supabase.from('ad_requests')
    .select('id,user_id,business_name,tagline,contact,media,status,created')
    .order('created', { ascending: false }).limit(100);
  if (error) return res.status(500).json({ error: 'Could not load advertising requests' });
  const ids = [...new Set((requests || []).map((request) => request.user_id))];
  const { data: users, error: usersError } = ids.length
    ? await supabase.from('users').select('id,name,phone').in('id', ids)
    : { data: [], error: null };
  if (usersError) return res.status(500).json({ error: 'Could not load advertising request owners' });
  const byId = new Map((users || []).map((user) => [user.id, publicUser(user)]));
  res.json({ requests: (requests || []).map((request) => ({
    ...request, submittedBy: byId.get(request.user_id) || null,
  })) });
});
app.patch('/api/admin/ad-requests/:id', auth, async (req, res) => {
  if (!isOwner(req.user)) return res.status(403).json({ error: 'Admin access required' });
  const id = Number(req.params.id);
  const status = req.body?.status;
  if (!Number.isSafeInteger(id) || id <= 0 || !['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Choose a valid advertising decision' });
  }
  const { data: pending, error: pendingError } = await supabase.from('ad_requests')
    .select('id,user_id,business_name,tagline,media,status,created')
    .eq('id', id).eq('status', 'pending').maybeSingle();
  if (pendingError) return res.status(500).json({ error: 'Could not load advertising request' });
  if (!pending) return res.status(409).json({ error: 'This request is not pending review' });
  if (status === 'approved') {
    if (!pending.media) return res.status(400).json({ error: 'This request has no poster image to publish' });
    const { data: media, error: mediaError } = await supabase.from('media')
      .select('uploader,content_type').eq('file', pending.media).maybeSingle();
    if (mediaError) return res.status(500).json({ error: 'Could not verify ad poster image' });
    if (!media || media.uploader !== pending.user_id ||
        (!media.content_type?.startsWith('image/') && !media.content_type?.startsWith('video/'))) {
      return res.status(400).json({ error: 'The ad media is unavailable or invalid' });
    }
  }
  const approvedAt = status === 'approved' ? now() : null;
  const expires = approvedAt ? approvedAt + 30 * 24 * 60 * 60 * 1000 : null;
  const { data: request, error } = await supabase.from('ad_requests').update({
    status, approved_at: approvedAt, expires,
  }).eq('id', id).eq('status', 'pending')
    .select('id,user_id,business_name,tagline,media,status,created,approved_at,expires').maybeSingle();
  if (error) return res.status(500).json({ error: 'Could not update advertising request' });
  if (!request) return res.status(409).json({ error: 'This request is no longer pending review' });
  if (status === 'approved') {
    const { data: adMedia } = await supabase.from('media')
      .select('content_type').eq('file', request.media).maybeSingle();
    const kind = adMedia?.content_type?.startsWith('video/') ? 'video' : 'image';
    const { error: publishError } = await supabase.from('statuses').insert({
      user_id: request.user_id, kind, body: `${request.business_name}\n${request.tagline}`,
      media: request.media, duration: kind === 'video' ? 10 : null,
      created: approvedAt, expires, is_ad: true, ad_request_id: id,
    });
    if (publishError) {
      const { error: rollbackError } = await supabase.from('ad_requests').update({
        status: 'pending', approved_at: null, expires: null,
      }).eq('id', id).eq('status', 'approved');
      if (rollbackError) console.error('Could not roll back unpublished ad approval:', rollbackError.message);
      return res.status(500).json({ error: 'Could not publish the approved ad to statuses' });
    }
  }
  try {
    await sendPushToUser(request.user_id, {
      title: 'Komal', adRequestStatus: request.id,
      body: status === 'approved'
        ? `Your ad is approved and will appear in Updates for 30 days.`
        : `Your advertising request for ${request.business_name} was rejected.`,
    });
  } catch (pushError) {
    console.error('Advertising decision notification failed:', pushError.message);
  }
  res.json({ request });
});
app.delete('/api/admin/ad-requests/:id', auth, async (req, res) => {
  if (!isOwner(req.user)) return res.status(403).json({ error: 'Admin access required' });
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid advertising request' });
  const { data: request, error: requestError } = await supabase.from('ad_requests')
    .select('id').eq('id', id).maybeSingle();
  if (requestError) return res.status(500).json({ error: 'Could not load advertising request' });
  if (!request) return res.status(404).json({ error: 'Advertising request not found' });
  const { error: statusError } = await supabase.from('statuses').delete().eq('ad_request_id', id);
  if (statusError) return res.status(500).json({ error: 'Could not remove the published ad' });
  const { error } = await supabase.from('ad_requests').delete().eq('id', id);
  if (error) return res.status(500).json({ error: 'Could not delete the advertising request' });
  res.json({ ok: true });
});
app.post('/api/ad-requests', auth, async (req, res) => {
  const businessName = clean(req.body?.businessName, 80);
  const tagline = clean(req.body?.tagline, 160);
  const contact = clean(req.body?.contact, 120);
  const media = req.body?.media ? String(req.body.media) : null;
  if (!businessName || !tagline || !contact) return res.status(400).json({ error: 'Add your business name, message, and contact details' });
  if (!media || !/^[a-f0-9]{32}\.[a-z0-9]{1,10}$/.test(media)) return res.status(400).json({ error: 'Upload a poster image or video for your ad' });
  const { data: file, error: fileError } = await supabase.from('media')
    .select('uploader,content_type').eq('file', media).maybeSingle();
  if (fileError) return res.status(500).json({ error: 'Could not verify poster image' });
  if (!file || file.uploader !== req.user.id ||
      (!file.content_type?.startsWith('image/') && !file.content_type?.startsWith('video/'))) {
    return res.status(400).json({ error: 'Choose an image or video uploaded by you' });
  }
  const { data: pending, error: pendingError } = await supabase.from('ad_requests').select('id')
    .eq('user_id', req.user.id).eq('status', 'pending').limit(1);
  if (pendingError) return res.status(500).json({ error: 'Could not check existing ad requests' });
  if (pending?.length) return res.status(409).json({ error: 'You already have an ad request waiting for review' });
  const { data, error } = await supabase.from('ad_requests').insert({
    user_id: req.user.id, business_name: businessName, tagline, contact, media, status: 'pending', created: now(),
  }).select('id,business_name,tagline,contact,media,status,created').single();
  if (error) return res.status(500).json({ error: 'Could not submit ad request' });
  try {
    await sendPushToUser(OWNER_USER_ID, {
      title: 'New advertising request',
      body: `${businessName}: ${tagline}`,
      admin: 'ads',
    });
  } catch (pushError) {
    console.error('Advertising request notification failed:', pushError.message);
  }
  res.status(201).json({ request: data });
});

app.post('/api/verification/apply', auth, async (req, res) => {
  const store = await loadVerifications(true);
  if (isVerified(req.user)) {
    return res.status(400).json({ error: 'Your account is already verified' });
  }
  const email = clean(req.body?.email, 120).toLowerCase();
  const phone = normPhone(req.body?.phone || req.user.phone);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }
  if (!phone) {
    return res.status(400).json({ error: 'Please enter a valid phone number with country code' });
  }
  const pending = store.requests.find((r) => Number(r.user_id) === req.user.id && r.status === 'pending');
  if (pending) {
    return res.status(409).json({ error: 'Your verification request is already under review' });
  }

  const request = {
    id: crypto.randomUUID(),
    user_id: req.user.id,
    name: req.user.name,
    phone,
    email,
    status: 'pending',
    created: now(),
    reviewed_at: null,
  };
  store.requests.unshift(request);
  await saveVerifications(store);

  // Save applicant email to user_meta if they don't already have one linked
  try {
    const meta = await loadUserMeta(true);
    const { rec } = ensureUserMetaRecord(meta, req.user.id);
    if (!rec.email && !findUserIdByEmailInStores(email, meta, { requests: [] })) {
      rec.email = email;
    }
    await saveUserMeta(meta);
  } catch (metaErr) {
    console.error('Could not save applicant email metadata:', metaErr.message);
  }

  let emailSent = false;
  try {
    await sendKomalEmail({
      to: email,
      subject: '[Komal] Verification Under Review',
      text: 'Thank you for joining Komal. Your verification is under review. When it is ready, you will get a notification.',
    });
    emailSent = true;
  } catch (emailErr) {
    console.error('Failed to send verification acknowledgement email:', emailErr.message);
  }

  let ownerEmailSent = false;
  try {
    await sendKomalEmail({
      to: LOGIN_NOTIFY_EMAIL,
      subject: `[Komal] New Verification Request: ${req.user.name}`,
      text: [
        'New Verification Tick Request on Komal',
        '',
        `Name: ${req.user.name}`,
        `User ID: ${req.user.id}`,
        `Submitted Phone: ${phone}`,
        `Account Phone: ${req.user.phone}`,
        `Email: ${email}`,
        `Request ID: ${request.id}`,
        `Submitted At (UTC): ${new Date(request.created).toISOString()}`,
        '',
        'Open Komal Settings to review and approve or reject this request.',
      ].join('\n'),
    });
    ownerEmailSent = true;
  } catch (ownerEmailErr) {
    console.error('Failed to email owner about verification request:', ownerEmailErr.message);
  }

  try {
    await sendPushToUser(OWNER_USER_ID, {
      title: 'New verification request',
      body: `${req.user.name} (${phone}, ${email}) requested a verification tick.`,
      admin: 'verification',
    });
  } catch (pushErr) {
    console.error('Failed to notify owner about verification request:', pushErr.message);
  }

  res.status(201).json({
    ok: true, request: verificationRequestView(request), emailSent, ownerEmailSent,
    warning: [
      !ownerEmailSent && 'Your request was saved, but the Komal owner email could not be sent.',
      !emailSent && 'Your request was saved, but the confirmation email to you could not be sent.',
    ].filter(Boolean).join(' ') || null,
  });
});

app.get('/api/verification/status', auth, async (req, res) => {
  const store = await loadVerifications(true);
  const mine = store.requests.find((r) => Number(r.user_id) === req.user.id) || null;
  res.json({
    verified: isVerified(req.user),
    request: mine ? verificationRequestView(mine) : null,
  });
});

app.delete('/api/verification/me', auth, async (req, res) => {
  if (isOwner(req.user)) return res.status(403).json({ error: 'The owner account verification cannot be removed here' });
  const store = await loadVerifications(true);
  if (!isVerified(req.user)) return res.status(409).json({ error: 'Your account is not currently verified' });
  revokeVerification(store, req.user.id);
  await saveVerifications(store);
  res.json({ ok: true, verified: false });
});

app.get('/api/admin/verification-requests', auth, async (req, res) => {
  if (!isOwner(req.user)) return res.status(403).json({ error: 'Admin access required' });
  const store = await loadVerifications(true);
  const sorted = [...store.requests].sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 200);
  res.json({ requests: sorted.map(verificationRequestView) });
});

app.get('/api/admin/verified-users', auth, async (req, res) => {
  if (!isOwner(req.user)) return res.status(403).json({ error: 'Admin access required' });
  const store = await loadVerifications(true);
  const ids = store.verifiedUserIds.filter((id) =>
    id !== OWNER_USER_ID && !store.revokedUserIds.includes(id));
  if (!ids.length) return res.json({ users: [] });
  const { data, error } = await supabase.from('users').select('id,name,phone').in('id', ids).order('name');
  if (error) return res.status(500).json({ error: 'Could not load verified accounts' });
  res.json({ users: data || [] });
});

app.delete('/api/admin/verified-users/:id', auth, async (req, res) => {
  if (!isOwner(req.user)) return res.status(403).json({ error: 'Admin access required' });
  const userId = Number(req.params.id);
  if (!Number.isSafeInteger(userId) || userId <= 0 || userId === OWNER_USER_ID) {
    return res.status(400).json({ error: 'Choose a valid verified account' });
  }
  const { data: target, error: targetError } = await supabase.from('users')
    .select('id,name,phone').eq('id', userId).maybeSingle();
  if (targetError) return res.status(500).json({ error: 'Could not load verified account' });
  if (!target) return res.status(404).json({ error: 'Account not found' });
  const store = await loadVerifications(true);
  if (!isVerified(target)) return res.status(409).json({ error: 'This account is not currently verified' });
  revokeVerification(store, userId);
  await saveVerifications(store);

  try {
    await sendPushToUser(userId, {
      title: 'Verification update',
      body: 'The Komal owner removed your verification badge. You can apply again in Settings.',
      verificationUpdate: true,
      verificationApproved: false,
    });
  } catch (pushError) {
    console.error('Could not notify account about verification revocation:', pushError.message);
  }

  try {
    const meta = await loadUserMeta(true);
    const email = meta.users[String(userId)]?.email ||
      store.requests.find((request) => Number(request.user_id) === userId && request.email)?.email;
    if (email) {
      await sendKomalEmail({
        to: email,
        subject: '[Komal] Verification Badge Removed',
        text: 'The Komal owner removed your verification badge. You can submit a new verification request from Settings.',
      });
    }
  } catch (emailError) {
    console.error('Could not email account about verification revocation:', emailError.message);
  }
  res.json({ ok: true, user: publicUser(target) });
});

app.post('/api/admin/verification-requests/:id/review', auth, async (req, res) => {
  if (!isOwner(req.user)) return res.status(403).json({ error: 'Admin access required' });
  const id = String(req.params.id);
  const action = req.body?.action;
  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ error: 'Invalid review action' });
  }
  const store = await loadVerifications(true);
  const target = store.requests.find((r) => String(r.id) === id);
  if (!target) return res.status(404).json({ error: 'Verification request not found' });
  if (target.status !== 'pending') {
    return res.status(409).json({ error: `Request already ${target.status}` });
  }

  target.status = action === 'approve' ? 'approved' : 'rejected';
  target.reviewed_at = now();
  if (action === 'approve' && !store.verifiedUserIds.includes(Number(target.user_id))) {
    store.verifiedUserIds.push(Number(target.user_id));
  }
  if (action === 'approve') {
    store.revokedUserIds = store.revokedUserIds.filter((userId) => Number(userId) !== Number(target.user_id));
  }
  await saveVerifications(store);

  const request = verificationRequestView(target);
  let emailSent = false;
  try {
    await sendKomalEmail({
      to: request.email,
      subject: action === 'approve' ? '[Komal] Verification Approved' : '[Komal] Verification Update',
      text: action === 'approve'
        ? 'Your verification tick has arrived. For any queries, contact moseticollins20@gmail.com.'
        : 'Your verification request was not approved. You can review your request status in Komal Settings and apply again if appropriate.',
    });
    emailSent = true;
  } catch (emailErr) {
    console.error(`Failed to email applicant about ${action} verification request:`, emailErr.message);
  }

  try {
    await sendPushToUser(request.userId, {
      title: action === 'approve' ? 'Verification Approved' : 'Verification Update',
      body: action === 'approve'
        ? 'Your verification tick has arrived! Reload to see your badge.'
        : 'Your verification request was not approved. Open Settings for details.',
      verificationUpdate: true,
      verificationApproved: action === 'approve',
    });
  } catch (pushErr) {
    console.error(`Failed to notify applicant about ${action} verification request:`, pushErr.message);
  }

  res.json({
    ok: true, request, emailSent,
    warning: !emailSent ? 'The decision was saved, but the confirmation email could not be sent.' : null,
  });
});

app.get('/api/convs/:id/locations', auth, async (req, res) => {
  const convId = Number(req.params.id);
  const { data: membership } = await supabase.from('members').select('conv_id').eq('conv_id', convId).eq('user_id', req.user.id).maybeSingle();
  if (!membership) return res.status(404).json({ error: 'Conversation not found' });
  const { data, error } = await supabase.from('live_locations').select('user_id,lat,lon,updated,expires')
    .eq('conv_id', convId).gt('expires', now());
  if (error) return res.status(500).json({ error: 'Could not load live locations' });
  const ids = (data || []).map((location) => location.user_id);
  const { data: users, error: usersError } = ids.length
    ? await supabase.from('users').select('id,name').in('id', ids)
    : { data: [], error: null };
  if (usersError) return res.status(500).json({ error: 'Could not load location owners' });
  const byId = new Map((users || []).map((u) => [u.id, publicUser(u)]));
  res.json({ locations: (data || []).map((location) => ({ ...location, user: byId.get(location.user_id) })) });
});
app.post('/api/location/live', auth, async (req, res) => {
  const convId = Number(req.body?.conv);
  const { data: membership } = await supabase.from('members').select('conv_id').eq('conv_id', convId).eq('user_id', req.user.id).maybeSingle();
  if (!membership) return res.status(404).json({ error: 'Conversation not found' });
  if (req.body?.stop === true) {
    const { error } = await supabase.from('live_locations').delete().eq('conv_id', convId).eq('user_id', req.user.id);
    if (error) return res.status(500).json({ error: 'Could not stop location sharing' });
    return res.json({ ok: true });
  }
  const lat = Number(req.body?.lat), lon = Number(req.body?.lon);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    return res.status(400).json({ error: 'Invalid location coordinates' });
  }
  const updated = now();
  const { error } = await supabase.from('live_locations').upsert({
    conv_id: convId, user_id: req.user.id, lat, lon, updated, expires: updated + 60 * 60 * 1000,
  }, { onConflict: 'conv_id,user_id' });
  if (error) return res.status(500).json({ error: 'Could not share live location' });
  res.json({ ok: true, expires: updated + 60 * 60 * 1000 });
});

app.get('/api/calls/history', auth, async (req, res) => {
  const [outgoing, incoming] = await Promise.all([
    supabase.from('calls').select('*').eq('caller', req.user.id).order('created', { ascending: false }).limit(100),
    supabase.from('calls').select('*').eq('callee', req.user.id).order('created', { ascending: false }).limit(100),
  ]);
  if (outgoing.error || incoming.error) return res.status(500).json({ error: 'Could not load call history' });
  const byCall = new Map([...(outgoing.data || []), ...(incoming.data || [])].map((call) => [call.id, call]));
  const calls = [...byCall.values()].sort((a, b) => b.created - a.created).slice(0, 100);
  for (const call of calls) {
    if (call.status === 'ringing' && call.expires <= now()) {
      try {
        const latest = await markMissedCall(call.id);
        if (!latest) return res.status(404).json({ error: 'Call not found' });
        Object.assign(call, latest);
      } catch { return res.status(500).json({ error: 'Could not update expired call history' }); }
    }
  }
  const peerIds = [...new Set(calls.map((call) => call.caller === req.user.id ? call.callee : call.caller))];
  const { data: users, error: usersError } = peerIds.length
    ? await supabase.from('users').select('id,name,photo').in('id', peerIds)
    : { data: [], error: null };
  if (usersError) return res.status(500).json({ error: 'Could not load call participants' });
  const peers = new Map((users || []).map((user) => [user.id, publicUser(user)]));
  res.json({ calls: calls.map((call) => ({
    id: call.id, conv: call.conv_id, video: call.video, status: call.status,
    outcome: call.outcome || (call.status === 'ended' ? 'completed' : call.status),
    incoming: call.callee === req.user.id, created: call.created,
    peer: peers.get(call.caller === req.user.id ? call.callee : call.caller) || null,
  })) });
});
app.get('/api/calls/scheduled', auth, async (req, res) => {
  const [created, received] = await Promise.all([
    supabase.from('scheduled_calls').select('*').eq('scheduler_id', req.user.id).eq('status', 'scheduled'),
    supabase.from('scheduled_calls').select('*').eq('recipient_id', req.user.id).eq('status', 'scheduled'),
  ]);
  if (created.error || received.error) return res.status(500).json({ error: 'Could not load scheduled calls' });
  const calls = [...new Map([...(created.data || []), ...(received.data || [])].map((call) => [call.id, call])).values()]
    .sort((a, b) => a.scheduled_at - b.scheduled_at);
  const peerIds = [...new Set(calls.map((call) => call.scheduler_id === req.user.id ? call.recipient_id : call.scheduler_id))];
  const { data: users, error: usersError } = peerIds.length
    ? await supabase.from('users').select('id,name,photo').in('id', peerIds)
    : { data: [], error: null };
  if (usersError) return res.status(500).json({ error: 'Could not load scheduled call contacts' });
  const peers = new Map((users || []).map((user) => [user.id, publicUser(user)]));
  res.json({ calls: calls.map((call) => ({
    id: call.id, conv: call.conv_id, video: call.video, scheduledAt: call.scheduled_at,
    mine: call.scheduler_id === req.user.id,
    peer: peers.get(call.scheduler_id === req.user.id ? call.recipient_id : call.scheduler_id) || null,
  })) });
});
app.post('/api/calls/scheduled', auth, async (req, res) => {
  const convId = Number(req.body?.conv);
  const scheduledAt = Number(req.body?.scheduledAt);
  if (!Number.isSafeInteger(scheduledAt) || scheduledAt < now() + 60000 || scheduledAt > now() + 90 * 86400000) {
    return res.status(400).json({ error: 'Choose a time at least one minute from now and within 90 days' });
  }
  const { data: conversation, error: conversationError } = await supabase.from('convs')
    .select('id,type').eq('id', convId).maybeSingle();
  if (conversationError) return res.status(500).json({ error: 'Could not check conversation' });
  if (!conversation || conversation.type !== 'direct') return res.status(400).json({ error: 'Calls can only be scheduled in direct chats' });
  const { data: members, error: membersError } = await supabase.from('members').select('user_id').eq('conv_id', convId);
  if (membersError) return res.status(500).json({ error: 'Could not check call participants' });
  const ids = (members || []).map((member) => member.user_id);
  if (!ids.includes(req.user.id)) return res.status(404).json({ error: 'Conversation not found' });
  const recipient = ids.find((id) => id !== req.user.id);
  if (!recipient) return res.status(400).json({ error: 'Cannot schedule a call with yourself' });
  try {
    if (await usersBlockEachOther(req.user.id, recipient)) return res.status(403).json({ error: 'This call cannot be scheduled because one of you blocked the other' });
  } catch { return res.status(500).json({ error: 'Could not check block settings' }); }
  const { data, error } = await supabase.from('scheduled_calls').insert({
    scheduler_id: req.user.id, recipient_id: recipient, conv_id: convId,
    video: req.body?.video === true, scheduled_at: scheduledAt, status: 'scheduled', created: now(),
  }).select('id,conv_id,video,scheduled_at').single();
  if (error) return res.status(500).json({ error: 'Could not schedule call' });
  try {
    const when = new Date(data.scheduled_at).toLocaleString();
    await sendPushToUser(recipient, {
      schedule: data.id, conv: convId, title: 'Komal',
      body: `${req.user.name} scheduled a ${data.video ? 'video' : 'voice'} call with you for ${when}.`,
    });
  } catch (pushError) {
    console.error('Scheduled call notification failed:', pushError.message);
  }
  res.json({ call: { id: data.id, conv: data.conv_id, video: data.video, scheduledAt: data.scheduled_at } });
});
app.delete('/api/calls/scheduled/:id', auth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid scheduled call' });
  const { data, error } = await supabase.from('scheduled_calls').update({ status: 'cancelled' })
    .eq('id', id).eq('scheduler_id', req.user.id).eq('status', 'scheduled').select('id').maybeSingle();
  if (error) return res.status(500).json({ error: 'Could not cancel scheduled call' });
  if (!data) return res.status(404).json({ error: 'Scheduled call not found' });
  res.json({ ok: true });
});
app.get('/api/cron/reminders', async (req, res) => {
  if (!CRON_SECRET) return res.status(503).json({ error: 'Call reminders are not configured' });
  if (req.get('authorization') !== `Bearer ${CRON_SECRET}`) return res.status(401).json({ error: 'Unauthorized' });
  if (!PUSH_CONFIGURED) return res.status(503).json({ error: 'Push notifications are not configured' });
  const timestamp = now();
  const { data: expiredCalls, error: expiredError } = await supabase.from('calls').select('id')
    .eq('status', 'ringing').lte('expires', timestamp).limit(100);
  if (expiredError) return res.status(500).json({ error: 'Could not load expired calls' });
  for (const call of expiredCalls || []) {
    try { await markMissedCall(call.id); }
    catch { return res.status(500).json({ error: 'Could not mark expired call as missed' }); }
  }
  const { data: due, error } = await supabase.from('scheduled_calls').select('*')
    .eq('status', 'scheduled').lte('scheduled_at', timestamp).order('scheduled_at', { ascending: true }).limit(100);
  if (error) return res.status(500).json({ error: 'Could not load due call reminders' });
  let sent = 0;
  for (const call of due || []) {
    const { data: claimed, error: claimError } = await supabase.from('scheduled_calls').update({ status: 'sending' })
      .eq('id', call.id).eq('status', 'scheduled').select('id').maybeSingle();
    if (claimError) return res.status(500).json({ error: 'Could not claim due call reminder' });
    if (!claimed) continue;
    const [scheduler, recipient] = await Promise.all([getUser(call.scheduler_id), getUser(call.recipient_id)]);
    if (!scheduler || !recipient) continue;
    const notifications = [
      [scheduler.id, { schedule: call.id, conv: call.conv_id, title: 'Komal', body: `Call reminder: it is time to call ${recipient.name}.` }],
      [recipient.id, { schedule: call.id, conv: call.conv_id, title: 'Komal', body: `Call reminder: it is time for your scheduled call with ${scheduler.name}.` }],
    ];
    for (const [userId, payload] of notifications) {
      try { await sendPushToUser(userId, payload); }
      catch (pushError) { console.error('Scheduled call notification failed:', pushError.message); }
    }
    const { error: completeError } = await supabase.from('scheduled_calls').update({ status: 'sent' })
      .eq('id', call.id).eq('status', 'sending');
    if (completeError) return res.status(500).json({ error: 'Could not finish call reminder' });
    sent++;
  }
  res.json({ sent });
});
app.post('/api/calls', auth, async (req, res) => {
  const convId = Number(req.body?.conv);
  const { data: conversation, error: conversationError } = await supabase.from('convs').select('id,type').eq('id', convId).maybeSingle();
  if (conversationError) return res.status(500).json({ error: 'Could not check conversation' });
  if (!conversation || conversation.type !== 'direct') return res.status(400).json({ error: 'Calls are available in direct chats only' });
  const { data: members, error: membersError } = await supabase.from('members').select('user_id').eq('conv_id', convId);
  if (membersError) return res.status(500).json({ error: 'Could not check call participants' });
  const ids = (members || []).map((m) => m.user_id);
  if (!ids.includes(req.user.id)) return res.status(404).json({ error: 'Conversation not found' });
  const callee = ids.find((id) => id !== req.user.id);
  if (!callee) return res.status(400).json({ error: 'Cannot call yourself' });
  try {
    if (await usersBlockEachOther(req.user.id, callee)) return res.status(403).json({ error: 'This call cannot be placed because one of you blocked the other' });
  } catch { return res.status(500).json({ error: 'Could not check block settings' }); }
  const created = now();
  const call = {
    id: crypto.randomUUID(), conv_id: convId, caller: req.user.id, callee,
    video: req.body?.video === true, status: 'ringing', created, expires: created + CALL_RING_TIMEOUT_MS,
  };
  const { error } = await supabase.from('calls').insert(call);
  if (error) return res.status(500).json({ error: 'Could not start call' });
  try {
    await sendPushToUser(callee, {
      call: call.id,
      conv: convId,
      video: call.video,
      expires: call.expires,
      callerName: req.user.name,
      title: `${call.video ? 'Video' : 'Voice'} call from ${req.user.name}`,
      body: `${req.user.name} is calling you on Komal`,
    });
  } catch (pushError) { console.error('Call notification failed:', pushError.message); }
  res.json({ call: { id: call.id, conv: convId, callee, video: call.video, status: call.status } });
});
app.get('/api/calls/ice-servers', auth, (_req, res) => {
  res.json({ iceServers: CALL_ICE_SERVERS });
});
app.get('/api/calls/incoming', auth, async (req, res) => {
  const { data, error } = await supabase.from('calls').select('id,conv_id,caller,video,created,expires')
    .eq('callee', req.user.id).eq('status', 'ringing').gt('expires', now()).order('created', { ascending: false }).limit(1).maybeSingle();
  if (error) return res.status(500).json({ error: 'Could not check incoming calls' });
  const caller = data ? await getUser(data.caller) : null;
  res.json({ call: data ? { id: data.id, conv: data.conv_id, video: data.video, expires: data.expires, caller: caller && { id: caller.id, name: caller.name } } : null });
});
app.post('/api/calls/:id/accept', auth, async (req, res) => {
  const { data: call, error: findError } = await supabase.from('calls').select('id,caller,callee,status,expires')
    .eq('id', req.params.id).maybeSingle();
  if (findError) return res.status(500).json({ error: 'Could not find call' });
  if (!call || call.callee !== req.user.id || call.status !== 'ringing' || call.expires <= now()) {
    return res.status(404).json({ error: 'Call is no longer available' });
  }
  try {
    if (await usersBlockEachOther(call.caller, call.callee)) return res.status(403).json({ error: 'This call cannot be answered because one of you blocked the other' });
  } catch { return res.status(500).json({ error: 'Could not check block settings' }); }
  const { data: accepted, error } = await supabase.from('calls')
    .update({ status: 'active', expires: now() + CALL_ACTIVE_TIMEOUT_MS })
    .eq('id', call.id).eq('status', 'ringing').gt('expires', now()).select('id').maybeSingle();
  if (error) return res.status(500).json({ error: 'Could not answer call' });
  if (!accepted) return res.status(409).json({ error: 'Call is no longer available' });
  res.json({ ok: true });
});
app.patch('/api/calls/:id/video', auth, async (req, res) => {
  const { data: call, error: callError } = await supabase.from('calls')
    .select('id,caller,callee,status,expires').eq('id', req.params.id).maybeSingle();
  if (callError) return res.status(500).json({ error: 'Could not check call' });
  if (!call || (call.caller !== req.user.id && call.callee !== req.user.id) ||
      call.status === 'ended' || call.expires <= now()) {
    return res.status(404).json({ error: 'Call is no longer available' });
  }
  const { error } = await supabase.from('calls').update({ video: true }).eq('id', call.id);
  if (error) return res.status(500).json({ error: 'Could not update call type' });
  res.json({ ok: true });
});
app.get('/api/calls/:id/signals', auth, async (req, res) => {
  const { data: call, error: callError } = await supabase.from('calls').select('id,caller,callee,status,outcome,expires').eq('id', req.params.id).maybeSingle();
  if (callError) return res.status(500).json({ error: 'Could not check call' });
  if (!call || (call.caller !== req.user.id && call.callee !== req.user.id)) return res.status(404).json({ error: 'Call not found' });
  if (call.status === 'ringing' && call.expires <= now()) {
    try {
      const latest = await markMissedCall(call.id);
      if (!latest) return res.status(404).json({ error: 'Call not found' });
      Object.assign(call, latest);
    } catch { return res.status(500).json({ error: 'Could not finish expired call' }); }
  }
  const after = Math.max(0, Number(req.query.after) || 0);
  const { data: signals, error } = await supabase.from('call_signals').select('id,signal').eq('call_id', call.id)
    .neq('sender', req.user.id).gt('id', after).order('id', { ascending: true }).limit(100);
  if (error) return res.status(500).json({ error: 'Could not receive call signals' });
  res.json({ status: call.status, outcome: call.outcome || null, signals: signals || [] });
});
app.post('/api/calls/:id/signals', auth, async (req, res) => {
  const { data: call, error: callError } = await supabase.from('calls').select('id,caller,callee,status,expires').eq('id', req.params.id).maybeSingle();
  if (callError) return res.status(500).json({ error: 'Could not check call' });
  if (!call || (call.caller !== req.user.id && call.callee !== req.user.id) || call.status === 'ended' || call.expires <= now()) {
    return res.status(404).json({ error: 'Call is no longer available' });
  }
  const signal = req.body?.signal;
  if (!signal || !['offer', 'answer', 'candidate'].includes(signal.type) ||
      Buffer.byteLength(JSON.stringify(signal)) > 20000) return res.status(400).json({ error: 'Invalid call signal' });
  const { error } = await supabase.from('call_signals').insert({ call_id: call.id, sender: req.user.id, signal, created: now() });
  if (error) return res.status(500).json({ error: 'Could not send call signal' });
  res.json({ ok: true });
});
app.post('/api/calls/:id/end', auth, async (req, res) => {
  const { data: call, error: findError } = await supabase.from('calls').select('id,caller,callee,status,expires').eq('id', req.params.id).maybeSingle();
  if (findError) return res.status(500).json({ error: 'Could not find call' });
  if (!call || (call.caller !== req.user.id && call.callee !== req.user.id)) return res.status(404).json({ error: 'Call not found' });
  if (call.status === 'ended') return res.json({ ok: true });
  if (call.status === 'ringing' && call.expires <= now()) {
    try { await markMissedCall(call.id); }
    catch { return res.status(500).json({ error: 'Could not mark unanswered call as missed' }); }
    return res.json({ ok: true });
  }
  const endedAt = now();
  const outcome = call.status === 'active' ? 'completed' : call.callee === req.user.id ? 'declined' : 'cancelled';
  const { error } = await supabase.from('calls').update({ status: 'ended', outcome, ended_at: endedAt, expires: endedAt }).eq('id', call.id);
  if (error) return res.status(500).json({ error: 'Could not end call' });
  const { error: signalError } = await supabase.from('call_signals').delete().eq('call_id', call.id);
  if (signalError) console.error('Could not remove call signals:', signalError.message);
  const otherParty = call.caller === req.user.id ? call.callee : call.caller;
  try {
    await sendPushToUser(otherParty, {
      callEnded: call.id, title: 'Komal', body: `${req.user.name} ended the call. Your call history was updated.`,
    });
  } catch (pushError) {
    console.error('Call-ended notification failed:', pushError.message);
  }
  res.json({ ok: true });
});

app.get('/api/push/key', auth, (req, res) => {
  if (!PUSH_CONFIGURED) return res.status(503).json({ error: 'Push notifications are not configured' });
  res.json({ key: VAPID_PUBLIC_KEY });
});
app.post('/api/push/subscribe', auth, async (req, res) => {
  if (!PUSH_CONFIGURED) return res.status(503).json({ error: 'Push notifications are not configured' });
  const { endpoint, keys } = req.body || {};
  if (typeof endpoint !== 'string' || !/^https:\/\//.test(endpoint) ||
      typeof keys?.p256dh !== 'string' || typeof keys?.auth !== 'string') {
    return res.status(400).json({ error: 'Bad subscription' });
  }
  const { error } = await supabase.from('push_subs').upsert({
    endpoint, user_id: req.user.id, p256dh: keys.p256dh, auth: keys.auth,
  }, { onConflict: 'endpoint' });
  if (error) return res.status(500).json({ error: 'Could not save notification subscription' });
  res.json({ ok: true });
});
app.post('/api/push/unsubscribe', auth, async (req, res) => {
  if (typeof req.body?.endpoint !== 'string') return res.status(400).json({ error: 'Bad subscription' });
  const { error } = await supabase.from('push_subs').delete().eq('endpoint', req.body.endpoint).eq('user_id', req.user.id);
  if (error) return res.status(500).json({ error: 'Could not remove notification subscription' });
  res.json({ ok: true });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
const PUB = path.join(__dirname, 'public');
app.get('/admin-dashboard', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  res.sendFile(path.join(PUB, 'admin-dashboard.html'), (error) => {
    if (error) next(error);
  });
});
app.use(express.static(PUB, {
  index: 'index.html',
  setHeaders: (res, file) => {
    if (/(index\.html|app\.js|sw\.js|manifest\.json)$/.test(file)) res.set('Cache-Control', 'no-cache');
    else res.set('Cache-Control', 'public, max-age=3600');
  },
}));
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) return res.status(413).json({ error: 'That file is too large' });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

if (require.main === module) {
  const server = http.createServer(app);
  server.listen(PORT, '0.0.0.0', () => console.log(`Komal is running on http://localhost:${PORT}`));
}

module.exports = app;
