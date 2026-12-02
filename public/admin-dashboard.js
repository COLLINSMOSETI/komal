'use strict';

const byId = (id) => document.getElementById(id);
const errorBox = byId('admin-stats-error');
const refreshButton = byId('admin-stats-refresh');
const numberFormat = new Intl.NumberFormat();
const dateFormat = new Intl.DateTimeFormat([], { month: 'short', day: 'numeric', timeZone: 'UTC' });
const timeFormat = new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit' });
let dashboardTicket = new URLSearchParams(location.hash.slice(1)).get('ticket');
if (dashboardTicket) history.replaceState(null, '', location.pathname + location.search);

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderTrend(daily) {
  const target = byId('admin-stats-trend');
  target.replaceChildren();
  if (!daily.length) {
    target.append(element('p', 'empty-list', 'No sign-up activity is available yet.'));
    return;
  }
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('viewBox', '0 0 640 230');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'New account registrations over the last 30 days');
  const maxCount = Math.max(1, ...daily.map((day) => day.count));
  const chart = { left: 48, right: 620, top: 20, bottom: 178 };
  for (let tick = 0; tick <= 3; tick++) {
    const y = chart.bottom - (chart.bottom - chart.top) * tick / 3;
    const gridline = document.createElementNS(namespace, 'line');
    gridline.setAttribute('x1', chart.left);
    gridline.setAttribute('x2', chart.right);
    gridline.setAttribute('y1', y);
    gridline.setAttribute('y2', y);
    gridline.setAttribute('class', 'owner-trend-gridline');
    svg.append(gridline);
    const label = document.createElementNS(namespace, 'text');
    label.setAttribute('x', chart.left - 10);
    label.setAttribute('y', y + 4);
    label.setAttribute('text-anchor', 'end');
    label.setAttribute('class', 'owner-trend-axis');
    label.textContent = String(Math.round(maxCount * tick / 3));
    svg.append(label);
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
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
    dot.setAttribute('r', '2.5');
    dot.setAttribute('class', 'owner-trend-dot');
    const title = document.createElementNS(namespace, 'title');
    title.textContent = `${day.date}: ${day.count} new accounts`;
    dot.append(title);
    svg.append(dot);
    if (index === 0 || index === points.length - 1 || (index % 7 === 0 && index < points.length - 2)) {
      const dateLabel = document.createElementNS(namespace, 'text');
      dateLabel.setAttribute('x', x);
      dateLabel.setAttribute('y', '207');
      dateLabel.setAttribute('text-anchor', index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle');
      dateLabel.setAttribute('class', 'owner-trend-date');
      dateLabel.textContent = dateFormat.format(new Date(`${day.date}T00:00:00Z`));
      svg.append(dateLabel);
    }
  });
  target.append(svg);
}

function renderStats(stats) {
  if (!Array.isArray(stats.daily) || !Array.isArray(stats.recent)) {
    throw new Error('The statistics response was incomplete.');
  }
  const daily = stats.daily;
  const last30Days = Number(stats.last30Days) || 0;
  const metrics = [
    ['All accounts', stats.total, 'owner-stat-total'],
    ['Joined today', daily[daily.length - 1]?.count || 0, 'owner-stat-today'],
    ['Last 7 days', daily.slice(-7).reduce((sum, day) => sum + day.count, 0), 'owner-stat-week'],
    ['Last 30 days', last30Days, 'owner-stat-month'],
  ];
  byId('admin-stats-metrics').replaceChildren(...metrics.map(([label, count, color]) => {
    const card = element('article', `owner-stat-card ${color}`);
    card.append(element('span', '', label), element('strong', '', numberFormat.format(Number(count) || 0)));
    return card;
  }));

  renderTrend(daily);
  const weekly = daily.slice(-7);
  const weeklyMax = Math.max(1, ...weekly.map((day) => day.count));
  byId('admin-stats-weekly').replaceChildren(...weekly.map((day) => {
    const row = element('div', 'owner-week-row');
    const track = element('div', 'owner-week-track');
    const fill = element('div', 'owner-week-fill');
    fill.style.width = `${day.count ? Math.max(3, day.count / weeklyMax * 100) : 0}%`;
    track.append(fill);
    row.append(
      element('span', '', new Intl.DateTimeFormat([], { weekday: 'short', timeZone: 'UTC' })
        .format(new Date(`${day.date}T00:00:00Z`))),
      track,
      element('b', '', numberFormat.format(day.count)));
    return row;
  }));

  const olderAccounts = Math.max(0, (Number(stats.total) || 0) - last30Days);
  const recentShare = stats.total ? Math.round(last30Days / stats.total * 100) : 0;
  const ring = element('div', 'owner-age-ring');
  ring.style.setProperty('--recent-share', `${recentShare}%`);
  const ringCenter = element('div', 'owner-age-ring-center');
  ringCenter.append(element('b', '', `${recentShare}%`), element('small', '', 'last 30 days'));
  ring.append(ringCenter);
  const legend = element('div', 'owner-age-legend');
  for (const [label, count, color] of [
    ['Joined in last 30 days', last30Days, 'recent'],
    ['Joined earlier', olderAccounts, 'older'],
  ]) {
    const row = element('div');
    row.append(element('i', `owner-age-dot ${color}`), element('span', '', label),
      element('b', '', numberFormat.format(count)));
    legend.append(row);
  }
  byId('admin-stats-age').replaceChildren(ring, legend);

  const recent = stats.recent.map((user) => {
    const row = element('div', 'owner-stats-user');
    const initials = String(user.name || '?').trim().split(/\s+/).slice(0, 2)
      .map((part) => part[0] || '').join('').toUpperCase();
    row.append(element('span', 'owner-stats-avatar', initials),
      element('b', '', user.name || 'Unknown user'));
    const date = element('time');
    date.dateTime = user.created;
    date.textContent = dateFormat.format(new Date(user.created));
    row.append(date);
    return row;
  });
  byId('admin-stats-recent').replaceChildren(...(recent.length ? recent : [
    element('p', 'empty-list', 'No accounts have signed up yet.'),
  ]));
}

async function loadStats() {
  refreshButton.disabled = true;
  errorBox.textContent = '';
  try {
    const headers = { Accept: 'application/json' };
    if (dashboardTicket) headers.Authorization = `Bearer ${dashboardTicket}`;
    const response = await fetch('/api/admin/user-stats', {
      credentials: 'same-origin',
      headers,
    });
    const stats = await response.json();
    if (!response.ok) {
      const error = new Error(stats.error || `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    renderStats(stats);
    byId('admin-stats-updated').textContent = `Live database data · refreshed ${timeFormat.format(new Date())}`;
  } catch (error) {
    const message = error.status === 401
      ? dashboardTicket
        ? 'This secure dashboard link has expired. Reopen the dashboard from Komal Settings.'
        : 'Sign in to Komal, then open the dashboard using the link in Settings.'
      : error.status === 403
        ? 'This dashboard is available only to the Komal owner account.'
        : `Could not load user statistics: ${error.message}`;
    errorBox.textContent = message;
    byId('admin-stats-updated').textContent = 'Database data could not be refreshed.';
    for (const id of ['admin-stats-metrics', 'admin-stats-trend', 'admin-stats-weekly', 'admin-stats-age', 'admin-stats-recent']) {
      byId(id).replaceChildren();
    }
  } finally {
    refreshButton.disabled = false;
  }
}

refreshButton.addEventListener('click', loadStats);
loadStats();
