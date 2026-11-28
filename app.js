(() => {
'use strict';
const { STUDIES, QUESTIONS, PICKS, FACTORS, RISKS, ACTIONS } = window.LF;

/* ---------- utils ---------- */
const KEY = 'lifeforce.v1';
const YEAR = 365.2425 * 864e5;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const avg = a => { const v = a.filter(n => n != null && !isNaN(n)); return v.length ? v.reduce((s, n) => s + n, 0) / v.length : null; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const buzz = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const sign = (n, d = 1) => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(d);
const pad = n => String(n).padStart(2, '0');
const Q = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
const cite = id => id && STUDIES[id] ? `<button class="cite" data-study="${id}">${esc(STUDIES[id].cite)}</button>` : '';
const goodHue = g => Math.round(g * 145); // 0 red → 145 green

/* ---------- storage ---------- */
const blank = () => ({ v: 1, profile: null, checkins: [], chat: [], settings: { goalPct: 5 } });
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const d = JSON.parse(raw);
    return Object.assign(blank(), d, { settings: Object.assign(blank().settings, d.settings || {}) });
  } catch (e) { return blank(); }
}
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save on this device'); } }
const sorted = () => [...S.checkins].sort((a, b) => a.t - b.t);

/* ---------- model ---------- */
const SMOKE_X = { none: 1, some: .6, daily: 0 };
const ALC_X = [1, 1, .9, .6, .1];
const REF = { smoking: .85, alcohol: .8 };
const HABITS = ['movement', 'strength', 'nutrition', 'sleep', 'hydration', 'connection', 'smoking', 'alcohol'];
const MIND = ['mood', 'calm', 'focus', 'connection', 'purpose'];
const BODY = ['sleep', 'energy', 'movement', 'strength', 'nutrition', 'hydration', 'comfort'];

function normQ(q, v) { const n = (v - 1) / 9; return q.invert ? 1 - n : n; }

function factorX(entries) {
  const acc = {}, cnt = {};
  const add = (f, v) => { acc[f] = (acc[f] || 0) + v; cnt[f] = (cnt[f] || 0) + 1; };
  for (const e of entries) {
    for (const q of QUESTIONS) if (e.answers && e.answers[q.id] != null) add(q.factor, normQ(q, e.answers[q.id]));
    if (e.smoking) add('smoking', SMOKE_X[e.smoking]);
    if (e.alcohol != null) add('alcohol', ALC_X[e.alcohol]);
  }
  const x = {};
  for (const f in acc) x[f] = acc[f] / cnt[f];
  return x;
}

function ageOf(p, t = Date.now()) { return p && p.dob ? Math.max(0, (t - new Date(p.dob + 'T00:00:00').getTime()) / YEAR) : 35; }
function baselineLE(p) {
  const base = p && p.sex === 'female' ? 82.5 : p && p.sex === 'male' ? 78.0 : 80.3;
  const a = ageOf(p);
  return Math.max(base + 0.009 * Math.max(0, a - 45) ** 2, a + 2.5); // rough conditional life expectancy
}
function bmiOf(p) { if (!p || !p.height || !p.weight) return null; const m = p.height / 100; return p.weight / (m * m); }
function bmiYears(b) { if (b == null) return 0; if (b < 18.5) return -1.5; if (b < 25) return .5; if (b < 30) return -.5; if (b < 35) return -2.5; if (b < 40) return -4.5; return -8; }
function ageScale(p) { const r = Math.max(3, baselineLE(p) - ageOf(p)); return clamp(r / 32, .25, 1.25); }

function factorYears(x, p) {
  const sc = ageScale(p), out = {};
  for (const [f, d] of Object.entries(FACTORS)) {
    if (x[f] == null || !d.years || f === 'smoking' || f === 'alcohol') continue;
    out[f] = (x[f] - .5) * 2 * d.years * sc;
  }
  if (x.smoking != null) out.smoking = -(1 - x.smoking) * FACTORS.smoking.years * sc;
  if (x.alcohol != null) out.alcohol = -(1 - x.alcohol) * FACTORS.alcohol.years * sc;
  const b = bmiYears(bmiOf(p)); if (b) out.bmi = b * sc;
  return out;
}
function potential(f, x, p) {
  const sc = ageScale(p), v = x[f];
  if (v == null) return 0;
  if (f === 'smoking' || f === 'alcohol') return (1 - v) * FACTORS[f].years * sc;
  if (FACTORS[f] && FACTORS[f].years) return (1 - v) * 2 * FACTORS[f].years * sc;
  return 0;
}
function riskRel(x, parts) {
  let rr = 1, ref = 1;
  for (const [f, w] of Object.entries(parts)) {
    const r = REF[f] ?? .5;
    rr *= 1 - w * (x[f] ?? r);
    ref *= 1 - w * r;
  }
  return rr / ref - 1; // negative = lower risk than an average adult
}
function wmean(x, w) { let s = 0, t = 0; for (const [f, k] of Object.entries(w)) if (x[f] != null) { s += x[f] * k; t += k; } return t ? s / t : .5; }

function analyze(entries, p = S.profile) {
  const x = factorX(entries);
  const yrs = factorYears(x, p);
  const total = clamp(Object.values(yrs).reduce((s, v) => s + v, 0), -18, 15);
  const age = ageOf(p), base = baselineLE(p);
  const lifespan = Math.max(age + 1, base + total);
  const mind = avg(MIND.map(f => x[f])), body = avg(BODY.map(f => x[f])), habit = avg(HABITS.map(f => x[f]));
  const score = Math.round(100 * (0.5 * (habit ?? .5) + 0.25 * (mind ?? .5) + 0.25 * (body ?? .5)));
  const smokeK = x.smoking == null ? 1 : .8 + .2 * x.smoking, alcK = x.alcohol == null ? 1 : .88 + .12 * x.alcohol;
  const immune = Math.round(100 * clamp(wmean(x, { sleep: .3, calm: .2, nutrition: .2, movement: .15, connection: .1, hydration: .05 }) * smokeK * alcK));
  const injury = Math.round(100 * clamp(wmean(x, { strength: .3, movement: .2, sleep: .2, nutrition: .15, comfort: .15 })));
  const risks = RISKS.map(r => ({ ...r, rel: riskRel(x, r.parts) }));
  const protocol = Object.keys(ACTIONS).map(f => ({ f, gain: potential(f, x, p), x: x[f] }))
    .filter(c => c.x != null && c.gain > .05).sort((a, b) => b.gain - a.gain);
  return { x, yrs, total, age, base, lifespan, mind, body, habit, score, immune, injury, risks, protocol, n: entries.length };
}
const WINDOW = 14;
const current = () => analyze(sorted().slice(-WINDOW));
const entryScore = e => analyze([e]).score;
const entryHabit = e => analyze([e]).habit;

/* ---------- monthly goal ---------- */
const monthKey = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
function goal() {
  const all = sorted(); if (!all.length) return null;
  const now = Date.now(), mk = monthKey(now);
  const d = new Date(now), prev = monthKey(new Date(d.getFullYear(), d.getMonth() - 1, 15).getTime());
  const thisM = all.filter(e => monthKey(e.t) === mk), prevM = all.filter(e => monthKey(e.t) === prev);
  let baseline, src;
  if (prevM.length) { baseline = avg(prevM.map(entryHabit)) * 100; src = 'last month'; }
  else if (thisM.length) { baseline = entryHabit(thisM[0]) * 100; src = 'your first scan this month'; }
  else { baseline = entryHabit(all[all.length - 1]) * 100; src = 'your last scan'; }
  const pct = S.settings.goalPct;
  const target = Math.min(100, baseline * (1 + pct / 100));
  const cur = thisM.length ? avg(thisM.map(entryHabit)) * 100 : baseline;
  const progress = target - baseline < .01 ? 1 : clamp((cur - baseline) / (target - baseline));
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 1), daysLeft = Math.ceil((end - now) / 864e5);
  const x = analyze(thisM.length ? thisM : all.slice(-WINDOW)).x;
  const lever = HABITS.filter(f => x[f] != null).sort((a, b) => x[a] - x[b])[0];
  return { baseline, target, cur, progress, daysLeft, pct, src, lever, n: thisM.length };
}
function streak() {
  const days = new Set(S.checkins.map(e => new Date(e.t).toDateString()));
  let n = 0; const d = new Date();
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------- UI primitives ---------- */
function ring(pct, { size = 120, stroke = 10, grad = 'g-life', inner = '', cls = '' } = {}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - clamp(pct));
  return `<div class="ring ${cls}" style="width:${size}px;height:${size}px">
    <svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--track)" stroke-width="${stroke}"/>
      <circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#${grad})" stroke-width="${stroke}" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c}" data-off="${off}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg><div class="ring-inner">${inner}</div></div>`;
}
function gauge(pct, label, grad) {
  const r = 52, c = Math.PI * r, off = c * (1 - clamp(pct / 100));
  return `<div class="gauge"><svg viewBox="0 0 120 70" aria-hidden="true">
      <path d="M8 62 A52 52 0 0 1 112 62" fill="none" stroke="var(--track)" stroke-width="9" stroke-linecap="round"/>
      <path class="arc" d="M8 62 A52 52 0 0 1 112 62" fill="none" stroke="url(#${grad})" stroke-width="9" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c}" data-off="${off}"/></svg>
    <div class="gauge-val num"><span data-count="${pct}">0</span><small>%</small></div>
    <div class="gauge-label">${label}</div></div>`;
}
function lineChart(series, { h = 150, min = 0, max = 100, labels = [] } = {}) {
  const w = 340, n = Math.max(...series.map(s => s.vals.length));
  if (n < 2) return `<div class="chart-empty">Do two scans to see your trend line.</div>`;
  const px = i => 6 + i * (w - 12) / (n - 1), py = v => h - 14 - (clamp(v, min, max) - min) / (max - min) * (h - 28);
  let out = `<svg class="chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">`;
  for (const g of [.25, .5, .75]) { const y = py(min + g * (max - min)); out += `<line x1="0" x2="${w}" y1="${y}" y2="${y}" class="grid"/>`; }
  series.forEach((s, si) => {
    const pts = s.vals.map((v, i) => [px(i), py(v)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    if (si === 0) out += `<path d="${d} L${px(n - 1)} ${h} L${px(0)} ${h} Z" fill="url(#a-${s.grad})" opacity=".55"/>`;
    out += `<path class="line" d="${d}" fill="none" stroke="url(#${s.grad})" stroke-width="${si === 0 ? 2.6 : 1.8}" stroke-linejoin="round" stroke-linecap="round" pathLength="1"/>`;
    const lp = pts[pts.length - 1];
    out += `<circle cx="${lp[0]}" cy="${lp[1]}" r="3.6" fill="${s.color}" class="dot"/>`;
  });
  out += `</svg>`;
  if (labels.length) out += `<div class="chart-x"><span>${esc(labels[0])}</span><span>${esc(labels[labels.length - 1])}</span></div>`;
  return out;
}
function spark(vals, color) {
  if (vals.length < 2) return `<svg class="spark" viewBox="0 0 80 24"><line x1="0" x2="80" y1="12" y2="12" stroke="var(--track)" stroke-width="2"/></svg>`;
  const px = i => 2 + i * 76 / (vals.length - 1), py = v => 21 - v * 18;
  const d = vals.map((v, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(v).toFixed(1)).join(' ');
  return `<svg class="spark" viewBox="0 0 80 24" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function animate(root = document) {
  setTimeout(() => {
    $$('.arc[data-off]', root).forEach(el => { el.style.strokeDashoffset = el.dataset.off; });
    $$('[data-count]', root).forEach(el => {
      const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), t0 = performance.now(), dur = 900;
      const step = t => { const k = clamp((t - t0) / dur); const e = 1 - Math.pow(1 - k, 3); el.textContent = (to * e).toFixed(dec); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }, 40);
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}
function sheet(html) {
  const s = $('#sheet');
  s.innerHTML = `<div class="sheet-bg" data-close></div><div class="sheet-card">${html}</div>`;
  s.classList.add('open');
  s.onclick = e => { if (e.target.closest('[data-close]')) closeSheet(); };
}
function closeSheet() { $('#sheet').classList.remove('open'); }
function confirmSheet(title, body, okLabel, onOk) {
  sheet(`<h3>${title}</h3><p class="muted">${body}</p><div class="row gap"><button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="sheet-ok">${okLabel}</button></div>`);
  $('#sheet-ok').onclick = () => { closeSheet(); onOk(); };
}
function showStudy(id) {
  const s = STUDIES[id]; if (!s) return;
  sheet(`<div class="eyebrow">Evidence</div><h3>${esc(s.cite)}</h3><p>${esc(s.finding)}</p>
    <p class="muted small">This is a population-level association. Life Force uses it to make a rough, capped estimate for you. It is not a diagnosis.</p>
    <button class="btn ghost full" data-close>Got it</button>`);
}
document.addEventListener('click', e => { const c = e.target.closest('[data-study]'); if (c) { e.preventDefault(); e.stopPropagation(); showStudy(c.dataset.study); } }, true);

const ICON = {
  pulse: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
  scan: '<path d="M12 5v14M5 12h14"/>',
  coach: '<path d="M4 5h16v11H9l-5 4z"/>',
  trends: '<path d="M4 19V9m6 10V5m6 14v-7m4 7H2"/>',
  you: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'
};
const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;
const fmtDate = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const fmtDT = t => new Date(t).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/* ---------- clock ---------- */
let clockTimer = null;
function startClock(lifespan) {
  clearInterval(clockTimer);
  const born = S.profile && S.profile.dob ? new Date(S.profile.dob + 'T00:00:00').getTime() : Date.now() - 35 * YEAR;
  const endT = born + lifespan * YEAR;
  const tick = () => {
    const el = $('#lf-clock'); if (!el) { clearInterval(clockTimer); return; }
    let ms = Math.max(0, endT - Date.now());
    const y = Math.floor(ms / YEAR); ms -= y * YEAR;
    const d = Math.floor(ms / 864e5); ms -= d * 864e5;
    const h = Math.floor(ms / 36e5); ms -= h * 36e5;
    const m = Math.floor(ms / 6e4); ms -= m * 6e4;
    const s = Math.floor(ms / 1e3);
    el.innerHTML = `<b>${y}</b><small>y</small> <b>${d}</b><small>d</small> <b>${pad(h)}:${pad(m)}:${pad(s)}</b>`;
  };
  tick(); clockTimer = setInterval(tick, 1000);
}

/* ---------- views ---------- */
const view = () => $('#view');
function setTab(name) { $$('#tabbar [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === name)); }

function header(sub) {
  const st = streak();
  return `<header class="top"><div class="brand"><span class="logo"></span><span>LIFE FORCE</span></div>
    <div class="top-meta">${sub ? esc(sub) : new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}${st ? ` · <span class="streak">${st}d streak</span>` : ''}</div></header>`;
}

function renderOnboard(edit) {
  setTab(edit ? 'you' : '');
  document.body.classList.toggle('no-tabs', !edit);
  const p = S.profile || {};
  const imp = p.units === 'imperial';
  const ft = p.height ? Math.floor(p.height / 2.54 / 12) : '', inch = p.height ? Math.round(p.height / 2.54 - Math.floor(p.height / 2.54 / 12) * 12) : '';
  view().innerHTML = `
  ${edit ? header('Profile') : `<div class="hero-onboard"><div class="logo big"></div><h1>LIFE FORCE</h1><p>Your health, scored in real time. Answer 12 quick 1–10 questions and instantly see what is adding or costing you years, based on published research.</p></div>`}
  <form class="card form" id="pf">
    <div class="eyebrow">${edit ? 'Edit profile' : '30-second setup'}</div>
    <label>Name <span class="opt">optional</span><input name="name" maxlength="40" value="${esc(p.name || '')}" autocomplete="given-name"></label>
    <label>Date of birth<input name="dob" type="date" required value="${esc(p.dob || '')}" max="${new Date().toISOString().slice(0, 10)}"></label>
    <div class="lbl">Sex at birth <span class="opt">sets your baseline life expectancy</span></div>
    <div class="seg" data-name="sex">${[['female', 'Female'], ['male', 'Male'], ['other', 'Prefer not']].map(([v, l]) => `<button type="button" data-v="${v}" class="${(p.sex || 'other') === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="lbl">Body <span class="opt">optional, adds BMI to the model</span></div>
    <div class="seg" data-name="units">${[['metric', 'cm · kg'], ['imperial', 'ft · lb']].map(([v, l]) => `<button type="button" data-v="${v}" class="${(imp ? 'imperial' : 'metric') === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="row gap metric ${imp ? 'hide' : ''}"><label>Height (cm)<input name="hcm" type="number" inputmode="decimal" min="100" max="250" value="${p.height ? Math.round(p.height) : ''}"></label><label>Weight (kg)<input name="wkg" type="number" inputmode="decimal" min="25" max="350" value="${p.weight ? Math.round(p.weight) : ''}"></label></div>
    <div class="row gap imperial ${imp ? '' : 'hide'}"><label>ft<input name="hft" type="number" inputmode="numeric" min="3" max="8" value="${ft}"></label><label>in<input name="hin" type="number" inputmode="numeric" min="0" max="11" value="${inch}"></label><label>lb<input name="wlb" type="number" inputmode="decimal" min="55" max="770" value="${p.weight ? Math.round(p.weight * 2.20462) : ''}"></label></div>
    <button class="btn primary full" type="submit">${edit ? 'Save profile' : 'Start my first scan'}</button>
    <p class="muted small center">Everything stays on this device. You can edit or erase it at any time.</p>
  </form>`;
  const f = $('#pf');
  $$('.seg', f).forEach(seg => seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; buzz();
    $$('button', seg).forEach(x => x.classList.toggle('on', x === b));
    if (seg.dataset.name === 'units') { $('.metric', f).classList.toggle('hide', b.dataset.v !== 'metric'); $('.imperial', f).classList.toggle('hide', b.dataset.v !== 'imperial'); }
  }));
  f.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(f), segv = n => $(`.seg[data-name="${n}"] .on`, f).dataset.v;
    const units = segv('units');
    let height = null, weight = null;
    if (units === 'metric') { height = +fd.get('hcm') || null; weight = +fd.get('wkg') || null; }
    else { const ft = +fd.get('hft') || 0, inch = +fd.get('hin') || 0; height = ft || inch ? (ft * 12 + inch) * 2.54 : null; weight = +fd.get('wlb') ? +fd.get('wlb') / 2.20462 : null; }
    if (!fd.get('dob')) { toast('Add your date of birth'); return; }
    S.profile = { name: String(fd.get('name') || '').trim(), dob: fd.get('dob'), sex: segv('sex'), units, height, weight };
    save(); buzz(15);
    document.body.classList.remove('no-tabs');
    location.hash = edit ? '#/you' : '#/scan';
    if (edit) toast('Profile saved');
  });
}

function renderPulse() {
  setTab('pulse');
  const all = sorted();
  if (!all.length) {
    const base = baselineLE(S.profile), age = ageOf(S.profile);
    view().innerHTML = `${header()}
      <section class="card hero center">
        <div class="eyebrow">Baseline life expectancy</div>
        ${ring(age / base, { size: 210, stroke: 12, inner: `<div class="big num"><span data-count="${base.toFixed(1)}" data-dec="1">0</span></div><div class="unit">years</div>` })}
        <p class="muted">That is the population average for you. Your habits move this number up or down. Your first scan takes about 45 seconds.</p>
        <a class="btn primary full" href="#/scan">Run first scan</a>
      </section>${disclaimer()}`;
    animate(view()); return;
  }
  const a = current(), g = goal(), last = all[all.length - 1];
  const lived = a.age / a.lifespan, tlMax = Math.max(a.lifespan, a.base);
  const name = S.profile.name ? `, ${esc(S.profile.name)}` : '';
  const yrsRows = Object.entries(a.yrs).filter(([, v]) => Math.abs(v) > .04).sort((p, q) => q[1] - p[1]);
  const maxAbs = Math.max(1, ...yrsRows.map(([, v]) => Math.abs(v)));
  const stops = a.protocol.filter(c => c.x < .5).slice(0, 2);
  view().innerHTML = `${header()}
  <div class="greet">Last scan ${fmtDT(last.t)}${name}</div>
  <section class="card hero" style="--i:0">
    <div class="hero-top">
      ${ring(lived, { size: 200, stroke: 12, inner: `<div class="eyebrow tight">Est. lifespan</div><div class="big num"><span data-count="${a.lifespan.toFixed(1)}" data-dec="1">0</span></div><div class="chip ${a.total >= 0 ? 'up' : 'down'}">${sign(a.total)} yrs vs avg</div>` })}
    </div>
    <div class="clock-wrap"><div class="eyebrow">Time left on your clock</div><div id="lf-clock" class="clock num"></div></div>
    <div class="timeline">
      <div class="tl-bar"><div class="tl-fill" style="width:${(a.age / tlMax * 100).toFixed(1)}%"></div>
        <div class="tl-mark base" style="left:${(a.base / tlMax * 100).toFixed(1)}%"></div><div class="tl-mark you" style="left:${(a.lifespan / tlMax * 100).toFixed(1)}%"></div></div>
      <div class="tl-labels"><span>Born</span><span>Now · ${a.age.toFixed(1)}</span><span>Avg ${a.base.toFixed(1)}</span><span class="hl">You ${a.lifespan.toFixed(1)}</span></div>
    </div>
  </section>

  <section class="trio" style="--i:1">
    ${[['Life Force', a.score, 'g-life'], ['Mind', Math.round((a.mind ?? 0) * 100), 'g-mind'], ['Body', Math.round((a.body ?? 0) * 100), 'g-body']].map(([l, v, gr]) =>
      `<div class="card mini">${ring(v / 100, { size: 84, stroke: 8, grad: gr, inner: `<div class="mid num" data-count="${v}">0</div>` })}<div class="mini-l">${l}</div></div>`).join('')}
  </section>

  ${g ? `<section class="card goal" style="--i:2">
    <div class="goal-row">
      ${ring(g.progress, { size: 76, stroke: 8, grad: 'g-gold', inner: `<div class="sm num">${Math.round(g.progress * 100)}%</div>` })}
      <div class="goal-txt"><div class="eyebrow">Monthly goal · ${g.daysLeft}d left</div>
        <div class="goal-h">Raise healthy habits ${g.pct}%</div>
        <div class="muted small">Habit score <b class="num">${g.cur.toFixed(0)}</b> → target <b class="num">${g.target.toFixed(0)}</b> (from ${g.src})${g.lever ? ` · biggest lever: <b>${FACTORS[g.lever].name}</b>` : ''}</div></div>
    </div></section>` : ''}

  <section class="card" style="--i:3">
    <div class="card-h"><div class="eyebrow">Today's protocol</div><span class="muted small">ranked by years at stake</span></div>
    ${a.protocol.length ? a.protocol.slice(0, 3).map((c, i) => `<div class="proto">
      <div class="proto-n num">${i + 1}</div>
      <div class="proto-b"><div class="proto-t">${esc(ACTIONS[c.f].do)}</div><div class="proto-m"><span class="tag">${FACTORS[c.f].name}</span>${cite(ACTIONS[c.f].study)}</div></div>
      <div class="proto-g num">+${c.gain.toFixed(1)}<small>yrs</small></div></div>`).join('') : `<p class="muted">You are close to the evidence ceiling on every habit. Keep it up.</p>`}
  </section>

  ${stops.length ? `<section class="card stop" style="--i:4"><div class="eyebrow">Stop doing</div>
    ${stops.map(c => `<div class="stop-row"><span class="x">✕</span><div>${esc(ACTIONS[c.f].stop)}</div></div>`).join('')}</section>` : ''}

  <section class="card" style="--i:5">
    <div class="card-h"><div class="eyebrow">Where your years come from</div><span class="muted small">vs avg adult</span></div>
    ${yrsRows.map(([f, v]) => { const w = Math.abs(v) / maxAbs * 50; const nm = f === 'bmi' ? 'Body weight' : FACTORS[f].name; const st = f === 'bmi' ? 'psc2009' : FACTORS[f].study;
      return `<div class="yrow"><div class="yname">${nm}</div><div class="ybar"><div class="ymid"></div><div class="yfill ${v >= 0 ? 'pos' : 'neg'}" style="${v >= 0 ? 'left:50%' : `left:${50 - w}%`};width:${w}%"></div></div><button class="yval num ${v >= 0 ? 'pos' : 'neg'}" data-study="${st}">${sign(v)}</button></div>`; }).join('')}
  </section>

  <section class="card" style="--i:6">
    <div class="card-h"><div class="eyebrow">Disease risk vs avg adult</div><span class="muted small">tap for evidence</span></div>
    ${a.risks.map(r => { const pct = Math.round(r.rel * 100); const w = clamp(Math.abs(r.rel) / .5) * 50;
      return `<button class="risk" data-study="${r.study}"><span class="rname">${r.name}</span><span class="ybar"><span class="ymid"></span><span class="yfill ${pct <= 0 ? 'pos' : 'neg'}" style="${pct <= 0 ? `left:${50 - w}%` : 'left:50%'};width:${w}%"></span></span><span class="rval num ${pct <= 0 ? 'pos' : 'neg'}">${pct <= 0 ? '↓' : '↑'}${Math.abs(pct)}%</span></button>`; }).join('')}
  </section>

  <section class="card gauges" style="--i:7">
    ${gauge(a.immune, 'Immune readiness', 'g-mind')}
    ${gauge(a.injury, 'Injury resilience', 'g-body')}
  </section>
  <div class="gauge-note muted small">Immune readiness weighs sleep, stress, diet and activity (${cite('prather2015')}). Injury resilience weighs strength, activity, sleep, diet and pain (${cite('lauersen2014')}).</div>
  ${disclaimer()}`;
  animate(view()); startClock(a.lifespan);
}

function disclaimer() {
  return `<p class="disclaimer">Life Force gives estimates based on population studies. It is not medical advice and cannot diagnose anything. If you have symptoms or health concerns, see a clinician. In an emergency, call your local emergency number.</p>`;
}

/* ----- scan ----- */
function renderScan(params) {
  setTab('scan');
  const editId = params.get('id');
  const editing = editId ? S.checkins.find(e => e.id === editId) : null;
  const all = sorted(), last = all[all.length - 1];
  const seed = editing || last;
  const draft = { answers: seed ? { ...seed.answers } : {}, smoking: seed ? seed.smoking : null, alcohol: seed ? seed.alcohol : null };
  const history = all.filter(e => !editing || e.id !== editing.id);
  const groups = [['mind', 'Mind'], ['body', 'Body']];
  const chips = (q, v) => Array.from({ length: 10 }, (_, i) => {
    const n = i + 1, g = normQ(q, n);
    return `<button class="n ${v === n ? 'on' : ''}" data-q="${q.id}" data-v="${n}" style="--h:${goodHue(g)}">${n}</button>`;
  }).join('');
  view().innerHTML = `${header(editing ? 'Editing scan' : 'Health scan')}
  <div class="scan-intro">${editing ? `Editing your scan from <b>${fmtDT(editing.t)}</b>.` : seed ? 'Pre-filled from your last scan. <b>Tap only what changed.</b>' : 'Tap a number for each one. You will get instant feedback.'}</div>
  ${groups.map(([g, gl]) => `<div class="group-h"><span class="dot ${g}"></span>${gl}</div>
    ${QUESTIONS.filter(q => q.group === g).map(q => `<div class="q card" data-qcard="${q.id}">
      <div class="q-h"><span class="q-l">${q.label}</span><span class="q-a">${esc(q.ask)}</span></div>
      <div class="scale">${chips(q, draft.answers[q.id])}</div>
      <div class="q-ends"><span>${q.lo}</span><span>${q.hi}</span></div>
      <div class="insight" id="in-${q.id}"></div></div>`).join('')}`).join('')}
  <div class="group-h"><span class="dot life"></span>Lifestyle</div>
  ${PICKS.map(pk => `<div class="q card" data-qcard="${pk.id}"><div class="q-h"><span class="q-l">${pk.label}</span></div>
    <div class="seg pick" data-pick="${pk.id}">${pk.options.map(o => `<button type="button" data-v="${o.v}" class="${draft[pk.id] != null && String(draft[pk.id]) === String(o.v) ? 'on' : ''}">${o.l}</button>`).join('')}</div>
    <div class="insight" id="in-${pk.id}"></div></div>`).join('')}
  ${editing ? `<label class="card when">Date & time<input type="datetime-local" id="when" value="${toLocalInput(editing.t)}"></label>` : ''}
  <div class="live" id="live"></div>
  `;
  const live = $('#live');
  const complete = () => QUESTIONS.every(q => draft.answers[q.id] != null) && draft.smoking != null && draft.alcohol != null;
  const answered = () => QUESTIONS.filter(q => draft.answers[q.id] != null).length + (draft.smoking != null) + (draft.alcohol != null);
  const total = QUESTIONS.length + PICKS.length;
  function updateLive(flash) {
    const ready = complete();
    const a = analyze([...history.slice(-(WINDOW - 1)), draft]);
    const b = history.length ? analyze(history.slice(-WINDOW)) : null;
    const s1 = entryScore(draft);
    live.innerHTML = `<div class="live-in ${flash ? 'flash' : ''}">
      <div class="live-stats">
        <div><div class="eyebrow tight">Live score</div><div class="lv num">${answered() ? s1 : '–'}</div></div>
        <div><div class="eyebrow tight">Lifespan</div><div class="lv num">${a.lifespan.toFixed(1)}${b ? `<small class="${a.lifespan - b.lifespan >= 0 ? 'pos' : 'neg'}"> ${sign(a.lifespan - b.lifespan)}</small>` : ''}</div></div>
        <div><div class="eyebrow tight">Done</div><div class="lv num">${answered()}<small>/${total}</small></div></div>
      </div>
      <button class="btn primary" id="lock" ${ready ? '' : 'disabled'}>${editing ? 'Save' : 'Lock in'}</button></div>`;
    $('#lock').onclick = submit;
  }
  function showInsight(id, key, data) {
    const el = $('#in-' + id); if (!el || !data) return;
    const [t, st] = data;
    el.className = 'insight show ' + key;
    el.innerHTML = `<span class="pip"></span><div>${esc(t)} ${cite(st)}</div>`;
  }
  view().addEventListener('click', e => {
    const b = e.target.closest('.n');
    if (b) {
      buzz(6);
      const q = Q[b.dataset.q], v = +b.dataset.v;
      draft.answers[q.id] = v;
      $$(`.n[data-q="${q.id}"]`).forEach(x => x.classList.toggle('on', x === b));
      const g = normQ(q, v), key = g < .35 ? 'bad' : g < .7 ? 'ok' : 'good';
      showInsight(q.id, key, q.insight[key]);
      updateLive(true); return;
    }
    const pb = e.target.closest('.pick button');
    if (pb) {
      buzz(6);
      const seg = pb.closest('.pick'), id = seg.dataset.pick, pk = PICKS.find(p => p.id === id);
      const v = id === 'alcohol' ? +pb.dataset.v : pb.dataset.v;
      draft[id] = v;
      $$('button', seg).forEach(x => x.classList.toggle('on', x === pb));
      const good = id === 'alcohol' ? ALC_X[v] : SMOKE_X[v];
      showInsight(id, good < .35 ? 'bad' : good < .95 ? 'ok' : 'good', pk.insight[v]);
      updateLive(true);
    }
  });
  function submit() {
    if (!complete()) return;
    buzz(20);
    if (editing) {
      Object.assign(editing, { answers: { ...draft.answers }, smoking: draft.smoking, alcohol: draft.alcohol });
      const w = $('#when'); if (w && w.value) { const t = new Date(w.value).getTime(); if (!isNaN(t)) editing.t = t; }
      save(); toast('Scan updated'); location.hash = '#/trends';
    } else {
      const e = { id: uid(), t: Date.now(), answers: { ...draft.answers }, smoking: draft.smoking, alcohol: draft.alcohol };
      S.checkins.push(e); save(); location.hash = '#/result?id=' + e.id;
    }
  }
  updateLive(false);
}
function toLocalInput(t) { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }

/* ----- result ----- */
function renderResult(params) {
  setTab('scan');
  const all = sorted(), idx = all.findIndex(e => e.id === params.get('id'));
  if (idx < 0) { location.hash = '#/pulse'; return; }
  const e = all[idx], prev = all[idx - 1];
  const s = entryScore(e), ps = prev ? entryScore(prev) : null;
  const a = analyze(all.slice(0, idx + 1).slice(-WINDOW)), pa = prev ? analyze(all.slice(0, idx).slice(-WINDOW)) : null;
  const one = analyze([e]);
  const scored = QUESTIONS.map(q => ({ q, g: normQ(q, e.answers[q.id]) })).sort((p, q) => p.g - q.g);
  const worst = scored.slice(0, 2), best = scored[scored.length - 1];
  const top = one.protocol[0];
  const verdict = s >= 80 ? 'Peak state' : s >= 65 ? 'Strong' : s >= 50 ? 'Holding' : s >= 35 ? 'Under strain' : 'Red zone';
  view().innerHTML = `${header('Scan locked in')}
  <section class="card hero center result" style="--i:0">
    <div class="eyebrow">Life Force score</div>
    ${ring(s / 100, { size: 190, stroke: 12, inner: `<div class="big num" data-count="${s}">0</div><div class="unit">${verdict}</div>` })}
    <div class="row gap center-row">
      ${ps != null ? `<div class="chip ${s - ps >= 0 ? 'up' : 'down'}">${s - ps >= 0 ? '▲' : '▼'} ${Math.abs(s - ps)} vs last</div>` : '<div class="chip">First scan</div>'}
      <div class="chip ${a.total >= 0 ? 'up' : 'down'}">Lifespan ${a.lifespan.toFixed(1)} yrs${pa ? ` (${sign(a.lifespan - pa.lifespan, 2)})` : ''}</div>
    </div>
  </section>
  <section class="card" style="--i:1"><div class="eyebrow">Instant read</div>
    ${worst.map(({ q, g }) => { const key = g < .35 ? 'bad' : g < .7 ? 'ok' : 'good'; const [t, st] = q.insight[key];
      return `<div class="read ${key}"><div class="read-h"><span>${q.label}</span><span class="num">${e.answers[q.id]}/10</span></div><div>${esc(t)} ${cite(st)}</div></div>`; }).join('')}
    <div class="read good"><div class="read-h"><span>Strongest: ${best.q.label}</span><span class="num">${e.answers[best.q.id]}/10</span></div><div>${esc(best.q.insight[best.g < .7 ? 'ok' : 'good'][0])}</div></div>
  </section>
  ${top ? `<section class="card focus-card" style="--i:2"><div class="eyebrow">Your #1 move right now</div>
    <div class="focus-t">${esc(ACTIONS[top.f].do)}</div>
    <div class="row between"><span class="muted small">${FACTORS[top.f].name} · up to <b class="pos">+${top.gain.toFixed(1)} yrs</b> if kept up</span>${cite(ACTIONS[top.f].study)}</div></section>` : ''}
  <div class="row gap"><a class="btn ghost" href="#/coach">Ask coach</a><a class="btn primary" href="#/pulse">Open Pulse</a></div>
  ${disclaimer()}`;
  animate(view());
}

/* ----- coach ----- */
function coachCtx() {
  const all = sorted();
  return { a: all.length ? current() : null, last: all[all.length - 1] };
}
const score10 = (a, f) => a && a.x[f] != null ? (1 + a.x[f] * 9).toFixed(1) : null;
const yrsTxt = (a, f) => a && a.yrs[f] != null ? `${sign(a.yrs[f])} yrs` : null;
function stat(a, f, label) {
  const s = score10(a, f); if (!s) return '';
  const y = yrsTxt(a, f);
  return `<div class="stat-line">Your ${label}: <b class="num">${s}/10</b>${y ? ` · <b class="${a.yrs[f] >= 0 ? 'pos' : 'neg'} num">${y}</b> in your lifespan estimate` : ''}</div>`;
}
function reply(h, body, act, st, extra = '') {
  return `<div class="r-h">${h}</div><div>${body}</div>${act ? `<div class="do"><span>DO NOW</span>${act}</div>` : ''}${extra}${st ? `<div class="r-cite">${cite(st)}</div>` : ''}`;
}
const TOPICS = [
  { re: /(suicid|kill myself|end (it|my life)|self.?harm|hurt myself|don'?t want to (live|be here)|want to die)/i, f: () => `<div class="r-h crisis">You matter, and you don't have to handle this alone.</div><div>Please reach out to a person right now. In the US, call or text <b>988</b> (Suicide & Crisis Lifeline). In the UK and Ireland, call Samaritans on <b>116 123</b>. Elsewhere, find a free local line at <b>findahelpline.com</b>. If you are in immediate danger, call your emergency number.</div><div class="muted small">Life Force is not a crisis service. A trained human can help you more than an app can right now.</div>` },
  { re: /(chest pain|can'?t breathe|trouble breathing|stroke|face droop|slurred|faint|passed out|severe bleeding|overdose|seizure)/i, f: () => `<div class="r-h crisis">This could be an emergency.</div><div>Call your local emergency number now (911 in the US, 999 in the UK, 112 in the EU). Don't wait to see if it passes, and don't drive yourself.</div>` },
  { re: /\b(water|hydrat|thirst|dehydrat)/i, f: c => reply('Hydration is a quiet longevity lever.', 'In a 25-year study, adults with markers of low fluid intake had up to 39% higher chronic disease risk and aged faster biologically.', 'Drink a full glass now, and keep a bottle in sight for the rest of the day.', 'dmitrieva2023', stat(c.a, 'hydration', 'hydration')) },
  { re: /(smok|vape|vaping|cigarette|nicotine|tobacco)/i, f: c => reply('This is the biggest single lever you have.', 'Smoking costs about 10 years of life. Quitting at 30 wins back about 10 years, at 40 about 9 and at 50 about 6. Quit-smoking services plus nicotine replacement roughly double success rates compared with willpower alone.', 'Set a quit date within 7 days and tell one person about it.', 'doll2004', stat(c.a, 'smoking', 'smoke-free score')) },
  { re: /(alcohol|beer|wine|vodka|drunk|hangover|booze|drinks?\b)/i, f: c => reply('Alcohol has a clear threshold.', 'Above about 7 drinks a week, mortality climbs. 8–14 a week is linked to 1–2 fewer years of life, and 15 or more to 4–5 fewer.', 'Make 3 days this week alcohol-free, and alternate every drink with water.', 'wood2018', stat(c.a, 'alcohol', 'alcohol score')) },
  { re: /(sleep|insomnia|tired|exhausted|awake|nap|can'?t sleep|bed ?time)/i, f: c => reply('Sleep is your recovery engine.', 'Sleeping under 6 hours makes you 4.2× more likely to catch a cold after exposure, and long-term short sleep is linked to 12% higher mortality.', 'Tonight: no caffeine after 2 pm, screens off 30 min before bed, and the same wake time tomorrow. If you can\'t sleep, get up after 20 min and do something calm in dim light.', 'prather2015', stat(c.a, 'sleep', 'sleep')) },
  { re: /(stress|anxious|anxiety|panic|overwhelm|nervous|worried|worry|tense|burn ?out)/i, f: c => reply('Let\'s bring your nervous system down, fast.', 'Slow breathing with a long exhale activates your parasympathetic system within minutes. Over time, high stress raises infection risk and mortality, and mindfulness training measurably reduces anxiety.', '5 rounds right now: 4 seconds in through the nose, 6 seconds out. Then name the one thing you can control today.', 'goyal2014', stat(c.a, 'calm', 'stress-control score')) },
  { re: /(sad|depress|\bdown\b|low mood|feel low|unmotivated|empty|hopeless|crying|numb|miserable)/i, f: c => reply('Low mood responds to action before motivation shows up.', 'A 2024 BMJ meta-analysis found walking or jogging, yoga and strength training among the most effective treatments for depression. Even half the recommended activity is linked to 18% lower depression risk.', 'Get outside for a 10-minute walk in daylight, now, before you think about it. If low mood lasts more than 2 weeks, talk to a doctor or therapist.', 'noetel2024', stat(c.a, 'mood', 'mood')) },
  { re: /(lonely|alone|isolat|no friends|nobody|left out)/i, f: c => reply('Connection is a health metric, not a luxury.', 'Strong social relationships are linked to about 50% higher odds of survival, an effect comparable to quitting smoking.', 'Send one message right now: "Thinking of you, coffee this week?"', 'holt2010', stat(c.a, 'connection', 'connection')) },
  { re: /(pain|hurt|sore|ache|\bback\b|knee|neck|shoulder|injur|sprain|strain)/i, f: c => reply('Let\'s handle pain smart.', 'For most non-specific back and neck pain, staying gently active beats bed rest. Strength training long-term cuts sports injuries to under a third. See a clinician if pain is severe, follows an injury, comes with numbness, weakness or fever, or isn\'t improving after a couple of weeks.', 'Do 10 minutes of easy walking or gentle mobility today. Pain should stay at 3/10 or below while you move.', 'lauersen2014', stat(c.a, 'comfort', 'pain-free score')) },
  { re: /(\beat|food|diet|sugar|junk|snack|hungry|meal|protein|vegan|carb|fast food|nutrition)/i, f: c => reply('Food is the second-biggest lever in your model.', 'Diet modelling suggests moving from a typical Western diet to an optimized one (legumes, whole grains, nuts, fruit and veg; less processed and red meat) could add up to about 10 years if started young. Heavy ultra-processed food intake is linked to about 50% higher cardiovascular death risk.', 'Add one portion of beans, lentils or chickpeas today, and swap one packaged snack for fruit or nuts.', 'fadnes2022', stat(c.a, 'nutrition', 'nutrition')) },
  { re: /(exercise|workout|\bgym|\brun|\bwalk|\blift|cardio|steps|\btrain|sport|\bfit)/i, f: c => reply('Movement has the highest return in medicine.', 'Just 15 min a day is linked to about 3 extra years of life. 8,000–10,000 steps a day (6,000–8,000 if you\'re 60+) is linked to 40–53% lower mortality. Add 30–60 min a week of strength work for another 10–20%.', 'Today: a 20-min brisk walk, plus 2 rounds of squats, push-ups and a plank.', 'paluch2022', stat(c.a, 'movement', 'movement') + stat(c.a, 'strength', 'strength')) },
  { re: /(coffee|caffeine|energy|sluggish|fatigue|drained|no energy)/i, f: c => reply('Energy is downstream of the basics.', 'Low energy usually comes from sleep debt, dehydration or too little movement. Caffeine within about 6 hours of bedtime can cut sleep quality, which makes tomorrow worse.', 'Drink a glass of water, take a 10-minute walk in daylight, and move your last coffee to before 2 pm.', 'cappuccio2010', stat(c.a, 'energy', 'energy')) },
  { re: /(focus|concentrat|distract|procrastinat|phone|screen|brain fog|scroll)/i, f: c => reply('Focus is trainable.', 'Constant task-switching and sleep debt are the two biggest focus killers.', 'Put your phone in another room and do a single 25-min block on one task. Then take a 5-min walk.', 'cappuccio2010', stat(c.a, 'focus', 'focus')) },
  { re: /(weight|fat|bmi|lose|obes|belly)/i, f: c => { const b = bmiOf(S.profile); return reply('Weight matters, and habits matter more.', `A BMI of 30–35 is linked to 2–4 fewer years of life. The habits behind weight (movement, whole-food diet, sleep) carry most of the benefit even before the scale moves.${b ? ` Your BMI from your profile: <b class="num">${b.toFixed(1)}</b>.` : ' Add height and weight in your profile to include BMI in your estimate.'}`, 'Build every meal around protein and vegetables first, and walk 10 minutes after your largest meal.', 'psc2009'); } },
  { re: /(sick|cold|flu|immune|virus|infection|covid)/i, f: c => reply('Your immune system runs on sleep and calm.', `People sleeping under 6 hours were 4.2× more likely to get sick after virus exposure, and stress raised infection risk in a dose-dependent way.${c.a ? ` Your immune readiness: <b class="num">${c.a.immune}%</b>.` : ''}`, 'Prioritize 8 hours in bed tonight, drink water, and skip hard training until you feel better.', 'prather2015') },
  { re: /(longer|lifespan|longevity|live long|years|aging|ageing|life expectancy|\bdie\b|death)/i, f: c => { if (!c.a) return reply('Run a scan first.', 'I need one scan to estimate your lifespan and show where your years come from.', '<a href="#/scan">Start a 45-sec scan →</a>', 'li2018'); const top = c.a.protocol.slice(0, 3); return reply(`Estimated lifespan: <span class="num">${c.a.lifespan.toFixed(1)}</span> yrs (${sign(c.a.total)} vs avg).`, `In a large US study, five habits (no smoking, healthy weight, 30+ min a day of activity, moderate alcohol and a quality diet) were linked to 12–14 extra years. Your biggest open levers are: ${top.map(t => `<b>${FACTORS[t.f].name}</b> (+${t.gain.toFixed(1)} yrs)`).join(', ') || 'none. You are near the ceiling'}.`, top[0] ? esc(ACTIONS[top[0].f].do) : 'Keep stacking days.', 'li2018'); } },
  { re: /(score|how am i|status|progress|goal|doing)/i, f: c => { if (!c.a) return reply('No data yet.', 'Run your first scan and I\'ll read your numbers instantly.', '<a href="#/scan">Start scan →</a>'); const g = goal(); return reply(`Life Force <span class="num">${c.a.score}</span> · Mind <span class="num">${Math.round(c.a.mind * 100)}</span> · Body <span class="num">${Math.round(c.a.body * 100)}</span>`, `Based on your last ${c.a.n} scan${c.a.n > 1 ? 's' : ''}. Immune readiness is ${c.a.immune}% and injury resilience ${c.a.injury}%.${g ? ` Monthly goal: habit score ${g.cur.toFixed(0)} → ${g.target.toFixed(0)} (${Math.round(g.progress * 100)}% there, ${g.daysLeft} days left).` : ''}`, c.a.protocol[0] ? esc(ACTIONS[c.a.protocol[0].f].do) : null); } },
  { re: /(today|plan|what should|do now|advice|help|tips?|what can i)/i, f: c => { if (!c.a) return reply('Start with a scan.', 'Give me 45 seconds of answers and I\'ll build today\'s protocol from the evidence.', '<a href="#/scan">Start scan →</a>'); return `<div class="r-h">Today's protocol, ranked by years at stake</div>${c.a.protocol.slice(0, 3).map((p, i) => `<div class="do"><span>${i + 1} · +${p.gain.toFixed(1)} YRS</span>${esc(ACTIONS[p.f].do)} ${cite(ACTIONS[p.f].study)}</div>`).join('') || '<div>You are near the ceiling everywhere. Maintain.</div>'}`; } },
  { re: /^(hi|hey|hello|yo|sup|hiya|good (morning|evening|afternoon))\b/i, f: c => reply(`Hey${S.profile && S.profile.name ? ' ' + esc(S.profile.name) : ''}. What's going on?`, 'Tell me how you feel or what you did ("slept 5 hours", "stressed about work", "back hurts") and I\'ll give you the evidence-based move straight away.', null) }
];
function coachAnswer(text) {
  const c = coachCtx();
  const t = TOPICS.find(t => t.re.test(text));
  if (t) return t.f(c);
  if (c.a && c.a.protocol[0]) { const p = c.a.protocol[0]; return reply('I don\'t have a specific read on that yet, but here is your highest-value move.', `Based on your scans, <b>${FACTORS[p.f].name}</b> has the most years at stake (+${p.gain.toFixed(1)}).`, esc(ACTIONS[p.f].do), ACTIONS[p.f].study, '<div class="muted small">Try: sleep, stress, mood, pain, food, exercise, alcohol, smoking, energy, focus, lifespan.</div>'); }
  return reply('Tell me more.', 'Try mentioning sleep, stress, mood, pain, food, exercise, alcohol, smoking, energy or focus. Or run a scan so I can personalize everything.', '<a href="#/scan">Start scan →</a>');
}
function renderCoach() {
  setTab('coach');
  if (!S.chat.length) S.chat.push({ who: 'ai', html: coachAnswer('hi'), t: Date.now() });
  const quick = ['What should I do today?', 'I slept badly', 'I\'m stressed', 'I feel low', 'How do I live longer?', 'My back hurts'];
  view().innerHTML = `<header class="top"><div class="brand"><span class="logo"></span><span>COACH</span></div><div class="top-meta"><span class="live-dot"></span>online · instant</div></header>
    <div class="chat" id="chat">${S.chat.map(m => bubble(m)).join('')}</div>
    <div class="quick" id="quick">${quick.map(q => `<button>${q}</button>`).join('')}</div>
    <form class="composer" id="composer"><input id="msg" placeholder="Tell me how you feel or what you did…" autocomplete="off" maxlength="300"><button class="send" aria-label="Send">${icon('pulse')}</button></form>`;
  const chat = $('#chat');
  const scroll = () => { view().scrollTop = view().scrollHeight; };
  scroll();
  const send = text => {
    text = text.trim(); if (!text) return;
    buzz(6);
    S.chat.push({ who: 'me', html: esc(text), t: Date.now() });
    chat.insertAdjacentHTML('beforeend', bubble(S.chat[S.chat.length - 1]) + `<div class="b ai typing" id="typing"><span></span><span></span><span></span></div>`);
    scroll();
    setTimeout(() => {
      const m = { who: 'ai', html: coachAnswer(text), t: Date.now() };
      S.chat.push(m); if (S.chat.length > 120) S.chat = S.chat.slice(-120); save();
      const ty = $('#typing'); if (ty) ty.outerHTML = bubble(m, true);
      scroll(); buzz(10);
    }, 380 + Math.random() * 320);
  };
  $('#composer').onsubmit = e => { e.preventDefault(); const i = $('#msg'); send(i.value); i.value = ''; };
  $('#quick').onclick = e => { const b = e.target.closest('button'); if (b) send(b.textContent); };
}
const bubble = (m, fresh) => `<div class="b ${m.who}${fresh ? ' fresh' : ''}">${m.html}</div>`;

/* ----- trends ----- */
function renderTrends(params) {
  setTab('trends');
  const all = sorted();
  const range = params.get('r') || '30';
  const cutoff = range === 'all' ? 0 : Date.now() - (+range) * 864e5;
  const list = all.filter(e => e.t >= cutoff);
  const seriesLF = list.map(entryScore);
  const seriesMind = list.map(e => Math.round((analyze([e]).mind ?? 0) * 100));
  const seriesBody = list.map(e => Math.round((analyze([e]).body ?? 0) * 100));
  const lifeSeries = list.map(e => { const i = all.indexOf(e); return analyze(all.slice(0, i + 1).slice(-WINDOW)).lifespan; });
  const lmin = lifeSeries.length ? Math.floor(Math.min(...lifeSeries) - 1) : 70, lmax = lifeSeries.length ? Math.ceil(Math.max(...lifeSeries) + 1) : 90;
  const labels = list.length ? [fmtDate(list[0].t), fmtDate(list[list.length - 1].t)] : [];
  const fx = QUESTIONS.map(q => ({ q, vals: list.map(e => normQ(q, e.answers[q.id])) }));
  view().innerHTML = `${header('Trends')}
  <div class="seg range">${[['7', '7D'], ['30', '30D'], ['90', '90D'], ['all', 'All']].map(([v, l]) => `<a href="#/trends?r=${v}" class="${range === v ? 'on' : ''}">${l}</a>`).join('')}</div>
  ${!all.length ? `<section class="card center"><p class="muted">No scans yet.</p><a class="btn primary" href="#/scan">Run first scan</a></section>` : `
  <section class="card"><div class="card-h"><div class="eyebrow">Scores</div><div class="legend"><i style="--c:var(--life)"></i>Life Force<i style="--c:var(--mind)"></i>Mind<i style="--c:var(--body)"></i>Body</div></div>
    ${lineChart([{ vals: seriesLF, grad: 'g-life', color: 'var(--life)' }, { vals: seriesMind, grad: 'g-mind', color: 'var(--mind)' }, { vals: seriesBody, grad: 'g-body', color: 'var(--body)' }], { labels })}</section>
  <section class="card"><div class="card-h"><div class="eyebrow">Lifespan estimate</div><span class="num muted small">${lifeSeries.length ? lifeSeries[lifeSeries.length - 1].toFixed(1) + ' yrs' : ''}</span></div>
    ${lineChart([{ vals: lifeSeries, grad: 'g-gold', color: 'var(--gold)' }], { min: lmin, max: lmax, h: 120, labels })}</section>
  <section class="card"><div class="eyebrow">Every signal</div><div class="sparks">
    ${fx.map(({ q, vals }) => { const v = list.length ? list[list.length - 1].answers[q.id] : null; const g = vals.length ? vals[vals.length - 1] : .5;
      return `<div class="sp"><div class="sp-h"><span>${q.label}</span><b class="num" style="color:hsl(${goodHue(g)} 80% 60%)">${v ?? '–'}</b></div>${spark(vals, `hsl(${goodHue(avg(vals) ?? .5)} 80% 60%)`)}</div>`; }).join('')}
  </div></section>
  <section class="card"><div class="card-h"><div class="eyebrow">History</div><span class="muted small">${all.length} scan${all.length > 1 ? 's' : ''}</span></div>
    ${[...all].reverse().map(e => { const s = entryScore(e); return `<div class="hist"><div class="hist-s num" style="--h:${goodHue(s / 100)}">${s}</div><div class="hist-d"><div>${fmtDT(e.t)}</div><div class="muted small">Mood ${e.answers.mood} · Sleep ${e.answers.sleep} · Move ${e.answers.movement}</div></div><a class="icon-btn" href="#/scan?id=${e.id}" aria-label="Edit">Edit</a><button class="icon-btn del" data-del="${e.id}" aria-label="Delete">✕</button></div>`; }).join('')}
  </section>`}`;
  animate(view());
  view().onclick = e => {
    const d = e.target.closest('[data-del]'); if (!d) return;
    confirmSheet('Delete this scan?', 'It will be removed from your history and every estimate.', 'Delete', () => {
      S.checkins = S.checkins.filter(x => x.id !== d.dataset.del); save(); toast('Scan deleted'); route();
    });
  };
}

/* ----- you ----- */
function renderYou() {
  setTab('you');
  const p = S.profile, b = bmiOf(p);
  view().innerHTML = `${header('You')}
  <section class="card"><div class="card-h"><div class="eyebrow">Profile</div><a class="link" href="#/profile">Edit</a></div>
    <div class="kv"><span>Name</span><b>${esc(p.name || '—')}</b></div>
    <div class="kv"><span>Age</span><b class="num">${ageOf(p).toFixed(1)}</b></div>
    <div class="kv"><span>Sex at birth</span><b>${p.sex === 'female' ? 'Female' : p.sex === 'male' ? 'Male' : 'Not set'}</b></div>
    <div class="kv"><span>BMI</span><b class="num">${b ? b.toFixed(1) : '—'}</b></div>
    <div class="kv"><span>Baseline life expectancy</span><b class="num">${baselineLE(p).toFixed(1)} yrs</b></div></section>
  <section class="card"><div class="eyebrow">Monthly goal intensity</div><p class="muted small">How much you want to raise your healthy-habit score this month.</p>
    <div class="seg" id="gp">${[3, 5, 10, 15].map(v => `<button data-v="${v}" class="${S.settings.goalPct === v ? 'on' : ''}">+${v}%</button>`).join('')}</div></section>
  <section class="card"><div class="eyebrow">Your data</div>
    <p class="muted small">${S.checkins.length} scans and ${S.chat.length} coach messages are saved on this device only, never uploaded. You can edit any scan in Trends → History.</p>
    <button class="btn ghost full" id="exp">Export my data (JSON)</button>
    <button class="btn ghost full" id="clrchat">Clear coach chat</button>
    <button class="btn danger full" id="erase">Erase everything</button></section>
  <section class="card"><div class="eyebrow">Evidence library</div><p class="muted small">Every estimate in Life Force comes from these studies. Tap one to read it.</p>
    <div class="lib">${Object.entries(STUDIES).map(([id, s]) => `<button data-study="${id}">${esc(s.cite)}</button>`).join('')}</div></section>
  <section class="card"><div class="eyebrow">How the estimates work</div><p class="muted small">Your last ${WINDOW} scans are averaged into factor scores from 0 to 1. Each factor shifts your baseline life expectancy within an evidence-based range (for example, movement ±3 yrs and smoking up to −10 yrs), scaled by how many years you likely have ahead. The total shift is capped at −18 to +15 yrs. Disease risks combine each factor's reported risk reduction and are compared with an average adult. These are rough, educational estimates.</p></section>
  ${disclaimer()}`;
  $('#gp').onclick = e => { const bt = e.target.closest('button'); if (!bt) return; S.settings.goalPct = +bt.dataset.v; save(); buzz(); $$('#gp button').forEach(x => x.classList.toggle('on', x === bt)); toast(`Goal set to +${bt.dataset.v}% this month`); };
  $('#exp').onclick = () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'life-force-data.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#clrchat').onclick = () => confirmSheet('Clear coach chat?', 'Your scans stay. Only the conversation is removed.', 'Clear', () => { S.chat = []; save(); toast('Chat cleared'); route(); });
  $('#erase').onclick = () => confirmSheet('Erase everything?', 'This permanently deletes your profile, every scan and the coach chat from this device. It cannot be undone.', 'Erase all', () => {
    try { localStorage.removeItem(KEY); } catch (e) {}
    S = blank(); toast('All data erased'); location.hash = '#/'; route();
  });
}

/* ---------- router ---------- */
function route() {
  closeSheet(); clearInterval(clockTimer);
  const v = view(); v.onclick = null; const nv = v.cloneNode(false); v.replaceWith(nv); // drop old listeners
  const h = location.hash.replace(/^#\/?/, '') || 'pulse';
  const [name, qs] = h.split('?');
  const params = new URLSearchParams(qs || '');
  if (!S.profile) { renderOnboard(false); return; }
  document.body.classList.remove('no-tabs');
  ({ pulse: renderPulse, scan: renderScan, result: renderResult, coach: renderCoach, trends: renderTrends, you: renderYou, profile: () => renderOnboard(true) }[name] || renderPulse)(params);
  $('#view').scrollTop = name === 'coach' ? $('#view').scrollHeight : 0;
}
window.addEventListener('hashchange', route);

/* ---------- desktop gate ---------- */
const gate = $('#gate');
const isDesktop = () => matchMedia('(min-width: 820px) and (hover: hover) and (pointer: fine)').matches;
function checkGate() {
  let skip = false; try { skip = sessionStorage.getItem('lf.preview') === '1'; } catch (e) {}
  document.body.classList.toggle('gated', isDesktop() && !skip);
  document.body.classList.toggle('preview', isDesktop() && skip);
}
$('#gate-url').textContent = location.href.split('#')[0];
$('#gate-go').onclick = () => { try { sessionStorage.setItem('lf.preview', '1'); } catch (e) {} checkGate(); };
window.addEventListener('resize', checkGate);
checkGate();
route();
})();
