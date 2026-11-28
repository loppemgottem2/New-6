(() => {
'use strict';
const { STUDIES, QUESTIONS, PICKS, FACTORS, RISKS, ACTIONS, REGIONS, PAIN_TYPES, PAIN_DURS, STOPS } = window.LF;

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
const blank = () => ({ v: 1, profile: null, checkins: [], chat: [], bodyMaps: [], settings: { goalPct: 5 } });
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

function ageOf(p, t = Date.now()) {
  if (p && p.age) return p.age + Math.max(0, (t - (p.ageAt || t)) / YEAR);
  if (p && p.dob) return Math.max(0, (t - new Date(p.dob + 'T00:00:00').getTime()) / YEAR);
  return 35;
}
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

/* ---------- views ---------- */
const verdict = s => s >= 80 ? 'Thriving' : s >= 65 ? 'Doing great' : s >= 50 ? 'Steady' : s >= 35 ? 'Recharging' : 'Be gentle today';
const view = () => $('#view');
function setTab(name) { $$('#tabbar [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === name)); }

function avatar() { const n = ''; return `<a class="avatar" href="#/you" aria-label="You">${n ? esc(n) : icon('you')}</a>`; }
function header(sub) {
  const st = streak();
  return `<header class="top"><div class="brand"><span class="logo"></span><span>LIFE FORCE</span></div>
    <div class="top-meta">${sub ? esc(sub) : new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}${st ? ` · <span class="streak">${st}d streak</span>` : ''}${avatar()}</div></header>`;
}

function renderOnboard(edit) {
  setTab(edit ? 'you' : '');
  document.body.classList.toggle('no-tabs', !edit);
  const p = S.profile || {};
  const imp = p.units === 'imperial';
  const ft = p.height ? Math.floor(p.height / 2.54 / 12) : '', inch = p.height ? Math.round(p.height / 2.54 - Math.floor(p.height / 2.54 / 12) * 12) : '';
  view().innerHTML = `
  ${edit ? header('Profile') : `<div class="hero-onboard"><div class="logo big"></div><h1>LIFE FORCE</h1><p>Like a research-based doctor in your pocket. Check in on mood and body in under a minute, mark where it hurts, and get instant advice drawn from published medical research.</p></div>`}
  <form class="card form" id="pf">
    <div class="eyebrow">${edit ? 'Edit profile' : '30-second setup'}</div>
    <label>Your age<select name="age" required><option value="" disabled ${S.profile ? "" : "selected"}>Select your age</option>${Array.from({ length: 88 }, (_, i) => i + 13).map(a => `<option value="${a}" ${S.profile && Math.floor(ageOf(S.profile)) === a ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
    <div class="lbl">Sex at birth <span class="opt">helps personalize your estimates</span></div>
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
    if (!fd.get('age')) { toast('Select your age'); return; }
    const age = +fd.get('age'), prevAge = S.profile ? Math.floor(ageOf(S.profile)) : null;
    const keepAge = S.profile && S.profile.age && prevAge === age;
    S.profile = { age: keepAge ? S.profile.age : age, ageAt: keepAge ? S.profile.ageAt : Date.now(), sex: segv('sex'), units, height, weight };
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
    const nm = '';
    view().innerHTML = `${header()}
      <section class="card hero center">
        <div class="eyebrow">Welcome${nm}</div>
        ${ring(0, { size: 190, stroke: 12, inner: `<div class="big num">–</div><div class="unit">Life Force score</div>` })}
        <p class="muted">Your first scan takes about 45 seconds. Answer a few quick questions and get personal, research-backed tips straight away.</p>
        <a class="btn primary full" href="#/scan">Start my first scan</a>
      </section>${disclaimer()}`;
    animate(view()); return;
  }
  const a = current(), g = goal(), last = all[all.length - 1];
  const reach = a.protocol.slice(0, 3).reduce((t, c) => t + c.gain, 0);
  const yrsRows = Object.entries(a.yrs).filter(([, v]) => Math.abs(v) > .04).sort((p, q) => q[1] - p[1]);
  const maxAbs = Math.max(1, ...yrsRows.map(([, v]) => Math.abs(v)));
  const tips = scanTips(last), map = latestMap();
  const regionKeys = map ? [...new Set([...map.dots].sort((p, q) => q.level - p.level).map(d => regionOf(d).key))] : [];
  const tipFor = f => tips.find(t => t.factor === f);
  const stopList = [
    ...a.protocol.filter(c => c.x < .5).map(c => ({ text: ACTIONS[c.f].stop, why: (tipFor(c.f) || {}).text, st: ACTIONS[c.f].study, tag: FACTORS[c.f].name })),
    ...['focus', 'energy', 'comfort'].filter(f => a.x[f] != null && a.x[f] < .5).map(f => ({ text: STOPS[f], why: (tipFor(f) || {}).text, st: (tipFor(f) || {}).st, tag: FACTORS[f].name })),
    ...regionKeys.map(k => { const d = map.dots.filter(x => regionOf(x).key === k).sort((p, q) => q.level - p.level)[0]; return { text: REGIONS[k].stop, why: `From your body map: ${regionOf(d).label}, ${d.level}/10, ${d.type.toLowerCase()}.`, st: REGIONS[k].study, tag: REGIONS[k].front }; })
  ];
  view().innerHTML = `${header()}
  <div class="greet">Last scan ${fmtDT(last.t)}</div>
  <section class="card hero" style="--i:0">
    <div class="hero-top">
      ${ring(a.score / 100, { size: 200, stroke: 14, inner: `<div class="eyebrow tight">Life Force</div><div class="big num" data-count="${a.score}">0</div><div class="unit">${verdict(a.score)}</div>` })}
    </div>
    ${reach > .05 ? `<div class="reach"><span class="reach-n num">+${reach.toFixed(1)}</span><span>healthy years within reach from your top 3 habits</span></div>` : `<div class="reach"><span>You're near the top on every habit. Keep it going!</span></div>`}
  </section>

  <section class="trio" style="--i:1">
    ${[['Habits', Math.round((a.habit ?? 0) * 100), 'g-gold'], ['Mind', Math.round((a.mind ?? 0) * 100), 'g-mind'], ['Body', Math.round((a.body ?? 0) * 100), 'g-body']].map(([l, v, gr]) =>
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
    ${a.protocol.length ? a.protocol.map((c, i) => { const t = tipFor(c.f); return `<div class="proto${i > 2 ? ' minor' : ''}">
      <div class="proto-n num">${i + 1}</div>
      <div class="proto-b"><div class="proto-t">${esc(ACTIONS[c.f].do)}</div>${t ? `<div class="proto-why ${t.key}">${esc(t.text)}</div>` : ''}<div class="proto-m"><span class="tag">${FACTORS[c.f].name}${t ? ' · ' + t.val : ''}</span>${cite(ACTIONS[c.f].study)}${t && t.st && t.st !== ACTIONS[c.f].study ? cite(t.st) : ''}</div></div>
      <div class="proto-g num">+${c.gain.toFixed(1)}<small>yrs</small></div></div>`; }).join('') : `<p class="muted">You are close to the evidence ceiling on every habit. Keep it up.</p>`}
    ${(() => { const extra = tips.filter(t => !a.protocol.some(c => c.f === t.factor)); return extra.length ? `<div class="proto-sub">More from your latest scan</div>${extra.map(t => `<div class="tip-row ${t.key}"><span class="pip"></span><div><b>${esc(t.label)} · ${t.val}</b> ${esc(t.text)} ${cite(t.st)}</div></div>`).join('')}` : ''; })()}
    ${regionKeys.length ? `<div class="proto-sub">For your body map</div>${regionKeys.map(k => `<div class="tip-row region"><span class="pip"></span><div><b>${esc(REGIONS[k].front)}</b><ul class="tips">${REGIONS[k].tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${cite(REGIONS[k].study)}</div></div>`).join('')}` : ''}
  </section>

  ${stopList.length ? `<section class="card stop" style="--i:4"><div class="card-h"><div class="eyebrow">Stop doing</div><span class="muted small">${stopList.length} thing${stopList.length > 1 ? 's' : ''}</span></div>
    ${stopList.map(x => `<div class="stop-row"><span class="x">✕</span><div><div>${esc(x.text)}</div><div class="stop-m"><span class="tag">${esc(x.tag)}</span>${x.why ? `<span class="muted small">${esc(x.why)}</span>` : ''} ${cite(x.st)}</div></div></div>`).join('')}</section>` : ''}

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

  ${bodyCard()}
  <section class="card gauges" style="--i:7">
    ${gauge(a.immune, 'Immune readiness', 'g-mind')}
    ${gauge(a.injury, 'Injury resilience', 'g-body')}
  </section>
  <div class="gauge-note muted small">Immune readiness weighs sleep, stress, diet and activity (${cite('prather2015')}). Injury resilience weighs strength, activity, sleep, diet and pain (${cite('lauersen2014')}).</div>
  ${disclaimer()}`;
  animate(view());
}

function disclaimer() {
  return `<p class="disclaimer">Life Force gives estimates based on population studies. It is not medical advice and cannot diagnose anything. If you have health concerns, check in with a doctor.</p>`;
}

/* ----- scan ----- */
let pendingScan = null;
function renderScan(params) {
  setTab('scan');
  const editId = params.get('id');
  const editing = editId ? S.checkins.find(e => e.id === editId) : null;
  const all = sorted(), last = all[all.length - 1];
  const seed = editing || last;
  const draft = !editing && pendingScan ? pendingScan : { answers: seed ? { ...seed.answers } : {}, smoking: seed ? seed.smoking : null, alcohol: seed ? seed.alcohol : null, notes: editing && editing.notes ? { ...editing.notes } : {} };
  if (!draft.notes) draft.notes = {};
  if (!editing) pendingScan = draft;
  const noteUI = id => { const v = draft.notes[id] || ''; return `<button type="button" class="note-btn" data-note="${id}">✎ ${v ? 'Edit your description' : 'Describe it'}</button><textarea class="note ${v ? '' : 'hide'}" data-note-for="${id}" rows="2" maxlength="600" placeholder="Describe it in your own words…">${esc(v)}</textarea>`; };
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
      <div class="insight" id="in-${q.id}"></div>${q.id === 'pain' ? `<a class="bm-link" href="#/body">${bodyIcon()}<span>Mark where it hurts on the body map</span><b>→</b></a>` : ''}${noteUI(q.id)}</div>`).join('')}`).join('')}
  <div class="group-h"><span class="dot life"></span>Lifestyle</div>
  ${PICKS.map(pk => `<div class="q card" data-qcard="${pk.id}"><div class="q-h"><span class="q-l">${pk.label}</span></div>
    <div class="seg pick" data-pick="${pk.id}">${pk.options.map(o => `<button type="button" data-v="${o.v}" class="${draft[pk.id] != null && String(draft[pk.id]) === String(o.v) ? 'on' : ''}">${o.l}</button>`).join('')}</div>
    <div class="insight" id="in-${pk.id}"></div>${noteUI(pk.id)}</div>`).join('')}
  <div class="group-h"><span class="dot mind"></span>In your own words</div>
  <div class="q card"><div class="q-h"><span class="q-a">Anything else going on? Symptoms, what happened today, how you really feel. The doc reads this.</span></div>
    <textarea class="note" data-note-for="general" rows="3" maxlength="1500" placeholder="e.g. Headache since lunch, slept badly, stressed about work…">${esc(draft.notes.general || '')}</textarea></div>
  ${editing ? `<label class="card when">Date & time<input type="datetime-local" id="when" value="${toLocalInput(editing.t)}"></label>` : ''}
  <div class="live" id="live"></div>
  `;
  const live = $('#live');
  const complete = () => QUESTIONS.every(q => draft.answers[q.id] != null) && draft.smoking != null && draft.alcohol != null;
  const answered = () => QUESTIONS.filter(q => draft.answers[q.id] != null).length + (draft.smoking != null) + (draft.alcohol != null);
  const total = QUESTIONS.length + PICKS.length;
  function updateLive(flash) {
    const ready = complete();
    const s1 = entryScore(draft);
    live.innerHTML = `<div class="live-in ${flash ? 'flash' : ''}">
      <div class="live-stats">
        <div><div class="eyebrow tight">Live score</div><div class="lv num">${answered() ? s1 : '–'}</div></div>
        <div><div class="eyebrow tight">Habits</div><div class="lv num">${answered() ? Math.round((analyze([draft]).habit ?? 0) * 100) : '–'}</div></div>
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
  view().addEventListener('input', e => {
    const t = e.target.closest('[data-note-for]'); if (!t) return;
    draft.notes[t.dataset.noteFor] = t.value;
    const btn = $(`.note-btn[data-note="${t.dataset.noteFor}"]`); if (btn) btn.textContent = '✎ ' + (t.value.trim() ? 'Edit your description' : 'Describe it');
  });
  view().addEventListener('click', e => {
    const nb = e.target.closest('.note-btn');
    if (nb) { const t = $(`[data-note-for="${nb.dataset.note}"]`); t.classList.toggle('hide'); if (!t.classList.contains('hide')) t.focus(); return; }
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
    const notes = {}; for (const [k, v] of Object.entries(draft.notes)) if (v && v.trim()) notes[k] = v.trim();
    if (editing) {
      Object.assign(editing, { answers: { ...draft.answers }, smoking: draft.smoking, alcohol: draft.alcohol, notes });
      const w = $('#when'); if (w && w.value) { const t = new Date(w.value).getTime(); if (!isNaN(t)) editing.t = t; }
      save(); toast('Scan updated'); location.hash = '#/trends';
    } else {
      const e = { id: uid(), t: Date.now(), answers: { ...draft.answers }, smoking: draft.smoking, alcohol: draft.alcohol, notes };
      pendingScan = null;
      S.checkins.push(e); save(); location.hash = '#/result?id=' + e.id;
    }
  }
  updateLive(false);
}
function toLocalInput(t) { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }

/* ----- result ----- */
function noteLabel(k) { return k === 'general' ? 'In your own words' : Q[k] ? Q[k].label : (PICKS.find(p => p.id === k) || {}).label || k; }
function notesCard(e) {
  const list = Object.entries(e.notes || {}).filter(([, v]) => v);
  if (!list.length) return '';
  return `<section class="card" style="--i:3"><div class="eyebrow">What you described</div>
    ${list.map(([k, v]) => `<div class="note-view"><b>${esc(noteLabel(k))}</b><div>${esc(v)}</div></div>`).join('')}
    ${[...new Set(list.map(([, v]) => coachAnswer(v)))].slice(0, 3).map(r => `<div class="doc-read"><div class="eyebrow">The doc's read</div>${r}</div>`).join('')}</section>`;
}
function renderResult(params) {
  setTab('scan');
  const all = sorted(), idx = all.findIndex(e => e.id === params.get('id'));
  if (idx < 0) { location.hash = '#/pulse'; return; }
  const e = all[idx], prev = all[idx - 1];
  const s = entryScore(e), ps = prev ? entryScore(prev) : null;
  const one = analyze([e]);
  const scored = QUESTIONS.map(q => ({ q, g: normQ(q, e.answers[q.id]) })).sort((p, q) => p.g - q.g);
  const worst = scored.slice(0, 2), best = scored[scored.length - 1];
  const top = one.protocol[0];
  view().innerHTML = `${header('Scan locked in')}
  <section class="card hero center result" style="--i:0">
    <div class="eyebrow">Life Force score</div>
    ${ring(s / 100, { size: 190, stroke: 12, inner: `<div class="big num" data-count="${s}">0</div><div class="unit">${verdict(s)}</div>` })}
    <div class="row gap center-row">
      ${ps != null ? `<div class="chip ${s - ps >= 0 ? 'up' : 'down'}">${s - ps >= 0 ? '▲' : '▼'} ${Math.abs(s - ps)} vs last</div>` : '<div class="chip">First scan</div>'}
      <div class="chip">Habits ${Math.round((one.habit ?? 0) * 100)}</div>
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
  ${notesCard(e)}
  <div class="row gap"><a class="btn ghost" href="#/coach">Ask the doc</a><a class="btn primary" href="#/pulse">Open Pulse</a></div>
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
  return `<div class="stat-line">Your ${label}: <b class="num">${s}/10</b>${y ? ` · <b class="${a.yrs[f] >= 0 ? 'pos' : 'neg'} num">${y}</b> from this habit` : ''}</div>`;
}
function reply(h, body, act, st, extra = '') {
  return `<div class="r-h">${h}</div><div>${body}</div>${act ? `<div class="do"><span>DO NOW</span>${act}</div>` : ''}${extra}${st ? `<div class="r-cite">${cite(st)}</div>` : ''}`;
}
const REGION_WORDS = [
  ['head', /(head ?ache|headache|migraine|\bhead\b|temple)/i], ['neck', /\bneck\b/i], ['shoulder', /shoulder(?! blade)/i],
  ['upperback', /(upper back|shoulder blade|mid ?back)/i], ['lowerback', /(lower back|\bback\b|spine|sciatica|tailbone)/i],
  ['chest', /\bchest\b|\bribs?\b/i], ['abdomen', /(stomach|belly|abdom|\bgut\b|bloat|cramps?\b|nausea|indigestion)/i],
  ['hip', /\b(hips?|glutes?|butt)\b/i], ['wrist', /(wrist|\bhands?\b|fingers?|carpal|thumb)/i], ['arm', /(\barms?\b|elbow|biceps?|triceps?)/i],
  ['knee', /\bknees?\b/i], ['thigh', /(thigh|hamstring|\bquads?\b|groin)/i], ['calf', /(\bcalf|calves|\bshins?\b)/i], ['foot', /(\bfoot|\bfeet|heel|ankle|\btoes?\b|plantar)/i]
];
function regionReply(key) {
  const R = REGIONS[key], map = latestMap();
  const mine = map ? map.dots.filter(d => regionOf(d).key === key) : [];
  const mapLine = mine.length ? `<div class="stat-line">On your body map (${fmtDate(map.t)}): ${mine.map(d => `<b>${esc(regionOf(d).label)}</b> ${d.level}/10, ${esc((d.type || '').toLowerCase())}${d.dur ? ', for ' + d.dur : ''}`).join('; ')}.</div>` : `<div class="stat-line"><a href="#/body">Mark it on your body map →</a> so I can track it over time.</div>`;
  return reply(`${R.front}: what the research says`, `<ul class="tips">${R.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`, null, R.study, mapLine + `<div class="check">${esc(R.check)}</div>`);
}
const TOPICS = [
  { re: /(pain|hurt|sore|ache|aching|injur|sprain|strain|stiff|swollen|tender|throb|numb|tingl|headache|migraine|cramp|nausea|bloat|stomach)/i, f: c => { const hit = REGION_WORDS.find(([, re]) => re.test(c.text)); return hit ? regionReply(hit[0]) : null; } },
  { re: /\b(water|hydrat|thirst|dehydrat)/i, f: c => reply('Hydration is a quiet longevity lever.', 'In a 25-year study, adults with markers of low fluid intake had up to 39% higher chronic disease risk and aged faster biologically.', 'Drink a full glass now, and keep a bottle in sight for the rest of the day.', 'dmitrieva2023', stat(c.a, 'hydration', 'hydration')) },
  { re: /(smok|vape|vaping|cigarette|nicotine|tobacco)/i, f: c => reply('This is the biggest single lever you have.', 'Smoking costs about 10 years of life. Quitting at 30 wins back about 10 years, at 40 about 9 and at 50 about 6. Quit-smoking services plus nicotine replacement roughly double success rates compared with willpower alone.', 'Set a quit date within 7 days and tell one person about it.', 'doll2004', stat(c.a, 'smoking', 'smoke-free score')) },
  { re: /(alcohol|beer|wine|vodka|drunk|hangover|booze|drinks?\b)/i, f: c => reply('Alcohol has a clear threshold.', 'Above about 7 drinks a week, mortality climbs. 8–14 a week is linked to 1–2 fewer years of life, and 15 or more to 4–5 fewer.', 'Make 3 days this week alcohol-free, and alternate every drink with water.', 'wood2018', stat(c.a, 'alcohol', 'alcohol score')) },
  { re: /(sleep|insomnia|tired|exhausted|awake|nap|can'?t sleep|bed ?time)/i, f: c => reply('Sleep is your recovery engine.', 'Sleeping under 6 hours makes you 4.2× more likely to catch a cold after exposure, and long-term short sleep is linked to 12% higher mortality.', 'Tonight: no caffeine after 2 pm, screens off 30 min before bed, and the same wake time tomorrow. If you can\'t sleep, get up after 20 min and do something calm in dim light.', 'prather2015', stat(c.a, 'sleep', 'sleep')) },
  { re: /(stress|anxious|anxiety|panic|overwhelm|nervous|worried|worry|tense|burn ?out)/i, f: c => reply('Let\'s bring your nervous system down, fast.', 'Slow breathing with a long exhale activates your parasympathetic system within minutes. Over time, high stress raises infection risk and mortality, and mindfulness training measurably reduces anxiety.', '5 rounds right now: 4 seconds in through the nose, 6 seconds out. Then name the one thing you can control today.', 'goyal2014', stat(c.a, 'calm', 'stress-control score')) },
  { re: /(sad|depress|\bdown\b|low mood|feel low|unmotivated|empty|hopeless|crying|numb|miserable)/i, f: c => reply('Low mood responds to action before motivation shows up.', 'A 2024 BMJ meta-analysis found walking or jogging, yoga and strength training among the most effective treatments for depression. Even half the recommended activity is linked to 18% lower depression risk.', 'Get outside for a 10-minute walk in daylight, now, before you think about it. If low mood lasts more than 2 weeks, talk to a doctor or therapist.', 'noetel2024', stat(c.a, 'mood', 'mood')) },
  { re: /(lonely|alone|isolat|no friends|nobody|left out)/i, f: c => reply('Connection is a health metric, not a luxury.', 'Strong social relationships are linked to about 50% higher odds of survival, an effect comparable to quitting smoking.', 'Send one message right now: "Thinking of you, coffee this week?"', 'holt2010', stat(c.a, 'connection', 'connection')) },
  { re: /(pain|hurt|sore|ache|\bback\b|knee|neck|shoulder|injur|sprain|strain)/i, f: c => reply('Let\'s handle pain smart.', 'For most non-specific back and neck pain, staying gently active beats bed rest. Strength training long-term cuts sports injuries to under a third. See a clinician if pain is severe, follows an injury, comes with numbness, weakness or fever, or isn\'t improving after a couple of weeks.', 'Do 10 minutes of easy walking or gentle mobility today. Pain should stay at 3/10 or below while you move.', 'lauersen2014', stat(c.a, 'comfort', 'pain-free score') + '<div class="stat-line"><a href="#/body">Mark exactly where on your body map →</a></div>') },
  { re: /(\beat|food|diet|sugar|junk|snack|hungry|meal|protein|vegan|carb|fast food|nutrition)/i, f: c => reply('Food is the second-biggest lever in your model.', 'Diet modelling suggests moving from a typical Western diet to an optimized one (legumes, whole grains, nuts, fruit and veg; less processed and red meat) could add up to about 10 years if started young. Heavy ultra-processed food intake is linked to about 50% higher cardiovascular death risk.', 'Add one portion of beans, lentils or chickpeas today, and swap one packaged snack for fruit or nuts.', 'fadnes2022', stat(c.a, 'nutrition', 'nutrition')) },
  { re: /(exercise|workout|\bgym|\brun|\bwalk|\blift|cardio|steps|\btrain|sport|\bfit)/i, f: c => reply('Movement has the highest return in medicine.', 'Just 15 min a day is linked to about 3 extra years of life. 8,000–10,000 steps a day (6,000–8,000 if you\'re 60+) is linked to 40–53% lower mortality. Add 30–60 min a week of strength work for another 10–20%.', 'Today: a 20-min brisk walk, plus 2 rounds of squats, push-ups and a plank.', 'paluch2022', stat(c.a, 'movement', 'movement') + stat(c.a, 'strength', 'strength')) },
  { re: /(coffee|caffeine|energy|sluggish|fatigue|drained|no energy)/i, f: c => reply('Energy is downstream of the basics.', 'Low energy usually comes from sleep debt, dehydration or too little movement. Caffeine within about 6 hours of bedtime can cut sleep quality, which makes tomorrow worse.', 'Drink a glass of water, take a 10-minute walk in daylight, and move your last coffee to before 2 pm.', 'cappuccio2010', stat(c.a, 'energy', 'energy')) },
  { re: /(focus|concentrat|distract|procrastinat|phone|screen|brain fog|scroll)/i, f: c => reply('Focus is trainable.', 'Constant task-switching and sleep debt are the two biggest focus killers.', 'Put your phone in another room and do a single 25-min block on one task. Then take a 5-min walk.', 'cappuccio2010', stat(c.a, 'focus', 'focus')) },
  { re: /(weight|fat|bmi|lose|obes|belly)/i, f: c => { const b = bmiOf(S.profile); return reply('Weight matters, and habits matter more.', `A BMI of 30–35 is linked to 2–4 fewer years of life. The habits behind weight (movement, whole-food diet, sleep) carry most of the benefit even before the scale moves.${b ? ` Your BMI from your profile: <b class="num">${b.toFixed(1)}</b>.` : ' Add height and weight in your profile to include BMI in your estimate.'}`, 'Build every meal around protein and vegetables first, and walk 10 minutes after your largest meal.', 'psc2009'); } },
  { re: /(sick|cold|flu|immune|virus|infection|covid)/i, f: c => reply('Your immune system runs on sleep and calm.', `People sleeping under 6 hours were 4.2× more likely to get sick after virus exposure, and stress raised infection risk in a dose-dependent way.${c.a ? ` Your immune readiness: <b class="num">${c.a.immune}%</b>.` : ''}`, 'Prioritize 8 hours in bed tonight, drink water, and skip hard training until you feel better.', 'prather2015') },
  { re: /(longer|lifespan|longevity|live long|years|aging|ageing|life expectancy|\bdie\b|death)/i, f: c => { if (!c.a) return reply('Run a scan first.', 'One quick scan and I\'ll show which habits can add the most healthy years for you.', '<a href="#/scan">Start a 45-sec scan →</a>', 'li2018'); const top = c.a.protocol.slice(0, 3); return reply('Your best levers for a longer, healthier life', `In a large US study, five habits (no smoking, healthy weight, 30+ min a day of activity, moderate alcohol and a quality diet) were linked to 12–14 extra years. Your biggest open levers are: ${top.map(t => `<b>${FACTORS[t.f].name}</b> (+${t.gain.toFixed(1)} yrs)`).join(', ') || 'none. You are near the ceiling'}.`, top[0] ? esc(ACTIONS[top[0].f].do) : 'Keep stacking days.', 'li2018'); } },
  { re: /(score|how am i|status|progress|goal|doing)/i, f: c => { if (!c.a) return reply('No data yet.', 'Run your first scan and I\'ll read your numbers instantly.', '<a href="#/scan">Start scan →</a>'); const g = goal(); return reply(`Life Force <span class="num">${c.a.score}</span> · Mind <span class="num">${Math.round(c.a.mind * 100)}</span> · Body <span class="num">${Math.round(c.a.body * 100)}</span>`, `Based on your last ${c.a.n} scan${c.a.n > 1 ? 's' : ''}. Immune readiness is ${c.a.immune}% and injury resilience ${c.a.injury}%.${g ? ` Monthly goal: habit score ${g.cur.toFixed(0)} → ${g.target.toFixed(0)} (${Math.round(g.progress * 100)}% there, ${g.daysLeft} days left).` : ''}`, c.a.protocol[0] ? esc(ACTIONS[c.a.protocol[0].f].do) : null); } },
  { re: /(today|plan|what should|do now|advice|help|tips?|what can i)/i, f: c => { if (!c.a) return reply('Start with a scan.', 'Give me 45 seconds of answers and I\'ll build today\'s protocol from the evidence.', '<a href="#/scan">Start scan →</a>'); return `<div class="r-h">Today's protocol, ranked by years at stake</div>${c.a.protocol.slice(0, 3).map((p, i) => `<div class="do"><span>${i + 1} · +${p.gain.toFixed(1)} YRS</span>${esc(ACTIONS[p.f].do)} ${cite(ACTIONS[p.f].study)}</div>`).join('') || '<div>You are near the ceiling everywhere. Maintain.</div>'}`; } },
  { re: /^(hi|hey|hello|yo|sup|hiya|good (morning|evening|afternoon))\b/i, f: c => reply(`Hey there. What's going on?`, 'Tell me your symptoms, where it hurts, or how you feel ("headache since lunch", "lower back pain for weeks", "slept 5 hours") and I\'ll tell you what the medical research says, straight away.', null) }
];
function coachAnswer(text) {
  const c = coachCtx(); c.text = text;
  for (const t of TOPICS) if (t.re.test(text)) { const out = t.f(c); if (out) return out; }
  if (c.a && c.a.protocol[0]) { const p = c.a.protocol[0]; return reply('I don\'t have a specific read on that yet, but here is your highest-value move.', `Based on your scans, <b>${FACTORS[p.f].name}</b> has the most years at stake (+${p.gain.toFixed(1)}).`, esc(ACTIONS[p.f].do), ACTIONS[p.f].study, '<div class="muted small">Try: sleep, stress, mood, pain, food, exercise, alcohol, smoking, energy, focus, lifespan.</div>'); }
  return reply('Tell me more.', 'Try mentioning sleep, stress, mood, pain, food, exercise, alcohol, smoking, energy or focus. Or run a scan so I can personalize everything.', '<a href="#/scan">Start scan →</a>');
}
function renderCoach() {
  setTab('coach');
  if (!S.chat.length) S.chat.push({ who: 'ai', html: coachAnswer('hi'), t: Date.now() });
  const quick = ['What should I do today?', 'My lower back hurts', 'I have a headache', 'My knee hurts', 'I slept badly', 'I\'m stressed', 'Stomach ache', 'How do I live longer?'];
  view().innerHTML = `<header class="top"><div class="brand"><span class="logo"></span><span>RESEARCH DOC</span></div><div class="top-meta"><span class="live-dot"></span>medical research · instant${avatar()}</div></header>
    <div class="chat" id="chat">${S.chat.map(m => bubble(m)).join('')}</div>
    <div class="quick" id="quick">${quick.map(q => `<button>${q}</button>`).join('')}</div>
    <form class="composer" id="composer"><input id="msg" placeholder="Describe symptoms, pain or how you feel…" autocomplete="off" maxlength="300"><button class="send" aria-label="Send">${icon('pulse')}</button></form>`;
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
  const habitSeries = list.map(e => Math.round((entryHabit(e) ?? 0) * 100));
  const labels = list.length ? [fmtDate(list[0].t), fmtDate(list[list.length - 1].t)] : [];
  const fx = QUESTIONS.map(q => ({ q, vals: list.map(e => normQ(q, e.answers[q.id])) }));
  view().innerHTML = `${header('Trends')}
  <div class="seg range">${[['7', '7D'], ['30', '30D'], ['90', '90D'], ['all', 'All']].map(([v, l]) => `<a href="#/trends?r=${v}" class="${range === v ? 'on' : ''}">${l}</a>`).join('')}</div>
  ${!all.length ? `<section class="card center"><p class="muted">No scans yet.</p><a class="btn primary" href="#/scan">Run first scan</a></section>` : `
  <section class="card"><div class="card-h"><div class="eyebrow">Scores</div><div class="legend"><i style="--c:var(--life)"></i>Life Force<i style="--c:var(--mind)"></i>Mind<i style="--c:var(--body)"></i>Body</div></div>
    ${lineChart([{ vals: seriesLF, grad: 'g-life', color: 'var(--life)' }, { vals: seriesMind, grad: 'g-mind', color: 'var(--mind)' }, { vals: seriesBody, grad: 'g-body', color: 'var(--body)' }], { labels })}</section>
  <section class="card"><div class="card-h"><div class="eyebrow">Healthy habits</div><span class="num muted small">${habitSeries.length ? habitSeries[habitSeries.length - 1] + ' / 100' : ''}</span></div>
    ${lineChart([{ vals: habitSeries, grad: 'g-gold', color: 'var(--gold)' }], { h: 120, labels })}</section>
  <section class="card"><div class="eyebrow">Every signal</div><div class="sparks">
    ${fx.map(({ q, vals }) => { const v = list.length ? list[list.length - 1].answers[q.id] : null; const g = vals.length ? vals[vals.length - 1] : .5;
      return `<div class="sp"><div class="sp-h"><span>${q.label}</span><b class="num" style="color:hsl(${goodHue(g)} 70% 42%)">${v ?? '–'}</b></div>${spark(vals, `hsl(${goodHue(avg(vals) ?? .5)} 70% 42%)`)}</div>`; }).join('')}
  </div></section>
  <section class="card"><div class="card-h"><div class="eyebrow">History</div><span class="muted small">${all.length} scan${all.length > 1 ? 's' : ''}</span></div>
    ${[...all].reverse().map(e => { const s = entryScore(e); return `<div class="hist"><div class="hist-s num" style="--h:${goodHue(s / 100)}">${s}</div><div class="hist-d"><div>${fmtDT(e.t)}</div><div class="muted small">Mood ${e.answers.mood} · Sleep ${e.answers.sleep} · Pain ${e.answers.pain}${e.notes && Object.keys(e.notes).length ? ' · <span class="has-note">✎ described</span>' : ''}</div></div><a class="icon-btn" href="#/scan?id=${e.id}" aria-label="Edit">Edit</a><button class="icon-btn del" data-del="${e.id}" aria-label="Delete">✕</button></div>`; }).join('')}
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
    <div class="kv"><span>Age</span><b class="num">${Math.floor(ageOf(p))}</b></div>
    <div class="kv"><span>Sex at birth</span><b>${p.sex === 'female' ? 'Female' : p.sex === 'male' ? 'Male' : 'Not set'}</b></div>
    <div class="kv"><span>BMI</span><b class="num">${b ? b.toFixed(1) : '—'}</b></div>
</section>
  <section class="card"><div class="eyebrow">Monthly goal intensity</div><p class="muted small">How much you want to raise your healthy-habit score this month.</p>
    <div class="seg" id="gp">${[3, 5, 10, 15].map(v => `<button data-v="${v}" class="${S.settings.goalPct === v ? 'on' : ''}">+${v}%</button>`).join('')}</div></section>
  <section class="card"><div class="eyebrow">Your data</div>
    <p class="muted small">${S.checkins.length} scans, ${(S.bodyMaps || []).length} body maps and ${S.chat.length} doc messages are saved on this device only, never uploaded. You can edit any scan in Trends → History.</p>
    <button class="btn ghost full" id="exp">Export my data (JSON)</button>
    <button class="btn ghost full" id="clrchat">Clear doc chat</button>
    <button class="btn danger full" id="erase">Erase everything</button></section>
  <section class="card"><div class="eyebrow">Evidence library</div><p class="muted small">Every estimate in Life Force comes from these studies. Tap one to read it.</p>
    <div class="lib">${Object.entries(STUDIES).map(([id, s]) => `<button data-study="${id}">${esc(s.cite)}</button>`).join('')}</div></section>
  <section class="card"><div class="eyebrow">How the estimates work</div><p class="muted small">Your last ${WINDOW} scans are averaged into factor scores from 0 to 1. Each habit is given an evidence-based range of healthy years it can add or cost (for example, movement ±3 yrs and smoking up to −10 yrs), adjusted for your age. Disease risks combine each factor's reported risk reduction and are compared with an average adult. These are rough, educational estimates.</p></section>
  ${disclaimer()}`;
  $('#gp').onclick = e => { const bt = e.target.closest('button'); if (!bt) return; S.settings.goalPct = +bt.dataset.v; save(); buzz(); $$('#gp button').forEach(x => x.classList.toggle('on', x === bt)); toast(`Goal set to +${bt.dataset.v}% this month`); };
  $('#exp').onclick = () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'life-force-data.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#clrchat').onclick = () => confirmSheet('Clear doc chat?', 'Your scans stay. Only the conversation is removed.', 'Clear', () => { S.chat = []; save(); toast('Chat cleared'); route(); });
  $('#erase').onclick = () => confirmSheet('Erase everything?', 'This permanently deletes your profile, every scan and the coach chat from this device. It cannot be undone.', 'Erase all', () => {
    try { localStorage.removeItem(KEY); } catch (e) {}
    S = blank(); toast('All data erased'); location.hash = '#/'; route();
  });
}

/* ----- scan tips (the instant feedback from each answer) ----- */
function scanTips(e) {
  if (!e) return [];
  const out = QUESTIONS.filter(q => e.answers[q.id] != null).map(q => {
    const g = normQ(q, e.answers[q.id]), key = g < .35 ? 'bad' : g < .7 ? 'ok' : 'good', [text, st] = q.insight[key];
    return { factor: q.factor, label: q.label, val: e.answers[q.id] + '/10', key, g, text, st };
  });
  for (const pk of PICKS) {
    const v = e[pk.id]; if (v == null) continue;
    const g = pk.id === 'alcohol' ? ALC_X[v] : SMOKE_X[v], [text, st] = pk.insight[v];
    out.push({ factor: pk.id, label: pk.id === 'alcohol' ? 'Alcohol' : 'Smoking', val: pk.options.find(o => String(o.v) === String(v)).l + (pk.id === 'alcohol' ? '/wk' : ''), key: g < .35 ? 'bad' : g < .95 ? 'ok' : 'good', g, text, st });
  }
  return out.sort((p, q) => p.g - q.g);
}

/* ----- body map ----- */
const LIMB = `<path class="bp" data-part="arm" d="M57 88 Q40 92 38 118 L30 200 L26 258 Q26 268 36 268 Q42 266 44 256 L52 198 L60 128 Z"/><ellipse class="bp" data-part="hand" cx="33" cy="283" rx="9" ry="15"/><path class="bp" data-part="leg" d="M62 236 Q80 246 99 244 L97 330 L94 410 Q92 420 84 420 Q76 420 76 410 L70 330 Q62 280 62 236 Z"/><ellipse class="bp" data-part="foot" cx="85" cy="428" rx="13" ry="7"/>`;
const SILHOUETTE = `<ellipse class="bp" data-part="head" cx="100" cy="34" rx="23" ry="27"/><rect class="bp" data-part="neck" x="89" y="56" width="22" height="24" rx="8"/><path class="bp" data-part="torso" d="M58 86 Q100 72 142 86 Q150 92 148 122 Q142 168 136 200 Q140 220 140 238 Q100 252 60 238 Q60 220 64 200 Q58 168 52 122 Q50 92 58 86 Z"/>${LIMB}<g transform="translate(200 0) scale(-1 1)">${LIMB}</g>`;
const painColor = lv => `hsl(${goodHue(1 - (lv - 1) / 9)} 78% 58%)`;
const bodyIcon = () => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="bi"><circle cx="12" cy="4.5" r="2.5"/><path d="M12 8v7m0 0-3 6m3-6 3 6M6 10.5l6-1 6 1"/></svg>`;
function bodySvg(side, dots, { mini = false, ghost = [], sel = -1 } = {}) {
  const detail = side === 'front' ? `<path class="bd" d="M84 118 Q100 126 116 118 M100 178 v3"/>` : `<path class="bd" d="M100 90 V230 M72 104 Q82 124 93 112 M128 104 Q118 124 107 112 M76 232 Q100 222 124 232"/>`;
  const L = side === 'front' ? ['R', 'L'] : ['L', 'R'];
  return `<svg class="body-svg${mini ? ' mini' : ''}" viewBox="0 0 200 445" data-side="${side}" role="img" aria-label="${side} of body">
    <g class="sil">${SILHOUETTE}</g>${detail}
    ${ghost.filter(d => d.side === side).map(d => `<circle cx="${d.x}" cy="${d.y}" r="8" class="hotdot" fill="${painColor(d.level)}"/>`).join('')}
    ${dots.map((d, i) => d.side !== side ? '' : `<g class="pdot${i === sel ? ' sel' : ''}" data-i="${i}" transform="translate(${d.x} ${d.y})"><circle class="pd-ring" r="10" fill="${painColor(d.level)}"/><circle r="6.5" fill="${painColor(d.level)}" stroke="#fff" stroke-width="2.2"/>${mini ? '' : `<text y="2.6" class="pd-n">${i + 1}</text>`}</g>`).join('')}
    ${mini ? '' : `<text x="6" y="16" class="lr">${L[0]}</text><text x="186" y="16" class="lr">${L[1]}</text>`}</svg>`;
}
function regionOf(d) {
  const { x, y, side, part } = d, front = side === 'front', dx = x - 100;
  let key;
  if (part === 'head') key = 'head';
  else if (part === 'neck') key = 'neck';
  else if (part === 'torso') key = y < 118 && Math.abs(dx) > 26 ? 'shoulder' : y < 150 ? (front ? 'chest' : 'upperback') : y < 205 ? (front ? 'abdomen' : 'lowerback') : (!front && y < 220 ? 'lowerback' : 'hip');
  else if (part === 'arm') key = y < 108 ? 'shoulder' : y < 205 ? 'arm' : 'wrist';
  else if (part === 'hand') key = 'wrist';
  else if (part === 'leg') key = y < 252 ? 'hip' : y < 322 ? 'thigh' : y < 350 ? 'knee' : 'calf';
  else key = 'foot';
  const center = ['head', 'neck', 'chest', 'upperback', 'abdomen', 'lowerback'].includes(key) && Math.abs(dx) < 12;
  const lr = center ? '' : ((dx < 0) === front ? 'Right ' : 'Left ');
  const nm = front ? REGIONS[key].front : REGIONS[key].back;
  return { key, label: lr + (lr ? nm.toLowerCase() : nm) };
}
const latestMap = () => { const m = [...(S.bodyMaps || [])].sort((a, b) => b.t - a.t); return m[0] || null; };
function bodyCard() {
  const m = latestMap();
  if (!m || !m.dots.length) return `<section class="card bm-card" style="--i:6"><div class="card-h"><div class="eyebrow">Body map</div></div>
    <p class="muted small">Tap on a body diagram to show exactly where it hurts. You'll get research-based advice for each area, and it's tracked over time.</p><a class="btn ghost full" href="#/body">Open body map</a></section>`;
  const top = [...m.dots].sort((a, b) => b.level - a.level).slice(0, 3);
  return `<section class="card bm-card" style="--i:6"><div class="card-h"><div class="eyebrow">Body map · ${fmtDate(m.t)}</div><a class="link" href="#/body">Update</a></div>
    <div class="bm-row"><div class="bm-mini">${bodySvg('front', m.dots, { mini: true })}${bodySvg('back', m.dots, { mini: true })}</div>
    <div class="bm-list">${top.map(d => `<div class="bm-item"><span class="lvl" style="background:${painColor(d.level)}">${d.level}</span>${esc(regionOf(d).label)}</div>`).join('')}${m.dots.length > 3 ? `<div class="muted small">+${m.dots.length - 3} more</div>` : ''}</div></div></section>`;
}
let bodyDraft = null;
function renderBody(params) {
  setTab('body');
  const editId = params.get('id');
  const editing = editId ? (S.bodyMaps || []).find(m => m.id === editId) : null;
  const last = latestMap();
  if (!bodyDraft || bodyDraft.forId !== (editId || null)) {
    const src = editing || last;
    bodyDraft = { forId: editId || null, dots: src ? src.dots.map(d => ({ ...d })) : [], side: 'front', fromLast: !editing && !!last };
  }
  const D = bodyDraft;
  const maps = [...(S.bodyMaps || [])].sort((a, b) => b.t - a.t);
  const month = maps.filter(m => m.t >= Date.now() - 30 * 864e5);
  const ghost = month.flatMap(m => m.dots);
  view().innerHTML = `${header(editing ? 'Editing body map' : 'Body map')}
  <div class="scan-intro">${editing ? `Editing your map from <b>${fmtDT(editing.t)}</b>.` : D.fromLast && D.dots.length ? 'Started from your last map. <b>Tap a spot to change or remove it.</b>' : '<b>Tap anywhere it hurts.</b> Add as many spots as you need.'}</div>
  ${pendingScan ? `<a class="btn ghost full back-scan" href="#/scan">← Back to your scan</a>` : ''}
  <section class="card body-card">
    <div class="seg" id="side">${['front', 'back'].map(v => `<button data-v="${v}" class="${D.side === v ? 'on' : ''}">${v === 'front' ? 'Front' : 'Back'}</button>`).join('')}</div>
    <div class="body-wrap" id="bodywrap">${bodySvg(D.side, D.dots)}</div>
    <div class="muted small center">Dot color = how bad it is. Your left and right are marked at the top.</div>
  </section>
  <div id="spots"></div>
  <div id="advice"></div>
  <div class="map-bar"><div class="live-in"><div class="live-stats"><div><div class="eyebrow tight">Spots</div><div class="lv num" id="spotn">${D.dots.length}</div></div><div><div class="eyebrow tight">Worst</div><div class="lv num" id="worst">–</div></div></div>
    <button class="btn primary" id="savemap">${editing ? 'Save changes' : 'Save map'}</button></div></div>
  ${month.length ? `<section class="card"><div class="card-h"><div class="eyebrow">Last 30 days · hotspots</div><span class="muted small">${month.length} map${month.length > 1 ? 's' : ''}</span></div>
    <div class="bm-mini hot">${bodySvg('front', [], { mini: true, ghost })}${bodySvg('back', [], { mini: true, ghost })}</div></section>` : ''}
  ${maps.length ? `<section class="card"><div class="card-h"><div class="eyebrow">Body map history</div></div>
    ${maps.map(m => { const w = m.dots.reduce((a, d) => Math.max(a, d.level), 0); const regs = [...new Set(m.dots.map(d => REGIONS[regionOf(d).key].front))];
      return `<div class="hist"><div class="hist-s num" style="--h:${goodHue(1 - (Math.max(w, 1) - 1) / 9)}">${m.dots.length}</div><div class="hist-d"><div>${fmtDT(m.t)}</div><div class="muted small">${esc(regs.join(', ') || 'No pain')}${w ? ` · worst ${w}/10` : ''}</div></div><a class="icon-btn" href="#/body?id=${m.id}">Edit</a><button class="icon-btn del" data-delmap="${m.id}" aria-label="Delete">✕</button></div>`; }).join('')}</section>` : ''}
  ${disclaimer()}`;
  const drawBody = () => { $('#bodywrap').innerHTML = bodySvg(D.side, D.dots); };
  function refresh() {
    drawBody();
    $('#spotn').textContent = D.dots.length;
    $('#worst').textContent = D.dots.length ? Math.max(...D.dots.map(d => d.level)) + '/10' : '–';
    $('#spots').innerHTML = D.dots.length ? `<section class="card"><div class="eyebrow">Your spots</div>${D.dots.map((d, i) => `<button class="spot" data-i="${i}"><span class="lvl" style="background:${painColor(d.level)}">${i + 1}</span><span class="spot-b"><b>${esc(regionOf(d).label)}</b><span class="muted small">${d.level}/10 · ${esc(d.type)} · ${esc((PAIN_DURS.find(x => x[0] === d.dur) || [, ''])[1])}${d.note ? ' · “' + esc(d.note.slice(0, 60)) + (d.note.length > 60 ? '…' : '') + '”' : ''}</span></span><span class="muted">${d.side === 'front' ? 'Front' : 'Back'}</span></button>`).join('')}</section>` : '';
    const keys = [...new Set(D.dots.map(d => regionOf(d).key))];
    const nerve = D.dots.some(d => /Numb|Burning/.test(d.type)), chronic = D.dots.some(d => d.dur === 'months');
    $('#advice').innerHTML = keys.length ? `<section class="card"><div class="card-h"><div class="eyebrow">What the research says</div><span class="muted small">for your spots</span></div>
      ${keys.map(k => { const r = REGIONS[k]; return `<div class="advice"><div class="advice-h">${esc(r.front)}</div><ul class="tips">${r.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul><div class="check">${esc(r.check)}</div>${r.study ? `<div class="r-cite">${cite(r.study)}</div>` : ''}</div>`; }).join('')}
      ${chronic ? `<div class="advice"><div class="advice-h">Pain lasting months</div><div class="small">Pain lasting 3+ months is classed as chronic. Exercise therapy has the strongest evidence, and better sleep and stress care lower pain sensitivity. ${cite('hayden2021')}</div></div>` : ''}
      ${nerve ? `<div class="advice"><div class="advice-h">Burning, numbness or tingling</div><div class="small">These can mean an irritated nerve. It's worth getting checked, especially if it spreads or comes with weakness.</div></div>` : ''}
    </section>` : '';
  }
  function editDot(i) {
    const d = D.dots[i]; if (!d) return;
    const r = regionOf(d);
    sheet(`<div class="eyebrow">Spot ${i + 1} · ${d.side === 'front' ? 'front' : 'back'}</div><h3>${esc(r.label)}</h3>
      <div class="lbl">How bad is it?</div><div class="scale" id="dlv">${Array.from({ length: 10 }, (_, k) => `<button class="n ${d.level === k + 1 ? 'on' : ''}" data-v="${k + 1}" style="--h:${goodHue(1 - k / 9)}">${k + 1}</button>`).join('')}</div>
      <div class="lbl">What does it feel like?</div><div class="tagset" id="dty">${PAIN_TYPES.map(t => `<button class="${d.type === t ? 'on' : ''}" data-v="${t}">${t}</button>`).join('')}</div>
      <div class="lbl">How long has it been going on?</div><div class="seg" id="ddu">${PAIN_DURS.map(([v, l]) => `<button class="${d.dur === v ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="lbl">Describe it <span class="opt">optional</span></div><textarea class="note" id="dnote" rows="2" maxlength="400" placeholder="e.g. worse in the morning, started after lifting…">${esc(d.note || '')}</textarea>
      <div class="row gap"><button class="btn danger" id="ddel">Remove</button><button class="btn primary" id="dok">Done</button></div>`);
    const pick = (id, key, num) => $('#' + id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; buzz(6); d[key] = num ? +b.dataset.v : b.dataset.v; $$('#' + id + ' button').forEach(x => x.classList.toggle('on', x === b)); refresh(); });
    pick('dlv', 'level', true); pick('dty', 'type'); pick('ddu', 'dur');
    $('#dnote').oninput = e => { d.note = e.target.value; };
    $('#ddel').onclick = () => { D.dots.splice(i, 1); closeSheet(); refresh(); buzz(10); };
    $('#dok').onclick = () => { closeSheet(); refresh(); };
  }
  $('#side').onclick = e => { const b = e.target.closest('button'); if (!b) return; D.side = b.dataset.v; buzz(); $$('#side button').forEach(x => x.classList.toggle('on', x === b)); drawBody(); };
  $('#bodywrap').addEventListener('click', e => {
    const dot = e.target.closest('.pdot'); if (dot) { editDot(+dot.dataset.i); return; }
    const part = e.target.closest('.bp'); if (!part) return;
    const svg = $('#bodywrap svg'), pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    D.dots.push({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, side: D.side, part: part.dataset.part, level: 5, type: 'Aching', dur: 'days', note: '' });
    buzz(12); refresh(); editDot(D.dots.length - 1);
  });
  $('#spots').addEventListener('click', e => { const b = e.target.closest('.spot'); if (!b) return; const d = D.dots[+b.dataset.i]; if (d.side !== D.side) { D.side = d.side; $$('#side button').forEach(x => x.classList.toggle('on', x.dataset.v === d.side)); } editDot(+b.dataset.i); });
  $('#savemap').onclick = () => {
    buzz(20);
    const dots = D.dots.map(d => ({ ...d, note: (d.note || '').trim() }));
    if (editing) { editing.dots = dots; toast('Body map updated'); }
    else { S.bodyMaps = S.bodyMaps || []; S.bodyMaps.push({ id: uid(), t: Date.now(), dots }); toast(dots.length ? 'Body map saved' : 'Saved: no pain today'); }
    save(); bodyDraft = null;
    location.hash = pendingScan ? '#/scan' : '#/body';
    if (!pendingScan) route();
  };
  view().addEventListener('click', e => {
    const d = e.target.closest('[data-delmap]'); if (!d) return;
    confirmSheet('Delete this body map?', 'It will be removed from your history.', 'Delete', () => { S.bodyMaps = S.bodyMaps.filter(m => m.id !== d.dataset.delmap); save(); bodyDraft = null; toast('Body map deleted'); route(); });
  });
  refresh();
}

/* ---------- router ---------- */
function route() {
  closeSheet();
  const v = view(); v.onclick = null; const nv = v.cloneNode(false); v.replaceWith(nv); // drop old listeners
  const h = location.hash.replace(/^#\/?/, '') || 'pulse';
  const [name, qs] = h.split('?');
  const params = new URLSearchParams(qs || '');
  if (!S.profile) { renderOnboard(false); return; }
  document.body.classList.remove('no-tabs');
  ({ pulse: renderPulse, scan: renderScan, result: renderResult, coach: renderCoach, body: renderBody, trends: renderTrends, you: renderYou, profile: () => renderOnboard(true) }[name] || renderPulse)(params);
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
