'use strict';
const CACHE = 'komal-v27';
const SHELL = ['/', '/style.css?v=25', '/app.js?v=27', '/manifest.json', '/icons/icon-192.png', '/ads/advertise-komal.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network-first for the app shell (always fresh, works offline). Private media/API are never cached here.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/^\/(api|ws|media|avatar)/.test(u.pathname) || u.pathname === '/admin-dashboard') return;
  e.respondWith(
    fetch(e.request)
      .then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); } return r; })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('/')))
  );
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch {}
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (cl) => {
      if (d.call && Number(d.expires) <= Date.now()) return;
      const visible = cl.filter((c) => c.visibilityState === 'visible');
      const endedCall = d.callEnded || d.missedCall;
      if (endedCall) {
        const notices = await self.registration.getNotifications({ tag: `call-${endedCall}` });
        notices.forEach((notice) => notice.close());
      }
      if (d.callEnded) cl.forEach((client) => client.postMessage({ t: 'call-ended', call: d.callEnded }));
      if (d.missedCall) cl.forEach((client) => client.postMessage({ t: 'missed-call', call: d.missedCall, body: d.body }));
      if (d.statusLike) visible.forEach((client) => client.postMessage({ t: 'status-like', status: d.statusLike, body: d.body }));
      if (d.verificationUpdate || d.verificationApproved) {
        cl.forEach((client) => client.postMessage({
          t: 'verification-update', approved: !!d.verificationApproved, body: d.body,
        }));
      }
      if (visible.length) {
        if (d.admin) visible.forEach((client) => client.postMessage({ t: 'admin-notice', admin: d.admin, body: d.body }));
        if (!d.missedCall && !d.schedule && !d.callEnded && !d.statusLike && !d.call &&
            !d.admin && !d.verificationApproved && !d.verificationUpdate) return;
      }
      // The operating system chooses the default notification sound; browsers do not expose the phone-call ringtone.
      if (d.call) {
        cl.forEach((client) => client.postMessage({ t: 'incoming-call', call: d.call, conv: d.conv }));
        const callTitle = d.title || '📞 Incoming Call';
        const title = /^Komal\b/i.test(callTitle) ? callTitle : `Komal · ${callTitle}`;
        const options = {
          body: d.body || (d.callerName ? d.callerName + ' is calling you on Komal' : 'Someone is calling you on Komal'),
          icon: '/icons/icon-192.png',
          badge: '/icons/icon-192.png',
          tag: 'call-' + d.call,
          renotify: true,
          requireInteraction: true,
          silent: false,
          vibrate: [600, 200, 600, 200, 600, 200, 600, 200, 600, 200, 600, 200, 600],
          data: { conv: d.conv, call: d.call, callerName: d.callerName, video: d.video, expires: d.expires },
          actions: [
            { action: 'answer', title: '✅ Answer' },
            { action: 'decline', title: '❌ Decline' },
          ],
        };
        try {
          return await self.registration.showNotification(title, options);
        } catch (error) {
          console.warn('Call notification actions are unavailable:', error.message);
          const fallbackOptions = { ...options };
          delete fallbackOptions.actions;
          return self.registration.showNotification(title, fallbackOptions);
        }
      }
      return self.registration.showNotification('Komal', {
        body: d.body || '', icon: '/icons/icon-192.png', badge: '/icons/icon-192.png',
        tag: d.admin ? 'admin-' + d.admin : d.verificationUpdate || d.verificationApproved ? 'verification-update' : d.callEnded ? 'ended-' + d.callEnded : d.missedCall ? 'missed-' + d.missedCall : d.schedule ? 'schedule-' + d.schedule : d.adRequestStatus ? 'ad-request-' + d.adRequestStatus : d.statusLike ? 'status-like-' + d.statusLike : d.typing ? 'typing-' + d.typing : 'c' + d.conv,
        renotify: true, silent: false, vibrate: [120, 60, 120], data: {
          conv: d.conv, schedule: d.schedule, admin: d.admin, statusLike: d.statusLike,
          callEnded: d.callEnded, missedCall: d.missedCall, adRequestStatus: d.adRequestStatus,
          verificationApproved: d.verificationApproved, verificationUpdate: d.verificationUpdate,
        },
      });
    })
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const data = e.notification.data || {};
  const answer = data.call && e.action === 'answer';
  if (data.call && e.action === 'decline') {
    e.waitUntil(fetch(`/api/calls/${data.call}/end`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      credentials: 'include',
    }).then(async (response) => {
      if (!response.ok) throw new Error(`Call decline returned HTTP ${response.status}`);
      const cl = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      cl.forEach((client) => client.postMessage({ t: 'call-ended', call: data.call }));
    }).catch((error) => console.warn('Could not decline call from notification:', error.message)));
    return;
  }
  const conv = data.conv;
  const admin = data.admin;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (cl) => {
      if (cl.length) {
        await cl[0].focus();
        if (data.call) cl[0].postMessage({ t: answer ? 'answer-call' : 'incoming-call', call: data.call, conv: data.conv, video: data.video });
        else if (admin) cl[0].postMessage({ t: 'open-admin', admin });
        else if (data.statusLike) cl[0].postMessage({ t: 'open-statuses' });
        else if (data.callEnded || data.missedCall || data.schedule) cl[0].postMessage({ t: 'open-calls' });
        else if (data.adRequestStatus || data.verificationApproved || data.verificationUpdate) cl[0].postMessage({ t: 'open-settings' });
        else cl[0].postMessage({ t: 'open', conv, call: data.call });
        return;
      }
      return self.clients.openWindow(admin ? '/?admin=' + encodeURIComponent(admin) :
        data.callEnded || data.missedCall || data.schedule ? '/?view=calls' :
          data.statusLike ? '/?view=statuses' : data.adRequestStatus || data.verificationApproved || data.verificationUpdate ? '/?view=settings' :
            data.call ? `/?${answer ? 'answer' : 'incoming'}=${encodeURIComponent(data.call)}&conv=${encodeURIComponent(data.conv || '')}` :
              conv ? '/?c=' + conv : '/');
    })
  );
});
