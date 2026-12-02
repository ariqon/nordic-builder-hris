/* Nordic Builder HRIS – demoapp. All data lagras lokalt i webbläsaren. */
(function () {
  'use strict';
  const KEY = 'nb-hris-v3';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) { const s = JSON.parse(raw); if (s.version === 3) return s; } } catch (e) { /* ignore */ }
    return window.NB_SEED();
  }
  let S = load();
  let role = localStorage.getItem(KEY + '-role') || 'hr';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };
  const TODAY = S.today;
  let byId = {};
  const reindex = () => { byId = Object.fromEntries(S.employees.map((e) => [e.id, e])); };
  reindex();

  // ---------- Hjälpare ----------
  const E = (id) => byId[id];
  const fullName = (e) => (e ? `${e.firstName} ${e.lastName}` : '–');
  const meId = () => S.personas[role];
  const me = () => E(meId());
  const deptName = (id) => (S.depts.find((d) => d.id === id) || {}).name || id;
  const reports = (id) => S.employees.filter((e) => e.managerId === id);
  function subtree(id) { const out = [], st = [id]; while (st.length) { const x = st.pop(); for (const r of reports(x)) { out.push(r); st.push(r.id); } } return out; }
  const isManager = (e) => S.employees.some((x) => x.managerId === e.id);
  const scope = () => (role === 'hr' ? S.employees : role === 'manager' ? subtree(meId()) : [me()]);
  const inMyTree = (e) => subtree(meId()).some((x) => x.id === e.id);
  const canSeePay = (e) => role === 'hr' || e.id === meId() || (role === 'manager' && inMyTree(e));
  const canManage = (e) => role === 'hr' || (role === 'manager' && inMyTree(e));
  const nf = new Intl.NumberFormat('sv-SE');
  const kr = (n) => nf.format(Math.round(n)) + ' kr';
  const mkr = (n) => (n / 1e6).toLocaleString('sv-SE', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' Mkr';
  const pct = (n, d = 1) => (isFinite(n) ? n : 0).toLocaleString('sv-SE', { maximumFractionDigits: d, minimumFractionDigits: d }) + ' %';
  const fmtD = (s) => (s ? new Date(s + 'T12:00:00').toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', year: 'numeric' }) : '–');
  const fmtDs = (s) => (s ? new Date(s + 'T12:00:00').toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' }) : '–');
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const days = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
  const years = (a, b = TODAY) => days(a, b) / 365.25;
  const age = (e) => Math.floor(years(e.birthDate));
  const tenureTxt = (e) => { const y = years(e.startDate); return y < 1 ? Math.max(0, Math.round(y * 12)) + ' mån' : y.toFixed(1).replace('.', ',') + ' år'; };
  const median = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const isWeekday = (s) => { const d = new Date(s + 'T12:00:00').getDay(); return d !== 0 && d !== 6; };
  const workdays = (from, to) => { let n = 0; for (let d = from; d <= to; d = addDays(d, 1)) if (isWeekday(d)) n++; return n; };
  const levelName = (l) => S.levels[l].name;
  const bandMid = (l) => (S.levels[l].min + S.levels[l].max) / 2;
  const compa = (e) => e.salary / bandMid(e.level);

  const AV = ['#2f7a66', '#3b6ea8', '#a2573a', '#7a5ba8', '#4f7d2f', '#a8456b', '#2d6f86', '#8a6a1f'];
  function avatar(e, cls = '') { const h = [...e.id].reduce((a, c) => a + c.charCodeAt(0), 0); return `<span class="avatar ${cls}" style="background:${AV[h % AV.length]}">${esc(e.firstName[0] + e.lastName[0])}</span>`; }
  const personChip = (e, sub) => `<a class="person" href="#/person/${e.id}">${avatar(e)}<span class="meta"><b>${esc(fullName(e))}</b><span>${esc(sub ?? e.title)}</span></span></a>`;
  const statusTag = (s) => `<span class="tag ${({ Aktiv: 'good', Föräldraledig: 'blue', Tjänstledig: 'blue', Uppsägningstid: 'warn', Avslutad: 'bad' })[s] || ''}">${esc(s)}</span>`;
  const reviewTag = (s) => `<span class="tag ${({ Klar: 'good', Pågår: 'warn', 'Ej påbörjad': '' })[s] || ''}">${esc(s)}</span>`;
  const leaveTag = (s) => `<span class="tag ${({ Godkänd: 'good', Väntar: 'warn', Avslagen: 'bad' })[s] || ''}">${esc(s)}</span>`;

  function log(action, target) {
    S.audit.unshift({ ts: new Date().toISOString(), who: fullName(me()), role: ROLES[role].label, action, target: target || '' });
    S.audit = S.audit.slice(0, 300);
    save();
  }
  function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
  function download(name, text, type = 'text/csv;charset=utf-8') { const b = new Blob(['﻿' + text], { type }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  const csv = (rows) => rows.map((r) => r.map((c) => { const s = String(c ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\n');

  // ---------- Diagram ----------
  function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
  function roundTop(x, y, w, h, r) { r = Math.max(0, Math.min(r, h, w / 2)); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; }
  const legend = (series) => `<div class="legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`;
  function columnChart({ labels, series, height = 210, fmt = (v) => nf.format(v), stacked = false }) {
    const W = 640, H = height, pl = 44, pr = 6, pt = 10, pb = 24, iw = W - pl - pr, ih = H - pt - pb;
    const max = niceMax(Math.max(1, ...labels.map((_, i) => (stacked ? sum(series.map((s) => s.values[i])) : Math.max(...series.map((s) => s.values[i]))))));
    let g = '';
    for (let t = 0; t <= 4; t++) { const y = pt + ih - (ih * t) / 4; g += `<line class="gridline" x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end">${esc(fmt((max * t) / 4))}</text>`; }
    const bw = iw / labels.length, inner = Math.min(bw * 0.72, stacked ? 34 : series.length * 26), sw = stacked ? inner : (inner - (series.length - 1) * 2) / series.length;
    labels.forEach((l, i) => {
      const x0 = pl + bw * i + (bw - inner) / 2; let acc = 0;
      series.forEach((s, j) => {
        const v = s.values[i]; if (!(v > 0)) return; const h = (ih * v) / max; let x, y;
        if (stacked) { x = x0; y = pt + ih - (ih * (acc + v)) / max; acc += v; } else { x = x0 + j * (sw + 2); y = pt + ih - h; }
        const top = !stacked || j === series.length - 1 || series.slice(j + 1).every((ss) => !(ss.values[i] > 0));
        g += `<path d="${roundTop(x, y + (stacked && !top ? 0 : 0), sw, h - (stacked && j > 0 ? 2 : 0), top ? 4 : 0)}" fill="${s.color}"/>`;
      });
      const tip = `<b>${esc(l)}</b><br>` + series.map((s) => `${esc(s.name)}: ${esc(fmt(s.values[i]))}`).join('<br>');
      g += `<rect class="hit" x="${pl + bw * i}" y="${pt}" width="${bw}" height="${ih}" data-tip="${esc(tip)}"/>`;
      if (labels.length <= 13 || i % 2 === 0) g += `<text x="${pl + bw * i + bw / 2}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`;
    });
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img">${g}</svg></div>` + (series.length > 1 ? legend(series) : '');
  }
  function hbars(items, { fmt = (v) => nf.format(v), color = 'var(--s1)', max } = {}) {
    if (!items.length) return '<div class="empty">Ingen data</div>';
    const mn = Math.min(0, ...items.map((i) => i.value)), mx = max ?? Math.max(0, ...items.map((i) => i.value)), range = mx - mn || 1, z = (-mn / range) * 100;
    return `<div class="hbars">${items.map((it) => { const w = (Math.abs(it.value) / range) * 100, left = it.value < 0 ? z - w : z;
      return `<div class="hb-row" data-tip="${esc(it.tip || `<b>${esc(it.label)}</b>: ${esc(fmt(it.value))}`)}"><div class="hb-lab">${esc(it.label)}</div><div class="hb-track">${mn < 0 ? `<span class="hb-zero" style="left:${z}%"></span>` : ''}<i style="left:${left}%;width:${Math.max(w, 0.6)}%;background:${it.color || color}"></i></div><div class="hb-val num">${esc(fmt(it.value))}</div></div>`; }).join('')}</div>`;
  }
  function stepLine(points, { height = 200, fmt = (v) => nf.format(v) } = {}) {
    const W = 640, H = height, pl = 58, pr = 12, pt = 12, pb = 24, iw = W - pl - pr, ih = H - pt - pb;
    const pts = points.slice(); pts.push({ x: TODAY, y: pts[pts.length - 1].y, ghost: true });
    const t0 = new Date(pts[0].x).getTime(), t1 = new Date(TODAY).getTime() + 864e5 * 30;
    const ymin = Math.floor(Math.min(...pts.map((p) => p.y)) * 0.9 / 5000) * 5000, ymax = niceMax(Math.max(...pts.map((p) => p.y)) * 1.04 - ymin) + ymin;
    const X = (s) => pl + ((new Date(s).getTime() - t0) / (t1 - t0 || 1)) * iw, Y = (v) => pt + ih - ((v - ymin) / (ymax - ymin)) * ih;
    let g = '';
    for (let t = 0; t <= 4; t++) { const v = ymin + ((ymax - ymin) * t) / 4, y = Y(v); g += `<line class="gridline" x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end">${esc(fmt(v))}</text>`; }
    let d = `M${X(pts[0].x)},${Y(pts[0].y)}`;
    for (let i = 1; i < pts.length; i++) d += `H${X(pts[i].x)}V${Y(pts[i].y)}`;
    g += `<path d="${d}" fill="none" stroke="var(--s1)" stroke-width="2"/>`;
    const yrs = new Set(); pts.forEach((p) => yrs.add(p.x.slice(0, 4)));
    [...yrs].forEach((y) => { const x = X(`${y}-07-01`); if (x > pl && x < W - pr) g += `<text x="${x}" y="${H - 6}" text-anchor="middle">${y}</text>`; });
    pts.filter((p) => !p.ghost).forEach((p) => { g += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5" fill="var(--s1)" stroke="var(--surface)" stroke-width="2"/><circle class="hit" cx="${X(p.x)}" cy="${Y(p.y)}" r="12" data-tip="${esc(`<b>${fmtD(p.x)}</b><br>${esc(fmt(p.y))}${p.label ? '<br>' + esc(p.label) : ''}`)}"/>`; });
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img">${g}</svg></div>`;
  }
  const progBar = (p, cls) => `<div class="bar ${cls || (p >= 0.7 ? 'good' : p >= 0.4 ? 'warn' : 'bad')}"><i style="width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%"></i></div>`;
  const stackbar = (segs) => { const t = sum(segs.map((s) => s.value)) || 1; return `<div class="stackbar">${segs.filter((s) => s.value > 0).map((s) => `<i style="width:${(s.value / t) * 100}%;background:${s.color}" data-tip="${esc(`<b>${esc(s.label)}</b>: ${s.value} (${Math.round((s.value / t) * 100)} %)`)}"></i>`).join('')}</div><div class="legend">${segs.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.label)} <b class="num">${s.value}</b></span>`).join('')}</div>`; };

  // ---------- Ikoner ----------
  const IC = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.7-3.6 3.3-5.5 6.5-5.5s5.8 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14.5c2.3.2 4 1.7 4.5 4.5"/>',
    org: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v5M18 9.5v5"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    flow: '<path d="M4 6h10M4 12h16M4 18h7"/><path d="M17 3l3 3-3 3"/>',
    brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;

  const ROLES = {
    hr: { label: 'HR-administratör', desc: 'Full åtkomst till hela bolaget' },
    manager: { label: 'Chef', desc: 'Ser och hanterar sitt eget team' },
    employee: { label: 'Medarbetare', desc: 'Självservice för den egna profilen' },
  };
  const ALL = ['hr', 'manager', 'employee'];
  const NAV = [
    { sep: 'Start' },
    { id: '', label: () => (role === 'employee' ? 'Min sida' : 'Översikt'), icon: 'home', roles: ALL },
    { id: 'person/' + '__me', label: 'Min profil', icon: 'me', roles: ALL },
    { sep: 'Personal' },
    { id: 'personal', label: 'Personalregister', icon: 'users', roles: ALL },
    { id: 'org', label: 'Organisation', icon: 'org', roles: ALL },
    { sep: 'Prestation & mål' },
    { id: 'prestation', label: 'Medarbetarsamtal', icon: 'star', roles: ALL, badge: () => reviewTodo().length },
    { id: 'okr', label: 'Mål & OKR', icon: 'target', roles: ALL },
    { sep: 'Lön & tid' },
    { id: 'lon', label: 'Löner', icon: 'money', roles: ['hr', 'manager'] },
    { id: 'franvaro', label: 'Frånvaro', icon: 'cal', roles: ALL, badge: () => (role === 'employee' ? 0 : pendingLeave().length) },
    { sep: 'Processer & analys' },
    { id: 'onboarding', label: 'On- & offboarding', icon: 'flow', roles: ['hr', 'manager'] },
    { id: 'rekrytering', label: 'Rekrytering', icon: 'brief', roles: ['hr', 'manager'] },
    { id: 'rapporter', label: 'Rapporter & analys', icon: 'chart', roles: ['hr'] },
    { sep: 'System' },
    { id: 'om', label: 'Om demot & logg', icon: 'info', roles: ALL },
  ];

  // ---------- Domänlogik ----------
  const pendingLeave = () => { const sc = new Set(scope().map((e) => e.id)); return S.leave.filter((l) => l.status === 'Väntar' && sc.has(l.employeeId) && l.employeeId !== meId()); };
  const currentCycle = () => S.cycles.find((c) => c.status === 'Pågår') || S.cycles[0];
  const reviewFor = (id, cyc) => S.reviews.find((r) => r.employeeId === id && r.cycle === cyc);
  function reviewTodo() {
    const c = currentCycle().id;
    if (role === 'employee') return S.reviews.filter((r) => r.cycle === c && r.employeeId === meId() && r.selfStatus !== 'Klar');
    const sc = new Set(role === 'hr' ? reports(meId()).map((e) => e.id) : reports(meId()).map((e) => e.id));
    return S.reviews.filter((r) => r.cycle === c && sc.has(r.employeeId) && r.mgrStatus !== 'Klar');
  }
  function krProgress(k) {
    if (k.auto === 'reviews' || (k.title.startsWith('Genomförda medarbetarsamtal'))) { const rs = S.reviews.filter((r) => r.cycle === currentCycle().id); k.current = Math.round((rs.filter((r) => r.mgrStatus === 'Klar').length / (rs.length || 1)) * 100); }
    const p = k.dir === 'down' ? (k.start - k.current) / (k.start - k.target || 1) : (k.current - k.start) / (k.target - k.start || 1);
    return Math.max(0, Math.min(1, p));
  }
  const objProgress = (o) => avg(o.krs.map(krProgress));
  const vacationLeft = (e) => e.vacationDays + e.vacationSaved - e.vacationUsed;
  const monthlyCost = (es) => sum(es.map((e) => (e.salary * e.workPct) / 100)) * (1 + S.company.employerFee / 100);
  const latestRated = (id) => { const h = reviewFor(id, 'H26'); if (h && h.mgrStatus === 'Klar') return h; const v = reviewFor(id, 'V26'); return v && v.rating ? v : null; };
  const RATING = { 1: 'Når inte förväntan', 2: 'Når delvis förväntan', 3: 'Når förväntan', 4: 'Överträffar förväntan', 5: 'Exceptionell' };
  const POT = { 1: 'Begränsad', 2: 'Växer i rollen', 3: 'Hög potential' };

  // ---------- Layout ----------
  const ui = { personal: { q: '', dept: '', loc: '', status: '', type: '', sort: 'name', dir: 1 }, orgOpen: new Set(), revFilter: { q: '', dept: '', status: '' }, nbCycle: 'H26', okrMode: 'tree', calOffset: 0 };
  let lastHash = null;

  function shell() {
    document.body.innerHTML = `
    <div class="app">
      <aside class="sidebar" id="sidebar">
        <div class="logo"><div class="logo-mark">NB</div><div class="logo-text"><b>Nordic Builder AB</b><span>HR-system · demo</span></div></div>
        <nav class="nav" id="nav"></nav>
        <div class="sidebar-foot">Fiktiv data · 145 medarbetare<br>Ändringar sparas i din webbläsare.</div>
      </aside>
      <div class="main">
        <header class="topbar">
          <button class="btn sm menu-btn" data-act="menu" aria-label="Meny">${icon('menu')}</button>
          <div class="search">${icon('search')}<input id="gsearch" placeholder="Sök medarbetare, roll, avdelning…" autocomplete="off"><div class="search-results" id="gresults"></div></div>
          <div class="role-switch"><span class="demo-pill">DEMO</span><span class="small muted lbl">Visa som</span>
            <select id="roleSel">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${k === role ? 'selected' : ''}>${v.label} – ${esc(fullName(E(S.personas[k])))}</option>`).join('')}</select></div>
        </header>
        <div id="view"></div>
      </div>
    </div><div id="modal-root"></div>`;
  }
  function renderNav() {
    const [r] = route();
    $('#nav').innerHTML = NAV.filter((n) => n.sep || n.roles.includes(role)).map((n) => {
      if (n.sep) return `<div class="sep">${n.sep}</div>`;
      const id = n.id.replace('__me', meId()); const lab = typeof n.label === 'function' ? n.label() : n.label;
      const active = (r || '') === id.split('/')[0] && (id.startsWith('person/') ? location.hash.includes(meId()) : !(r === 'person'));
      const b = n.badge ? n.badge() : 0;
      return `<a href="#/${id}" class="${active ? 'active' : ''}">${icon(n.icon)}<span>${lab}</span>${b ? `<span class="badge">${b}</span>` : ''}</a>`;
    }).join('');
  }
  const route = () => location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  function render() {
    const parts = route(); const [r, a, b] = parts;
    const navItem = NAV.find((n) => n.id === r);
    let html;
    try {
      if (navItem && !navItem.roles.includes(role)) html = noAccess();
      else html = (VIEWS[r] || VIEWS[''])(a, b);
    } catch (err) { console.error(err); html = `<div class="page"><div class="card">Något gick fel: ${esc(err.message)}</div></div>`; }
    $('#view').innerHTML = html;
    renderNav();
    const h = location.hash; if (h !== lastHash) { window.scrollTo(0, 0); lastHash = h; }
    $('#sidebar').classList.remove('open');
    afterRender.splice(0).forEach((fn) => fn());
  }
  const afterRender = [];
  const noAccess = () => `<div class="page"><div class="card empty"><h2>Ingen behörighet</h2><p>Rollen <b>${ROLES[role].label}</b> har inte åtkomst till den här delen. Byt roll uppe till höger för att testa.</p></div></div>`;
  const pageHead = (title, sub, actions = '') => `<div class="page-head"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="actions">${actions}</div></div>`;
  const kpi = (label, value, delta, cls = '') => `<div class="card kpi"><div class="label">${label}</div><div class="value">${value}</div>${delta ? `<div class="delta ${cls}">${delta}</div>` : ''}</div>`;
  const tabs = (base, items, active) => `<div class="tabs">${items.map(([id, label]) => `<a href="#/${base}/${id}" class="${id === active ? 'active' : ''}">${label}</a>`).join('')}</div>`;

  // ---------- Modal ----------
  function modal(title, body, foot = '', opts = {}) {
    $('#modal-root').innerHTML = `<div class="modal-bg" data-act="modal-bg"><div class="modal ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true"><div class="modal-head"><h2>${title}</h2><button class="btn ghost sm x" data-act="close">✕</button></div><div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div></div>`;
    const f = $('#modal-root input, #modal-root select, #modal-root textarea'); if (f && !opts.nofocus) f.focus();
  }
  const closeModal = () => { $('#modal-root').innerHTML = ''; };
  const formData = () => { const o = {}; document.querySelectorAll('#modal-root [name]').forEach((el) => { o[el.name] = el.type === 'checkbox' ? el.checked : el.value; }); return o; };
  const opt = (v, label, sel) => `<option value="${esc(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${esc(label ?? v)}</option>`;
  const field = (label, inner) => `<div class="field"><label>${label}</label>${inner}</div>`;

  // =========================================================
  // VYER
  // =========================================================
  const VIEWS = {};

  // ---------- Översikt ----------
  VIEWS[''] = function () {
    if (role === 'employee') return myPage();
    const emps = scope(); const isHr = role === 'hr';
    const n = emps.length, fte = sum(emps.map((e) => e.workPct)) / 100;
    const yearAgo = addDays(TODAY, -365);
    const hires = emps.filter((e) => e.startDate > yearAgo).length;
    const leavers = isHr ? S.leavers.length : 0;
    const attr = (leavers / (n - hires / 2 + leavers / 2)) * 100;
    const sick = (sum(emps.map((e) => e.sickDays12m)) / (n * 225)) * 100;
    const women = emps.filter((e) => e.gender === 'K').length;
    const todo = [];
    const pl = pendingLeave(); if (pl.length) todo.push(['Frånvaroansökningar att godkänna', pl.length, '#/franvaro', 'warn']);
    const rt = reviewTodo(); if (rt.length) todo.push(['Medarbetarsamtal att slutföra (dina direktrapporter)', rt.length, '#/prestation/samtal', 'warn']);
    if (isHr) { const notStarted = Object.values(S.salaryReview.managerStatus).filter((s) => s === 'Ej påbörjad').length; if (notStarted) todo.push(['Chefer som inte påbörjat löneöversynen', notStarted, '#/lon/oversyn', '']); }
    else if (S.salaryReview.managerStatus[meId()] && S.salaryReview.managerStatus[meId()] !== 'Inskickad' && S.salaryReview.managerStatus[meId()] !== 'Godkänd') todo.push(['Löneöversyn 2027 – lämna förslag för ditt team', S.salaryReview.managerStatus[meId()], '#/lon/oversyn', '']);
    const sc = new Set(emps.map((e) => e.id));
    const onb = S.onboarding.filter((o) => (isHr || (o.employeeId && sc.has(o.employeeId))) && o.tasks.some((t) => !t.done)); if (onb.length) todo.push(['Pågående on-/offboardingar', onb.length, '#/onboarding', '']);
    const fixed = emps.filter((e) => e.endDate && e.employmentType === 'Visstid' && days(TODAY, e.endDate) < 120); if (fixed.length) todo.push(['Visstidsanställningar som löper ut inom 4 mån', fixed.length, '#/personal', '']);
    const prob = emps.filter((e) => e.employmentType === 'Provanställning'); if (prob.length) todo.push(['Provanställningar att följa upp', prob.length, '#/personal', '']);

    // händelser
    const ev = [];
    for (const e of emps) {
      for (let k = 0; k <= 60; k++) {
        const d = addDays(TODAY, k), md = d.slice(5);
        if (e.birthDate.slice(5) === md) { const a = Number(d.slice(0, 4)) - Number(e.birthDate.slice(0, 4)); if (a % 10 === 0) ev.push([d, e, `Fyller ${a} år`, '🎂']); }
        if (e.startDate.slice(5) === md && d > e.startDate) { const y = Number(d.slice(0, 4)) - Number(e.startDate.slice(0, 4)); if (y % 5 === 0 && y > 0) ev.push([d, e, `${y} år på Nordic Builder`, '🎉']); }
      }
      if (e.endDate && e.endDate >= TODAY && days(TODAY, e.endDate) <= 60) ev.push([e.endDate, e, e.status === 'Uppsägningstid' ? 'Sista arbetsdag' : 'Visstid upphör', '👋']);
    }
    if (isHr) S.onboarding.filter((o) => !o.employeeId && o.date >= TODAY).forEach((o) => ev.push([o.date, null, `${o.name} börjar som ${o.title}`, '✨']));
    ev.sort((a, b) => a[0].localeCompare(b[0]));

    // diagram
    let chart1, chart1Title;
    if (isHr) { chart1Title = 'Medarbetare per avdelning'; chart1 = hbars(S.depts.map((d) => ({ label: d.name, value: emps.filter((e) => e.dept === d.id).length })).sort((a, b) => b.value - a.value)); }
    else { chart1Title = 'Teamet per befattning'; const t = {}; emps.forEach((e) => { t[e.title] = (t[e.title] || 0) + 1; }); chart1 = hbars(Object.entries(t).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)); }
    const months = []; for (let i = 11; i >= 0; i--) { const d = new Date(TODAY + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() - i); months.push(iso(d).slice(0, 7)); }
    const mLab = (m) => new Date(m + '-15').toLocaleDateString('sv-SE', { month: 'short' });
    const flow = columnChart({ labels: months.map(mLab), series: [
      { name: 'Nyanställda', color: 'var(--s1)', values: months.map((m) => S.employees.filter((e) => e.startDate.slice(0, 7) === m).length) },
      { name: 'Avgångar', color: 'var(--s2)', values: months.map((m) => S.leavers.filter((l) => l.endDate.slice(0, 7) === m).length) }] });
    const cyc = currentCycle(); const rs = S.reviews.filter((r) => r.cycle === cyc.id && sc.has(r.employeeId));
    const comp = S.objectives.filter((o) => o.level === 'Bolag');

    return `<div class="page">${pageHead(isHr ? 'God morgon, ' + esc(me().firstName) : 'Hej ' + esc(me().firstName) + ' – ditt team', isHr ? `Nordic Builder AB · läget ${fmtD(TODAY)}` : `${esc(me().title)} · ${emps.length} medarbetare i din organisation`, isHr ? `<button class="btn primary" data-act="new-emp">+ Ny medarbetare</button>` : `<a class="btn" href="#/prestation/samtal">Mina samtal</a>`)}
      <div class="grid g6" style="margin-bottom:14px">
        ${kpi('Medarbetare', n, `${fte.toLocaleString('sv-SE', { maximumFractionDigits: 1 })} årsarbetare`)}
        ${kpi('Nyanställda 12 mån', hires, `${pct((hires / n) * 100, 0)} av styrkan`)}
        ${isHr ? kpi('Personalomsättning', pct(attr), `${leavers} avgångar senaste 12 mån`, attr > 10 ? 'down' : 'up') : kpi('Snittålder', Math.round(avg(emps.map(age))) + ' år', `Snitt anställningstid ${avg(emps.map((e) => years(e.startDate))).toFixed(1).replace('.', ',')} år`)}
        ${kpi('Sjukfrånvaro', pct(sick), 'Rullande 12 månader', sick > 4 ? 'down' : 'up')}
        ${kpi('Lönekostnad / mån', mkr(monthlyCost(emps)), `inkl. arbetsgivaravgift ${pct(S.company.employerFee, 2)}`)}
        ${kpi('Andel kvinnor', pct((women / n) * 100, 0), `${women} kvinnor · ${n - women} män`)}
      </div>
      <div class="grid g3">
        <div class="card"><div class="card-head"><h2>Att hantera</h2></div>
          ${todo.length ? `<div class="list">${todo.map(([t, c, href, cls]) => `<a class="row" href="${href}" style="color:inherit;text-decoration:none"><span>${t}</span><span class="end"><span class="tag ${cls}">${c}</span> ›</span></a>`).join('')}</div>` : '<div class="empty">Inget som väntar – snyggt! ✅</div>'}
        </div>
        <div class="card"><div class="card-head"><h2>${chart1Title}</h2></div>${chart1}</div>
        <div class="card"><div class="card-head"><h2>Kommande 60 dagar</h2></div>
          ${ev.length ? `<div class="list">${ev.slice(0, 8).map(([d, e, t, ic]) => `<div class="row"><span style="width:22px">${ic}</span>${e ? `<span class="person">${avatar(e, 'xs')}<span class="meta"><b><a href="#/person/${e.id}">${esc(fullName(e))}</a></b><span>${t}</span></span></span>` : `<span>${esc(t)}</span>`}<span class="end small muted">${fmtDs(d)}</span></div>`).join('')}</div>` : '<div class="empty">Inga händelser</div>'}
        </div>
        ${isHr ? `<div class="card span2"><div class="card-head"><h2>Nyanställda och avgångar per månad</h2><span class="muted small">senaste 12 mån</span></div>${flow}</div>` : ''}
        <div class="card ${isHr ? '' : 'span2'}"><div class="card-head"><h2>${esc(cyc.name)}</h2><a class="actions small" href="#/prestation">Öppna ›</a></div>
          <div class="small muted" style="margin-bottom:6px">Självskattning</div>${stackbar([{ label: 'Klar', value: rs.filter((r) => r.selfStatus === 'Klar').length, color: 'var(--good)' }, { label: 'Pågår', value: rs.filter((r) => r.selfStatus === 'Pågår').length, color: '#d99a12' }, { label: 'Ej påbörjad', value: rs.filter((r) => r.selfStatus === 'Ej påbörjad').length, color: '#cfcac0' }])}
          <div class="small muted" style="margin:12px 0 6px">Chefens bedömning</div>${stackbar([{ label: 'Klar', value: rs.filter((r) => r.mgrStatus === 'Klar').length, color: 'var(--good)' }, { label: 'Pågår', value: rs.filter((r) => r.mgrStatus === 'Pågår').length, color: '#d99a12' }, { label: 'Ej påbörjad', value: rs.filter((r) => r.mgrStatus === 'Ej påbörjad').length, color: '#cfcac0' }])}
          <div class="small muted" style="margin-top:10px">Chefsbedömning senast ${fmtD(cyc.mgrDue)} · kalibrering ${fmtD(cyc.calibration)}</div>
        </div>
        ${!isHr ? '' : ''}
        <div class="card ${isHr ? 'g-full' : ''}" style="${isHr ? 'grid-column:1/-1' : ''}"><div class="card-head"><h2>Bolagsmål Q4 2026</h2><a class="actions small" href="#/okr">Alla mål ›</a></div>
          <div class="grid ${isHr ? 'g4' : ''}">${comp.map((o) => { const p = objProgress(o); return `<div><div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px"><b>${esc(o.title)}</b><span class="num muted">${Math.round(p * 100)} %</span></div>${progBar(p)}</div>`; }).join('')}</div>
        </div>
      </div></div>`;
  };

  function myPage() {
    const e = me(); const cyc = currentCycle(); const r = reviewFor(e.id, cyc.id);
    const myLeave = S.leave.filter((l) => l.employeeId === e.id && l.to >= TODAY).sort((a, b) => a.from.localeCompare(b.from));
    const myObj = S.objectives.filter((o) => o.owner === e.id || o.krs.some((k) => k.owner === e.id));
    const mgr = E(e.managerId); const left = vacationLeft(e);
    return `<div class="page">${pageHead('Hej ' + esc(e.firstName) + '! 👋', `${esc(e.title)} · ${esc(deptName(e.dept))} · ${esc(e.location)}`, `<button class="btn primary" data-act="new-leave">Ansök om ledighet</button>`)}
      <div class="grid g4" style="margin-bottom:14px">
        ${kpi('Semesterdagar kvar', left, `${e.vacationDays} per år · ${e.vacationSaved} sparade · ${e.vacationUsed} uttagna`)}
        ${kpi('Medarbetarsamtal', r ? (r.selfStatus === 'Klar' ? 'Självskattning klar' : 'Att göra') : '–', r ? `Senast ${fmtD(cyc.selfDue)}` : '', r && r.selfStatus !== 'Klar' ? 'down' : 'up')}
        ${kpi('Mina mål', myObj.length, 'OKR Q4 2026')}
        ${kpi('Anställd sedan', fmtD(e.startDate), tenureTxt(e))}
      </div>
      <div class="grid g3">
        <div class="card"><div class="card-head"><h2>Att göra</h2></div><div class="list">
          ${r && r.selfStatus !== 'Klar' ? `<div class="row"><span>Fyll i din självskattning inför samtalet</span><span class="end"><button class="btn sm primary" data-act="review" data-id="${e.id}" data-cycle="${cyc.id}">Öppna</button></span></div>` : ''}
          ${myObj.length ? `<div class="row"><span>Gör en check-in på dina mål</span><span class="end"><a class="btn sm" href="#/okr">Mål</a></span></div>` : ''}
          <div class="row"><span>Kontrollera dina kontaktuppgifter och närmast anhörig</span><span class="end"><button class="btn sm" data-act="edit-self">Uppdatera</button></span></div>
          <div class="row"><span>Lönespecifikation november 2026</span><span class="end"><a class="btn sm" href="#/person/${e.id}/lon">Visa</a></span></div>
        </div></div>
        <div class="card"><div class="card-head"><h2>Min ledighet</h2></div>${myLeave.length ? `<div class="list">${myLeave.map((l) => `<div class="row"><span><b>${l.type}</b><br><span class="small muted">${fmtDs(l.from)} – ${fmtD(l.to)} · ${workdays(l.from, l.to)} dagar</span></span><span class="end">${leaveTag(l.status)}</span></div>`).join('')}</div>` : '<div class="empty">Ingen planerad ledighet</div>'}</div>
        <div class="card"><div class="card-head"><h2>Min chef</h2></div>${mgr ? personChip(mgr) + `<div class="small muted" style="margin-top:10px">${esc(mgr.email)}<br>${esc(mgr.phone)}</div>` : ''}
          <div class="card-head" style="margin-top:18px"><h2>Mitt team</h2></div><div style="display:flex;flex-wrap:wrap;gap:6px">${reports(e.managerId).filter((x) => x.id !== e.id).map((x) => `<a href="#/person/${x.id}" data-tip="${esc(fullName(x) + ' – ' + x.title)}">${avatar(x)}</a>`).join('')}</div></div>
        <div class="card" style="grid-column:1/-1"><div class="card-head"><h2>Mina mål</h2><a class="actions small" href="#/okr">Alla mål ›</a></div>${myObj.map((o) => objectiveCard(o, false)).join('') || '<div class="empty">Inga mål ännu</div>'}</div>
      </div></div>`;
  }

  // ---------- Personalregister ----------
  VIEWS.personal = function () {
    const p = ui.personal;
    const locs = [...new Set(S.employees.map((e) => e.location))].sort();
    afterRender.push(() => { const i = $('#pq'); if (i && p.q) { i.focus(); i.setSelectionRange(p.q.length, p.q.length); } });
    return `<div class="page">${pageHead('Personalregister', `${S.employees.length} medarbetare · alla ser grunduppgifter, lön och personuppgifter styrs av behörighet`, `<button class="btn" data-act="export-people">Exportera CSV</button>${role === 'hr' ? `<button class="btn primary" data-act="new-emp">+ Ny medarbetare</button>` : ''}`)}
      <div class="filters">
        <input id="pq" data-filter="q" placeholder="Sök namn, titel, kompetens…" value="${esc(p.q)}">
        <select data-filter="dept"><option value="">Alla avdelningar</option>${S.depts.map((d) => opt(d.id, d.name, p.dept)).join('')}</select>
        <select data-filter="loc"><option value="">Alla orter</option>${locs.map((l) => opt(l, l, p.loc)).join('')}</select>
        <select data-filter="status"><option value="">Alla statusar</option>${['Aktiv', 'Föräldraledig', 'Tjänstledig', 'Uppsägningstid'].map((s) => opt(s, s, p.status)).join('')}</select>
        <select data-filter="type"><option value="">Alla anställningsformer</option>${['Tillsvidare', 'Provanställning', 'Visstid'].map((s) => opt(s, s, p.type)).join('')}</select>
        ${role !== 'employee' ? `<label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-filter="mine" ${p.mine ? 'checked' : ''}> Endast min organisation</label>` : ''}
      </div>
      <div class="card flush"><div class="table-wrap" id="ptable">${peopleTable()}</div></div></div>`;
  };
  function filteredPeople() {
    const p = ui.personal; const q = p.q.toLowerCase().trim();
    let list = S.employees.filter((e) => (!p.dept || e.dept === p.dept) && (!p.loc || e.location === p.loc) && (!p.status || e.status === p.status) && (!p.type || e.employmentType === p.type));
    if (p.mine && role !== 'employee') { const s = new Set(scope().map((e) => e.id)); list = list.filter((e) => s.has(e.id)); }
    if (q) list = list.filter((e) => `${fullName(e)} ${e.title} ${deptName(e.dept)} ${e.location} ${e.skills.join(' ')} ${e.id}`.toLowerCase().includes(q));
    const key = { name: (e) => e.lastName + e.firstName, title: (e) => e.title, dept: (e) => deptName(e.dept), loc: (e) => e.location, start: (e) => e.startDate, salary: (e) => (canSeePay(e) ? e.salary : -1), mgr: (e) => fullName(E(e.managerId)) }[p.sort];
    return list.sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * p.dir; });
  }
  function peopleTable() {
    const list = filteredPeople(); const p = ui.personal; const showPay = role !== 'employee';
    const th = (k, l, cls = '') => `<th class="sortable ${cls}" data-act="sort" data-k="${k}">${l}${p.sort === k ? (p.dir > 0 ? ' ↑' : ' ↓') : ''}</th>`;
    return `<table><thead><tr>${th('name', 'Namn')}${th('dept', 'Avdelning')}${th('loc', 'Ort')}${th('mgr', 'Chef')}${th('start', 'Anställd')}<th>Form</th><th>Status</th>${showPay ? th('salary', 'Månadslön', 'num') : ''}</tr></thead><tbody>
      ${list.map((e) => `<tr class="click" data-act="goto" data-href="#/person/${e.id}"><td>${personChip(e)}</td><td>${esc(deptName(e.dept))}</td><td>${esc(e.location)}</td><td>${e.managerId ? esc(fullName(E(e.managerId))) : '–'}</td><td class="num" style="text-align:left">${fmtD(e.startDate)}</td><td>${esc(e.employmentType)}${e.workPct < 100 && e.workPct > 0 ? ` <span class="muted small">${e.workPct}%</span>` : ''}</td><td>${statusTag(e.status)}</td>${showPay ? `<td class="num">${canSeePay(e) ? kr(e.salary) : '<span class="muted" data-tip="Du saknar behörighet">🔒</span>'}</td>` : ''}</tr>`).join('')}
      ${list.length ? '' : `<tr><td colspan="8" class="empty">Inga träffar</td></tr>`}</tbody></table><div class="small muted" style="padding:10px 14px">${list.length} av ${S.employees.length} visas</div>`;
  }

  // ---------- Profil ----------
  VIEWS.person = function (id, tab = 'oversikt') {
    if (id === '__me') id = meId();
    const e = E(id); if (!e) return `<div class="page"><div class="card empty">Hittade ingen medarbetare.</div></div>`;
    const mgr = E(e.managerId); const self = e.id === meId(); const pay = canSeePay(e); const man = canManage(e);
    const T = [['oversikt', 'Översikt'], ['anstallning', 'Anställning'], ...(pay ? [['lon', 'Lön']] : []), ['prestation', 'Prestation'], ['mal', 'Mål'], ...(self || man ? [['franvaro', 'Frånvaro'], ['dokument', 'Dokument']] : [])];
    if (!T.some((t) => t[0] === tab)) tab = 'oversikt';
    const actions = [
      self ? `<button class="btn" data-act="edit-self">Uppdatera mina uppgifter</button>` : '',
      role === 'hr' ? `<button class="btn" data-act="edit-emp" data-id="${e.id}">Redigera</button>` : '',
      role === 'hr' ? `<button class="btn" data-act="salary-change" data-id="${e.id}">Lönejustering</button>` : '',
      role === 'hr' && e.status !== 'Uppsägningstid' && e.level < 7 ? `<button class="btn danger" data-act="offboard" data-id="${e.id}">Avsluta anställning</button>` : '',
    ].join('');
    let body = '';
    if (tab === 'oversikt') {
      const r = latestRated(e.id); const team = reports(e.id);
      body = `<div class="grid g3"><div class="card span2"><div class="card-head"><h2>Om ${esc(e.firstName)}</h2></div><dl class="dl">
          <dt>Befattning</dt><dd>${esc(e.title)} <span class="muted">· ${esc(levelName(e.level))}</span></dd>
          <dt>Avdelning</dt><dd>${esc(deptName(e.dept))}${e.team ? ` · Team ${esc(e.team)}` : ''}</dd>
          <dt>Chef</dt><dd>${mgr ? `<a href="#/person/${mgr.id}">${esc(fullName(mgr))}</a>` : 'Styrelsen'}</dd>
          <dt>Kontor</dt><dd>${esc(e.location)}</dd><dt>E-post</dt><dd>${esc(e.email)}</dd><dt>Mobil</dt><dd>${esc(e.phone)}</dd>
          <dt>Kompetenser</dt><dd>${e.skills.map((s) => `<span class="tag" style="margin:0 4px 4px 0">${esc(s)}</span>`).join('')}</dd>
          ${self || man ? `<dt>Närmast anhörig</dt><dd>${esc(e.emergency.name)} (${esc(e.emergency.relation)}) · ${esc(e.emergency.phone)}</dd>` : ''}
        </dl></div>
        <div class="card"><div class="card-head"><h2>Snabbfakta</h2></div><div class="list">
          <div class="row"><span class="muted">Anställningstid</span><span class="end">${tenureTxt(e)}</span></div>
          <div class="row"><span class="muted">Anställningsform</span><span class="end">${esc(e.employmentType)}</span></div>
          <div class="row"><span class="muted">Omfattning</span><span class="end">${e.workPct} %</span></div>
          ${self || man ? `<div class="row"><span class="muted">Semester kvar</span><span class="end">${vacationLeft(e)} dagar</span></div>` : ''}
          ${man && r ? `<div class="row"><span class="muted">Senaste bedömning</span><span class="end"><span class="tag brand">${r.rating} · ${RATING[r.rating]}</span></span></div>` : ''}
          ${role === 'hr' ? `<div class="row"><span class="muted">Avgångsrisk</span><span class="end"><span class="tag ${{ Hög: 'bad', Medel: 'warn', Låg: 'good' }[e.flightRisk]}">${e.flightRisk}</span></span></div>` : ''}
        </div></div>
        ${team.length ? `<div class="card" style="grid-column:1/-1"><div class="card-head"><h2>Direktrapporter (${team.length})</h2><a class="actions small" href="#/org/${e.id}">Visa i org-schema ›</a></div><div class="grid g4">${team.map((t) => personChip(t)).join('')}</div></div>` : ''}</div>`;
    } else if (tab === 'anstallning') {
      body = `<div class="grid g2"><div class="card"><div class="card-head"><h2>Anställning</h2></div><dl class="dl">
        <dt>Anställningsnummer</dt><dd>${e.id}</dd><dt>Anställd från</dt><dd>${fmtD(e.startDate)}</dd><dt>Anställningsform</dt><dd>${esc(e.employmentType)}</dd>
        ${e.endDate ? `<dt>Slutdatum</dt><dd>${fmtD(e.endDate)}</dd>` : ''}<dt>Sysselsättningsgrad</dt><dd>${e.workPct} %</dd><dt>Status</dt><dd>${statusTag(e.status)}</dd>
        <dt>Kollektivavtal</dt><dd>${esc(e.agreement)}</dd><dt>Befattningsnivå</dt><dd>${esc(levelName(e.level))}</dd><dt>Kostnadsställe</dt><dd>${S.depts.find((d) => d.id === e.dept).cc} ${esc(deptName(e.dept))}</dd>
      </dl></div><div class="card"><div class="card-head"><h2>Personuppgifter</h2><span class="tag">Känsliga – loggas</span></div><dl class="dl">
        ${self || role === 'hr' ? `<dt>Personnummer</dt><dd>${e.birthDate.replace(/-/g, '').slice(2)}-XXXX</dd><dt>Ålder</dt><dd>${age(e)} år</dd>` : `<dt>Personnummer</dt><dd class="muted">🔒 Dold</dd>`}
        <dt>Kön (för lönekartläggning)</dt><dd>${role === 'hr' || self ? (e.gender === 'K' ? 'Kvinna' : 'Man') : '<span class="muted">🔒 Dold</span>'}</dd>
        <dt>Bankkonto</dt><dd class="muted">Hanteras i lönesystemet</dd>
      </dl><div class="callout" style="margin-top:12px">Behörighetsstyrning: chefer ser inte personnummer, och medarbetare ser bara sina egna uppgifter. Varje visning av känsliga fält loggas.</div></div></div>`;
      if (role === 'hr' || self) log('Visade personuppgifter', fullName(e));
    } else if (tab === 'lon') {
      const lv = S.levels[e.level]; const pos = (e.salary - lv.min) / (lv.max - lv.min);
      const pts = e.salaryHistory.map((h) => ({ x: h.date, y: h.salary, label: h.reason + (h.change ? ` (+${h.change.toFixed(1).replace('.', ',')} %)` : '') }));
      const prop = S.salaryReview.proposals[e.id];
      body = `<div class="grid g4" style="margin-bottom:14px">${kpi('Månadslön', kr(e.salary), e.workPct < 100 ? `Faktisk vid ${e.workPct} %: ${kr((e.salary * e.workPct) / 100)}` : 'Heltid')}${kpi('Årslön', kr(e.salary * 12))}${kpi('Lönespann ' + lv.name.split(' ')[0], `${Math.round(lv.min / 1000)}–${Math.round(lv.max / 1000)} tkr`, `Position i spannet: ${Math.round(pos * 100)} %`)}${kpi('Jämförelsetal (compa-ratio)', compa(e).toFixed(2).replace('.', ','), 'Lön / mittpunkt i spann')}</div>
        <div class="grid g3"><div class="card span2"><div class="card-head"><h2>Löneutveckling</h2></div>${stepLine(pts, { fmt: (v) => nf.format(Math.round(v / 1000)) + ' tkr' })}</div>
        <div class="card"><div class="card-head"><h2>Löneöversyn 2027</h2></div>${prop && (role !== 'employee') ? `<div class="kpi"><div class="label">Förslag från chef</div><div class="value">+${pct(prop.pct)}</div><div class="delta">Ny lön ${kr(e.salary * (1 + prop.pct / 100))} från ${fmtD(S.salaryReview.effective)}</div></div>` : `<div class="muted">${role === 'employee' ? 'Din chef lämnar förslag i februari. Du får besked efter lönesamtalet.' : 'Inget förslag lagt ännu.'}</div>`}
          <div class="card-head" style="margin-top:16px"><h2>Lönespecifikationer</h2></div><div class="list">${['2026-11', '2026-10', '2026-09'].map((m) => `<div class="row"><span>${new Date(m + '-25').toLocaleDateString('sv-SE', { month: 'long', year: 'numeric' })}</span><span class="end"><button class="btn sm" data-act="payslip" data-id="${e.id}" data-m="${m}">Visa</button></span></div>`).join('')}</div></div>
        <div class="card flush" style="grid-column:1/-1"><table><thead><tr><th>Datum</th><th>Händelse</th><th class="num">Lön</th><th class="num">Förändring</th></tr></thead><tbody>${e.salaryHistory.slice().reverse().map((h) => `<tr><td>${fmtD(h.date)}</td><td>${esc(h.reason)}</td><td class="num">${kr(h.salary)}</td><td class="num">${h.change != null ? '+' + pct(h.change) : '–'}</td></tr>`).join('')}</tbody></table></div></div>`;
      if (!self) log('Visade löneuppgifter', fullName(e));
    } else if (tab === 'prestation') {
      const rs = S.reviews.filter((r) => r.employeeId === e.id);
      const visible = self || man;
      body = visible ? `<div class="grid g2">${rs.map((r) => { const c = S.cycles.find((x) => x.id === r.cycle); return `<div class="card"><div class="card-head"><h2>${esc(c.name)}</h2><span class="actions"><button class="btn sm" data-act="review" data-id="${e.id}" data-cycle="${r.cycle}">Öppna</button></span></div>
        <div class="list"><div class="row"><span class="muted">Självskattning</span><span class="end">${reviewTag(r.selfStatus)}</span></div><div class="row"><span class="muted">Chefens bedömning</span><span class="end">${reviewTag(r.mgrStatus)}</span></div>
        ${r.rating && (r.mgrStatus === 'Klar' || man) ? `<div class="row"><span class="muted">Helhetsbedömning</span><span class="end"><span class="tag brand">${r.rating} – ${RATING[r.rating]}</span></span></div>` : ''}
        ${r.potential && man ? `<div class="row"><span class="muted">Potential</span><span class="end">${POT[r.potential]}</span></div>` : ''}
        ${r.strengths && (r.mgrStatus === 'Klar' || man) ? `<div class="row" style="display:block"><div class="small muted">Styrkor</div>${esc(r.strengths)}</div><div class="row" style="display:block"><div class="small muted">Utvecklingsområde</div>${esc(r.development)}</div>` : ''}
        </div></div>`; }).join('') || '<div class="card empty">Inga samtal ännu – nyanställd.</div>'}</div>` : `<div class="card empty">🔒 Prestationsdata visas bara för medarbetaren, chefer i linjen och HR.</div>`;
    } else if (tab === 'mal') {
      const objs = S.objectives.filter((o) => o.owner === e.id || o.krs.some((k) => k.owner === e.id));
      body = objs.map((o) => objectiveCard(o, false)).join('') || '<div class="card empty">Inga egna mål registrerade. Mål ägs ofta på team- eller avdelningsnivå.</div>';
    } else if (tab === 'franvaro') {
      const ls = S.leave.filter((l) => l.employeeId === e.id).sort((a, b) => b.from.localeCompare(a.from));
      body = `<div class="grid g4" style="margin-bottom:14px">${kpi('Semester kvar', vacationLeft(e) + ' dagar', `${e.vacationDays} intjänade + ${e.vacationSaved} sparade`)}${kpi('Uttagen semester 2026', e.vacationUsed + ' dagar')}${kpi('Sjukdagar 12 mån', e.sickDays12m, e.sickDays12m >= 6 ? '⚠ Överväg rehabsamtal (6+ tillfällen)' : '', e.sickDays12m >= 6 ? 'down' : '')}${kpi('Planerad ledighet', ls.filter((l) => l.from > TODAY).length + ' perioder')}</div>
        <div class="card flush"><div class="card-head"><h2>Frånvaro</h2><span class="actions"><button class="btn sm primary" data-act="new-leave" data-id="${e.id}">+ Registrera</button></span></div><div class="table-wrap">${leaveTable(ls, false)}</div></div>`;
    } else if (tab === 'dokument') {
      e.docs = e.docs || [
        { name: 'Anställningsavtal.pdf', date: e.startDate, cat: 'Avtal', size: '182 kB' },
        { name: 'Arbetsmiljöpolicy – kvittens.pdf', date: addDays(e.startDate, 3), cat: 'Policy', size: '64 kB' },
        { name: 'ID06-kort – registrering.pdf', date: addDays(e.startDate, 1), cat: 'Behörighet', size: '41 kB' },
        ...(reviewFor(e.id, 'V26') ? [{ name: 'Medarbetarsamtal vår 2026.pdf', date: '2026-05-20', cat: 'Prestation', size: '96 kB' }] : []),
        { name: 'Lönebesked november 2026.pdf', date: '2026-11-25', cat: 'Lön', size: '38 kB' },
      ];
      body = `<div class="card flush"><div class="card-head"><h2>Dokument</h2><span class="actions"><label class="btn sm primary">Ladda upp<input type="file" hidden data-change="upload" data-id="${e.id}"></label></span></div><table><thead><tr><th>Namn</th><th>Kategori</th><th>Datum</th><th>Storlek</th></tr></thead><tbody>${e.docs.map((d) => `<tr><td>📄 ${esc(d.name)}</td><td><span class="tag">${esc(d.cat)}</span></td><td>${fmtD(d.date)}</td><td>${esc(d.size)}</td></tr>`).join('')}</tbody></table><div class="small muted" style="padding:10px 14px">Demo: endast filens namn sparas, inget innehåll laddas upp. Gallringsregler: anställningsavtal sparas 2 år efter avslut, lönebesked 7 år (bokföringslagen).</div></div>`;
    }
    return `<div class="page"><div class="card" style="margin-bottom:14px"><div class="profile-head">${avatar(e, 'lg')}<div><h1>${esc(fullName(e))} ${self ? '<span class="tag brand">Du</span>' : ''}</h1><div class="muted">${esc(e.title)} · ${esc(deptName(e.dept))}</div>
        <div class="facts"><span>📍 ${esc(e.location)}</span><span>✉️ ${esc(e.email)}</span><span>📅 Sedan ${fmtD(e.startDate)}</span>${statusTag(e.status)}</div></div><div class="actions" style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap">${actions}</div></div></div>
      ${tabs('person/' + e.id, T, tab)}${body}</div>`;
  };

  // ---------- Organisation ----------
  VIEWS.org = function (rootId) {
    const ceo = S.employees.find((e) => !e.managerId);
    const root = (rootId && E(rootId)) || ceo;
    if (!ui.orgOpen.size) { ui.orgOpen.add(ceo.id); }
    const node = (e, depth) => {
      const kids = reports(e.id); const open = ui.orgOpen.has(e.id) || depth === 0;
      return `<li><div class="org-node ${e.id === meId() ? 'me' : ''}" data-act="goto" data-href="#/person/${e.id}">${avatar(e)}<b>${esc(fullName(e))}</b><span>${esc(e.title)}</span>${kids.length ? `<span class="cnt" data-act="org-toggle" data-id="${e.id}">${open ? '▾' : '▸'} ${kids.length} direkt · ${subtree(e.id).length} totalt</span>` : ''}</div>
        ${kids.length && open ? `<ul>${kids.sort((a, b) => b.level - a.level || a.title.localeCompare(b.title)).map((k) => node(k, depth + 1)).join('')}</ul>` : ''}</li>`;
    };
    return `<div class="page">${pageHead('Organisation', `Klicka på antalet under en person för att fälla ut. Klicka på kortet för att öppna profilen.`, `${root.id !== ceo.id ? `<a class="btn" href="#/org">Visa hela bolaget</a>` : ''}<button class="btn" data-act="org-all">Fäll ut alla chefer</button><button class="btn" data-act="org-none">Fäll ihop</button>`)}
      <div class="grid g4" style="margin-bottom:14px">${S.depts.filter((d) => d.id !== 'LED').slice(0, 10).map((d) => { const h = S.employees.find((e) => e.dept === d.id && e.managerId === ceo.id); return `<a class="card" href="#/org/${h.id}" style="color:inherit;text-decoration:none;padding:12px"><b>${esc(d.name)}</b><div class="small muted">${S.employees.filter((e) => e.dept === d.id).length} medarbetare · ${esc(fullName(h))}</div></a>`; }).join('')}</div>
      <div class="card org"><ul>${node(root, 0)}</ul></div></div>`;
  };

  // ---------- Medarbetarsamtal ----------
  VIEWS.prestation = function (tab = 'oversikt') {
    const T = [['oversikt', 'Översikt'], ['samtal', role === 'employee' ? 'Mina samtal' : 'Samtal'], ...(role !== 'employee' ? [['kalibrering', 'Kalibrering & 9-box']] : []), ['cykler', 'Cykler & mallar']];
    const cyc = currentCycle();
    let body = '';
    if (tab === 'oversikt') {
      if (role === 'employee') {
        const r = reviewFor(meId(), cyc.id);
        body = `<div class="grid g2"><div class="card"><div class="card-head"><h2>${esc(cyc.name)}</h2></div>${r ? `<div class="list"><div class="row"><span>1. Självskattning</span><span class="end">${reviewTag(r.selfStatus)}</span></div><div class="row"><span>2. Chefens förberedelse</span><span class="end">${reviewTag(r.mgrStatus === 'Klar' ? 'Klar' : r.mgrStatus)}</span></div><div class="row"><span>3. Samtal</span><span class="end">${r.meetingDate ? fmtD(r.meetingDate) : '<span class="muted">Bokas av chef</span>'}</span></div></div><button class="btn primary" style="margin-top:12px" data-act="review" data-id="${meId()}" data-cycle="${cyc.id}">${r.selfStatus === 'Klar' ? 'Visa mitt samtal' : 'Fyll i självskattning'}</button>` : '<div class="muted">Du ingår inte i den här cykeln.</div>'}</div>
          <div class="card"><div class="card-head"><h2>Så går samtalet till</h2></div><div class="prose small"><p>Samtalet är en dialog om <b>prestation, välmående och utveckling</b>. Du skattar dig själv på fem kompetenser innan samtalet. Din chef gör sin bedömning, och ni möts för att jämföra och sätta mål.</p><p>Bedömningen kalibreras därefter i ledningsgruppen, så att samma prestation bedöms lika över hela bolaget. Den är ett av underlagen inför löneöversynen.</p></div></div></div>`;
      } else {
        const sc = new Set(scope().map((e) => e.id)); const rs = S.reviews.filter((r) => r.cycle === cyc.id && sc.has(r.employeeId));
        const byDept = S.depts.map((d) => { const x = rs.filter((r) => E(r.employeeId).dept === d.id); return { d, n: x.length, self: x.filter((r) => r.selfStatus === 'Klar').length, mgr: x.filter((r) => r.mgrStatus === 'Klar').length, avg: avg(x.filter((r) => r.rating && r.mgrStatus === 'Klar').map((r) => r.rating)) }; }).filter((x) => x.n);
        const daysLeft = days(TODAY, cyc.mgrDue);
        body = `<div class="grid g4" style="margin-bottom:14px">${kpi('I cykeln', rs.length)}${kpi('Självskattning klar', pct((rs.filter((r) => r.selfStatus === 'Klar').length / (rs.length || 1)) * 100, 0))}${kpi('Chefsbedömning klar', pct((rs.filter((r) => r.mgrStatus === 'Klar').length / (rs.length || 1)) * 100, 0))}${kpi('Dagar till deadline', daysLeft, `Chefsbedömning senast ${fmtD(cyc.mgrDue)}`, daysLeft < 21 ? 'down' : '')}</div>
          <div class="card flush"><div class="card-head"><h2>Status per avdelning</h2>${role === 'hr' ? `<span class="actions"><button class="btn sm" data-act="remind">Skicka påminnelse till chefer</button></span>` : ''}</div><div class="table-wrap"><table><thead><tr><th>Avdelning</th><th class="num">Medarbetare</th><th style="width:22%">Självskattning</th><th style="width:22%">Chefsbedömning</th><th class="num">Snittbetyg</th></tr></thead><tbody>
          ${byDept.map((x) => `<tr><td>${esc(x.d.name)}</td><td class="num">${x.n}</td><td><div style="display:flex;gap:8px;align-items:center">${progBar(x.self / x.n)}<span class="num small">${x.self}/${x.n}</span></div></td><td><div style="display:flex;gap:8px;align-items:center">${progBar(x.mgr / x.n)}<span class="num small">${x.mgr}/${x.n}</span></div></td><td class="num">${x.avg ? x.avg.toFixed(1).replace('.', ',') : '–'}</td></tr>`).join('')}</tbody></table></div></div>`;
      }
    } else if (tab === 'samtal') {
      const f = ui.revFilter;
      let list = role === 'employee' ? S.reviews.filter((r) => r.employeeId === meId()) : S.reviews.filter((r) => r.cycle === cyc.id && new Set(scope().map((e) => e.id)).has(r.employeeId));
      if (f.q) list = list.filter((r) => fullName(E(r.employeeId)).toLowerCase().includes(f.q.toLowerCase()));
      if (f.dept) list = list.filter((r) => E(r.employeeId).dept === f.dept);
      if (f.status) list = list.filter((r) => r.mgrStatus === f.status);
      list = list.slice().sort((a, b) => (a.mgrStatus === 'Klar') - (b.mgrStatus === 'Klar') || fullName(E(a.employeeId)).localeCompare(fullName(E(b.employeeId))));
      body = `${role !== 'employee' ? `<div class="filters"><input data-rfilter="q" placeholder="Sök namn…" value="${esc(f.q)}"><select data-rfilter="dept"><option value="">Alla avdelningar</option>${S.depts.map((d) => opt(d.id, d.name, f.dept)).join('')}</select><select data-rfilter="status"><option value="">Alla statusar (chef)</option>${['Ej påbörjad', 'Pågår', 'Klar'].map((s) => opt(s, s, f.status)).join('')}</select></div>` : ''}
        <div class="card flush"><div class="table-wrap"><table><thead><tr><th>Medarbetare</th><th>Chef</th><th>Cykel</th><th>Självskattning</th><th>Chefsbedömning</th><th>Betyg</th><th>Samtal</th><th></th></tr></thead><tbody>
        ${list.map((r) => { const e = E(r.employeeId); return `<tr class="click" data-act="review" data-id="${e.id}" data-cycle="${r.cycle}"><td>${personChip(e)}</td><td>${esc(fullName(E(e.managerId)))}</td><td>${r.cycle === 'H26' ? 'Höst 26' : 'Vår 26'}</td><td>${reviewTag(r.selfStatus)}</td><td>${reviewTag(r.mgrStatus)}</td><td>${r.rating && (role !== 'employee' || r.mgrStatus === 'Klar') ? `<span class="tag brand">${r.rating}</span>` : '–'}</td><td>${r.meetingDate ? fmtD(r.meetingDate) : '–'}</td><td class="right">›</td></tr>`; }).join('') || `<tr><td colspan="8" class="empty">Inga samtal</td></tr>`}
        </tbody></table></div></div>`;
    } else if (tab === 'kalibrering') {
      const sc = new Set(scope().map((e) => e.id));
      const rs = S.reviews.filter((r) => r.cycle === ui.nbCycle && sc.has(r.employeeId) && r.rating && r.potential && (ui.nbCycle === 'V26' || r.mgrStatus === 'Klar'));
      const col = (r) => (r.rating <= 2 ? 0 : r.rating === 3 ? 1 : 2);
      const NAMES = { '3-0': 'Gåta', '3-1': 'Tillväxtpotential', '3-2': 'Framtida stjärna', '2-0': 'Ifrågasatt', '2-1': 'Stabil kärna', '2-2': 'Hög presterare', '1-0': 'Risk', '1-1': 'Effektiv', '1-2': 'Pålitlig expert' };
      const BG = { '3-2': '#dcefe5', '3-1': '#e8f2ec', '2-2': '#e8f2ec', '1-0': '#fbe9e8', '2-0': '#fbf1e2', '3-0': '#fbf1e2' };
      let cells = '';
      for (const pot of [3, 2, 1]) {
        cells += pot === 2 ? `<div class="nb-axis y" style="grid-row:1/4;grid-column:1">Potential →</div>` : '';
        for (const c of [0, 1, 2]) { const items = rs.filter((r) => r.potential === pot && col(r) === c); const k = `${pot}-${c}`; cells += `<div class="nb-cell" style="grid-row:${4 - pot};grid-column:${c + 2};background:${BG[k] || 'var(--surface-2)'}"><h4><span>${NAMES[k]}</span><span class="muted">${items.length}</span></h4><div class="chips">${items.map((r) => `<span class="nb-chip" data-act="review" data-id="${r.employeeId}" data-cycle="${r.cycle}" data-tip="${esc(`<b>${esc(fullName(E(r.employeeId)))}</b><br>${esc(E(r.employeeId).title)}<br>Betyg ${r.rating} · ${POT[r.potential]}`)}">${esc(E(r.employeeId).firstName + ' ' + E(r.employeeId).lastName[0])}.</span>`).join('')}</div></div>`; }
      }
      const dist = [1, 2, 3, 4, 5].map((v) => rs.filter((r) => r.rating === v).length);
      body = `<div class="filters"><div class="seg">${S.cycles.map((c) => `<button class="${ui.nbCycle === c.id ? 'on' : ''}" data-act="nb-cycle" data-id="${c.id}">${c.id === 'H26' ? 'Hösten 2026 (klara)' : 'Våren 2026'}</button>`).join('')}</div><span class="muted small">${rs.length} bedömda medarbetare</span></div>
        <div class="grid g3"><div class="card span2"><div class="card-head"><h2>9-box: prestation × potential</h2></div><div class="ninebox">${cells}<div></div><div class="nb-axis" style="grid-column:2/5">Prestation →</div></div></div>
        <div class="card"><div class="card-head"><h2>Betygsfördelning</h2></div>${columnChart({ labels: ['1', '2', '3', '4', '5'], series: [{ name: 'Antal', color: 'var(--s1)', values: dist }], height: 190 })}
          <div class="callout" style="margin-top:12px"><b>Kalibreringsstöd:</b> ${pct((dist[3] + dist[4]) / (rs.length || 1) * 100, 0)} har 4–5. Riktmärke är cirka 25–30 %. ${dist[3] + dist[4] > rs.length * 0.35 ? 'Fördelningen lutar uppåt, så diskutera betygsinflation på kalibreringsmötet.' : 'Fördelningen ser rimlig ut.'}</div>
          <div class="small muted" style="margin-top:10px">Kalibreringsmöte ${fmtD(currentCycle().calibration)}. Klicka på ett namn för att öppna och justera bedömningen.</div></div></div>`;
    } else if (tab === 'cykler') {
      body = `<div class="grid g2">${S.cycles.map((c) => `<div class="card"><div class="card-head"><h2>${esc(c.name)}</h2><span class="actions"><span class="tag ${c.status === 'Pågår' ? 'warn' : 'good'}">${c.status}</span></span></div><div class="list"><div class="row"><span class="muted">Start</span><span class="end">${fmtD(c.start)}</span></div><div class="row"><span class="muted">Självskattning senast</span><span class="end">${fmtD(c.selfDue)}</span></div><div class="row"><span class="muted">Chefsbedömning senast</span><span class="end">${fmtD(c.mgrDue)}</span></div><div class="row"><span class="muted">Kalibrering</span><span class="end">${fmtD(c.calibration)}</span></div></div></div>`).join('')}
        <div class="card" style="grid-column:1/-1"><div class="card-head"><h2>Mall: kompetenser och skala</h2></div><div class="grid g2"><div><h3 style="margin-bottom:8px">Kompetenser (Nordic Builder-modellen)</h3><div class="list">${S.competencies.map((c) => `<div class="row">${esc(c)}</div>`).join('')}</div></div><div><h3 style="margin-bottom:8px">Bedömningsskala</h3><div class="list">${Object.entries(RATING).map(([k, v]) => `<div class="row"><span class="tag brand">${k}</span>${v}</div>`).join('')}</div></div></div></div></div>`;
    }
    return `<div class="page">${pageHead('Medarbetarsamtal', `${esc(cyc.name)} · pågår till ${fmtD(cyc.mgrDue)}`)}${tabs('prestation', T, tab)}${body}</div>`;
  };

  let draft = null;
  function openReview(id, cycle) {
    const e = E(id); const r = reviewFor(id, cycle); if (!r) return toast('Inget samtal hittades');
    const self = id === meId(); const canMgr = canManage(e) && !self; const canSelf = self;
    if (!self && !canManage(e)) return toast('Du har inte behörighet att se samtalet');
    draft = JSON.parse(JSON.stringify(r));
    const locked = S.cycles.find((c) => c.id === cycle).status === 'Avslutad';
    const rateRow = (key, comp, val, editable) => `<div class="rating ${editable ? '' : 'ro'}">${[1, 2, 3, 4, 5].map((v) => `<button type="button" class="${val === v ? 'on' : ''}" ${editable ? `data-act="rate" data-key="${key}" data-comp="${esc(comp)}" data-v="${v}"` : 'disabled'} title="${RATING[v]}">${v}</button>`).join('')}</div>`;
    const showMgr = canMgr || r.mgrStatus === 'Klar';
    const body = `<div class="profile-head" style="margin-bottom:14px">${avatar(e)}<div><b>${esc(fullName(e))}</b><div class="small muted">${esc(e.title)} · chef ${esc(fullName(E(e.managerId)))}</div></div><div style="margin-left:auto;display:flex;gap:6px">${reviewTag(r.selfStatus)} ${reviewTag(r.mgrStatus)}</div></div>
      ${locked ? '<div class="callout warn" style="margin-bottom:12px">Cykeln är avslutad och samtalet är låst.</div>' : ''}
      <table><thead><tr><th>Kompetens</th><th>Självskattning</th>${showMgr ? '<th>Chefens bedömning</th>' : ''}</tr></thead><tbody>
      ${S.competencies.map((c) => `<tr><td>${esc(c)}</td><td>${rateRow('selfComps', c, r.selfComps[c], canSelf && !locked)}</td>${showMgr ? `<td>${rateRow('comps', c, r.comps[c], canMgr && !locked)}</td>` : ''}</tr>`).join('')}</tbody></table>
      <div class="form-grid" style="margin-top:14px">
        <div>${field('Medarbetarens reflektion', `<textarea name="selfComment" ${canSelf && !locked ? '' : 'readonly'}>${esc(r.selfComment)}</textarea>`)}</div>
        ${showMgr ? `<div>${field('Styrkor (chef)', `<textarea name="strengths" ${canMgr && !locked ? '' : 'readonly'}>${esc(r.strengths)}</textarea>`)}</div>` : '<div></div>'}
      </div>
      ${showMgr ? `<div class="form-grid">${field('Utvecklingsområde', `<textarea name="development" ${canMgr && !locked ? '' : 'readonly'}>${esc(r.development)}</textarea>`)}${field('Mål och nästa steg', `<textarea name="goals" ${canMgr && !locked ? '' : 'readonly'}>${esc(r.goals)}</textarea>`)}</div>
      <div class="form-grid">${field('Helhetsbedömning', `<div style="display:flex;gap:10px;align-items:center">${rateRow('rating', '', r.rating, canMgr && !locked)}<span class="small muted" id="rating-lbl">${r.rating ? RATING[r.rating] : ''}</span></div>`)}
        ${canMgr ? field('Potential (syns ej för medarbetaren)', `<select name="potential" ${locked ? 'disabled' : ''}><option value="">–</option>${[1, 2, 3].map((v) => opt(v, POT[v], r.potential)).join('')}</select>`) : '<div></div>'}</div>
      ${canMgr ? field('Samtalsdatum', `<input type="date" name="meetingDate" value="${r.meetingDate || ''}" ${locked ? 'disabled' : ''}>`) : ''}` : '<div class="callout">Chefens bedömning visas när den är klar.</div>'}`;
    const foot = locked ? `<button class="btn" data-act="close">Stäng</button>` : `<button class="btn" data-act="close">Avbryt</button>${canSelf ? `<button class="btn" data-act="save-review" data-mode="self-draft">Spara utkast</button><button class="btn primary" data-act="save-review" data-mode="self-done">Skicka självskattning</button>` : ''}${canMgr ? `<button class="btn" data-act="save-review" data-mode="mgr-draft">Spara utkast</button><button class="btn primary" data-act="save-review" data-mode="mgr-done">Markera bedömning klar</button>` : ''}`;
    modal(`${esc(S.cycles.find((c) => c.id === cycle).name)}`, body, foot, { wide: true, nofocus: true });
  }

  // ---------- OKR ----------
  function objectiveCard(o, withChildren = true, depth = 0) {
    const p = objProgress(o); const owner = E(o.owner);
    const kids = withChildren ? S.objectives.filter((x) => x.parent === o.id) : [];
    const canEdit = (k) => role === 'hr' || k.owner === meId() || o.owner === meId() || (role === 'manager' && (inMyTree(E(k.owner)) || inMyTree(E(o.owner))));
    return `<div class="okr-obj"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="tag ${{ Bolag: 'brand', Avdelning: 'blue', Team: '', Individ: '' }[o.level]}">${o.level}${o.dept ? ' · ' + esc(deptName(o.dept)) : ''}</span><h3 style="flex:1;min-width:200px">${esc(o.title)}</h3>
      <span class="person">${avatar(owner, 'xs')}<span class="small">${esc(fullName(owner))}</span></span><div style="width:120px">${progBar(p)}</div><b class="num" style="width:44px;text-align:right">${Math.round(p * 100)} %</b></div>
      ${o.krs.map((k) => { const kp = krProgress(k); const last = k.checkins[k.checkins.length - 1]; return `<div class="kr"><div><div>${esc(k.title)}</div><div class="small muted">${esc(fullName(E(k.owner)))} · start ${nf.format(k.start)} → mål ${nf.format(k.target)}${k.dir === 'down' ? ' (lägre är bättre)' : ''}</div></div><div>${progBar(kp)}</div><div class="num"><b>${nf.format(k.current)}</b> <span class="muted small">${esc(k.unit)}</span></div><div class="right">${last ? `<span class="tag ${{ Hög: 'good', Medel: 'warn', Låg: 'bad' }[last.confidence]}" data-tip="${esc(`Senaste check-in ${fmtD(last.date)}<br>${esc(last.comment)}`)}">${last.confidence}</span>` : ''} ${k.auto === 'reviews' || k.title.startsWith('Genomförda medarbetarsamtal') ? '<span class="tag" data-tip="Beräknas automatiskt från medarbetarsamtalen">Auto</span>' : canEdit(k) ? `<button class="btn sm" data-act="checkin" data-o="${o.id}" data-k="${k.id}">Check-in</button>` : ''}</div></div>`; }).join('')}
      ${kids.length ? `<div class="okr-children">${kids.map((c) => objectiveCard(c, true, depth + 1)).join('')}</div>` : ''}</div>`;
  }
  VIEWS.okr = function () {
    const comp = S.objectives.filter((o) => o.level === 'Bolag');
    const all = S.objectives; const allKr = all.flatMap((o) => o.krs);
    const onTrack = allKr.filter((k) => krProgress(k) >= 0.6).length;
    const mine = S.objectives.filter((o) => o.owner === meId() || o.krs.some((k) => k.owner === meId()) || (role === 'manager' && inMyTree(E(o.owner))));
    const qElapsed = days('2026-10-01', TODAY) / days('2026-10-01', '2026-12-31');
    return `<div class="page">${pageHead('Mål & OKR', `Q4 2026 · ${Math.round(qElapsed * 100)} % av kvartalet har gått · alla mål är synliga för alla (transparens)`, `<div class="seg"><button class="${ui.okrMode === 'tree' ? 'on' : ''}" data-act="okr-mode" data-id="tree">Hela trädet</button><button class="${ui.okrMode === 'mine' ? 'on' : ''}" data-act="okr-mode" data-id="mine">${role === 'manager' ? 'Mitt område' : 'Mina mål'}</button></div><button class="btn primary" data-act="new-obj">+ Nytt mål</button>`)}
      <div class="grid g4" style="margin-bottom:14px">${kpi('Mål', all.length, `${comp.length} bolagsmål`)}${kpi('Nyckelresultat', allKr.length)}${kpi('På rätt spår (≥ 60 %)', pct((onTrack / allKr.length) * 100, 0), `${onTrack} av ${allKr.length}`)}${kpi('Snittframsteg bolagsmål', pct(avg(comp.map(objProgress)) * 100, 0), `Förväntat vid denna tidpunkt ≈ ${Math.round(qElapsed * 100)} %`)}</div>
      ${ui.okrMode === 'tree' ? comp.map((o) => objectiveCard(o, true)).join('') : (mine.map((o) => objectiveCard(o, false)).join('') || '<div class="card empty">Du äger inga mål ännu. Skapa ett!</div>')}</div>`;
  };
  function openCheckin(oid, kid) {
    const o = S.objectives.find((x) => x.id === oid); const k = o.krs.find((x) => x.id === kid);
    modal('Check-in: ' + esc(k.title), `<div class="small muted" style="margin-bottom:12px">${esc(o.title)} · start ${nf.format(k.start)} → mål ${nf.format(k.target)} ${esc(k.unit)}</div>
      <div class="form-grid">${field('Nytt värde', `<input type="number" step="any" name="value" value="${k.current}">`)}${field('Hur säker är du på att nå målet?', `<select name="confidence">${['Hög', 'Medel', 'Låg'].map((c) => opt(c, c, 'Medel')).join('')}</select>`)}</div>
      ${field('Kommentar', `<textarea name="comment" placeholder="Vad har hänt sedan sist? Hinder?"></textarea>`)}
      <h3 style="margin:8px 0">Historik</h3><div class="list">${k.checkins.slice().reverse().map((c) => `<div class="row"><span class="num" style="width:70px"><b>${nf.format(c.value)}</b></span><span class="small">${esc(c.comment)}<br><span class="muted">${fmtD(c.date)} · ${esc(fullName(E(c.by)))}</span></span><span class="end"><span class="tag">${c.confidence}</span></span></div>`).join('')}</div>`,
    `<button class="btn" data-act="close">Avbryt</button><button class="btn primary" data-act="save-checkin" data-o="${oid}" data-k="${kid}">Spara check-in</button>`);
  }

  // ---------- Löner ----------
  VIEWS.lon = function (tab) {
    const isHr = role === 'hr';
    const T = isHr ? [['oversikt', 'Översikt'], ['struktur', 'Lönestruktur'], ['oversyn', 'Löneöversyn 2027'], ['kartlaggning', 'Lönekartläggning']] : [['oversikt', 'Mitt team'], ['oversyn', 'Löneöversyn 2027']];
    if (!tab || !T.some((t) => t[0] === tab)) tab = 'oversikt';
    const emps = scope();
    let body = '';
    if (tab === 'oversikt') {
      const tot = sum(emps.map((e) => e.salary));
      const byLevel = Object.keys(S.levels).map(Number);
      body = `<div class="grid g4" style="margin-bottom:14px">${kpi('Summa månadslöner', kr(tot), `${emps.length} medarbetare (heltidslöner)`)}${kpi('Kostnad / mån inkl. avgifter', mkr(monthlyCost(emps)), `Arbetsgivaravgift ${pct(S.company.employerFee, 2)}`)}${kpi('Medianlön', kr(median(emps.map((e) => e.salary))), `Snitt ${kr(avg(emps.map((e) => e.salary)))}`)}${kpi('Årskostnad (ca)', mkr(monthlyCost(emps) * 12.45), 'Inkl. semesterlön, exkl. pension')}</div>
        ${isHr ? `<div class="grid g2" style="margin-bottom:14px"><div class="card"><div class="card-head"><h2>Snittlön per nivå och kön</h2></div>${columnChart({ labels: byLevel.map((l) => 'L' + l), series: [{ name: 'Kvinnor', color: 'var(--s1)', values: byLevel.map((l) => Math.round(avg(emps.filter((e) => e.level === l && e.gender === 'K').map((e) => e.salary)))) }, { name: 'Män', color: 'var(--s2)', values: byLevel.map((l) => Math.round(avg(emps.filter((e) => e.level === l && e.gender === 'M').map((e) => e.salary)))) }], fmt: (v) => Math.round(v / 1000) + ' tkr' })}</div>
          <div class="card"><div class="card-head"><h2>Lönekostnad per avdelning (mån)</h2></div>${hbars(S.depts.map((d) => ({ label: d.name, value: monthlyCost(emps.filter((e) => e.dept === d.id)) })).sort((a, b) => b.value - a.value), { fmt: (v) => (v / 1e6).toFixed(2).replace('.', ',') + ' Mkr' })}</div></div>` : ''}
        <div class="card flush"><div class="card-head"><h2>${isHr ? 'Per avdelning' : 'Lönelista – ditt team'}</h2><span class="actions"><button class="btn sm" data-act="export-pay">Exportera CSV</button></span></div><div class="table-wrap">
        ${isHr ? `<table><thead><tr><th>Avdelning</th><th class="num">Antal</th><th class="num">Summa/mån</th><th class="num">Snitt</th><th class="num">Median</th><th class="num">Min</th><th class="num">Max</th></tr></thead><tbody>${S.depts.map((d) => { const s = emps.filter((e) => e.dept === d.id).map((e) => e.salary); return `<tr><td>${esc(d.name)}</td><td class="num">${s.length}</td><td class="num">${kr(sum(s))}</td><td class="num">${kr(avg(s))}</td><td class="num">${kr(median(s))}</td><td class="num">${kr(Math.min(...s))}</td><td class="num">${kr(Math.max(...s))}</td></tr>`; }).join('')}</tbody></table>`
        : `<table><thead><tr><th>Medarbetare</th><th>Nivå</th><th class="num">Månadslön</th><th class="num">Compa-ratio</th><th class="num">Senaste höjning</th></tr></thead><tbody>${emps.map((e) => { const last = e.salaryHistory[e.salaryHistory.length - 1]; return `<tr class="click" data-act="goto" data-href="#/person/${e.id}/lon"><td>${personChip(e)}</td><td>${esc(levelName(e.level))}</td><td class="num">${kr(e.salary)}</td><td class="num">${compa(e).toFixed(2).replace('.', ',')}</td><td class="num">${last.change ? '+' + pct(last.change) : '–'}</td></tr>`; }).join('')}</tbody></table>`}</div></div>`;
    } else if (tab === 'struktur') {
      const gmin = 20000, gmax = 170000; const X = (v) => ((v - gmin) / (gmax - gmin)) * 100;
      const out = emps.filter((e) => e.salary < S.levels[e.level].min || e.salary > S.levels[e.level].max);
      body = `<div class="card" style="margin-bottom:14px"><div class="card-head"><h2>Lönespann per befattningsnivå</h2><span class="actions small muted">Grön zon = spann · streck = mittpunkt · prick = medarbetare</span></div>
        ${Object.entries(S.levels).map(([l, b]) => { const es = emps.filter((e) => e.level === Number(l)); return `<div style="display:grid;grid-template-columns:180px 1fr 140px;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)"><div><b>${esc(b.name)}</b><div class="small muted">${es.length} personer</div></div>
          <div style="position:relative;height:26px;background:var(--surface-2);border-radius:6px"><div style="position:absolute;left:${X(b.min)}%;width:${X(b.max) - X(b.min)}%;top:4px;bottom:4px;background:#d6ebe1;border-radius:4px"></div><div style="position:absolute;left:${X((b.min + b.max) / 2)}%;top:2px;bottom:2px;border-left:2px solid var(--brand)"></div>
          ${es.map((e) => `<a href="#/person/${e.id}/lon" style="position:absolute;left:calc(${X(e.salary)}% - 4px);top:9px;width:8px;height:8px;border-radius:50%;background:${e.salary < b.min || e.salary > b.max ? 'var(--bad)' : 'var(--s1)'};border:1.5px solid #fff" data-tip="${esc(`<b>${esc(fullName(e))}</b><br>${esc(e.title)}<br>${kr(e.salary)} · compa ${compa(e).toFixed(2)}`)}"></a>`).join('')}</div>
          <div class="small num right">${Math.round(b.min / 1000)}–${Math.round(b.max / 1000)} tkr</div></div>`; }).join('')}
        <div style="display:grid;grid-template-columns:180px 1fr 140px;gap:12px"><div></div><div style="display:flex;justify-content:space-between" class="small muted">${[20, 50, 80, 110, 140, 170].map((v) => `<span>${v} tkr</span>`).join('')}</div></div></div>
        <div class="grid g2"><div class="card flush"><div class="card-head"><h2>Utanför spannet (${out.length})</h2></div><table><tbody>${out.map((e) => `<tr class="click" data-act="goto" data-href="#/person/${e.id}/lon"><td>${personChip(e)}</td><td class="num">${kr(e.salary)}</td><td>${e.salary < S.levels[e.level].min ? '<span class="tag bad">Under</span>' : '<span class="tag warn">Över</span>'}</td></tr>`).join('') || '<tr><td class="empty">Inga</td></tr>'}</tbody></table></div>
        <div class="card"><div class="card-head"><h2>Varför lönespann?</h2></div><div class="prose small"><p>Publicerade lönespann per nivå är grunden för <b>lönetransparens</b>. EU:s direktiv kräver att arbetsgivare anger lönespann i rekryteringar och att medarbetare får veta vilka kriterier lönen sätts efter.</p><p><b>Compa-ratio</b> = lön ÷ mittpunkt i spannet. Under 0,85 bör följas upp inför löneöversynen. Över 1,15 kan tyda på att personen borde befordras eller ligger på för låg nivå.</p></div></div></div>`;
    } else if (tab === 'oversyn') body = salaryReviewView();
    else if (tab === 'kartlaggning') body = payEquityView();
    return `<div class="page">${pageHead('Löner', isHr ? 'Lönestruktur, löneöversyn och lönekartläggning' : 'Ditt teams löner och löneöversyn')}${tabs('lon', T, tab)}${body}</div>`;
  };

  function salaryReviewView() {
    const SR = S.salaryReview; const isHr = role === 'hr';
    const eligible = S.employees.filter((e) => e.level < 7 && e.status !== 'Uppsägningstid');
    const list = isHr ? eligible : eligible.filter((e) => e.managerId === meId());
    const budget = sum(list.map((e) => e.salary)) * SR.budgetPct / 100;
    const used = sum(list.map((e) => (SR.proposals[e.id] ? e.salary * SR.proposals[e.id].pct / 100 : 0)));
    const usedPct = used / budget;
    const mStatus = SR.managerStatus[meId()];
    let html = `<div class="grid g4" style="margin-bottom:14px">${kpi('Löneutrymme', pct(SR.budgetPct), `Märket 2026–2027 · gäller från ${fmtD(SR.effective)}`)}${kpi('Pott ' + (isHr ? 'bolaget' : 'ditt team'), kr(budget) + '/mån', `${list.length} medarbetare`)}${kpi('Fördelat', kr(used) + '/mån', `${pct(usedPct * 100, 0)} av potten`, usedPct > 1.001 ? 'down' : 'up')}${kpi('Kvar att fördela', kr(budget - used), usedPct > 1.001 ? '⚠ Över budget' : '', usedPct > 1.001 ? 'down' : '')}</div>`;
    html += `<div class="card" style="margin-bottom:14px">${progBar(Math.min(usedPct, 1), usedPct > 1.001 ? 'bad' : 'good')}<div class="small muted" style="margin-top:6px">Deadline för chefernas förslag: ${fmtD(SR.deadline)} · Status: <b>${esc(SR.status)}</b></div></div>`;
    if (isHr) {
      const mgrs = Object.keys(SR.managerStatus).map(E).filter(Boolean).sort((a, b) => a.dept.localeCompare(b.dept));
      html += `<div class="card flush" style="margin-bottom:14px"><div class="card-head"><h2>Chefernas status</h2><span class="actions"><button class="btn sm" data-act="sr-approve-all">Godkänn alla inskickade</button><button class="btn sm" data-act="export-sr">Exportera till lönesystem</button></span></div><div class="table-wrap"><table><thead><tr><th>Chef</th><th>Avdelning</th><th class="num">Medarbetare</th><th class="num">Snitt förslag</th><th>Status</th><th></th></tr></thead><tbody>
        ${mgrs.map((m) => { const team = eligible.filter((e) => e.managerId === m.id); const ps = team.map((e) => SR.proposals[e.id]).filter(Boolean); const st = SR.managerStatus[m.id]; return `<tr><td>${personChip(m)}</td><td>${esc(deptName(m.dept))}</td><td class="num">${team.length}</td><td class="num">${ps.length ? pct(avg(ps.map((p) => p.pct))) : '–'}</td><td><span class="tag ${{ Godkänd: 'good', Inskickad: 'blue', Utkast: 'warn' }[st] || ''}">${st}</span></td><td class="right">${st === 'Inskickad' ? `<button class="btn sm" data-act="sr-approve" data-id="${m.id}">Godkänn</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div></div>`;
    }
    const editable = !isHr ? (mStatus !== 'Inskickad' && mStatus !== 'Godkänd') : true;
    const rows = (isHr ? list.slice().sort((a, b) => a.dept.localeCompare(b.dept) || a.lastName.localeCompare(b.lastName)) : list);
    html += `<div class="card flush"><div class="card-head"><h2>${isHr ? 'Alla förslag' : 'Dina förslag'}</h2><span class="actions">${!isHr ? `<span class="tag ${{ Godkänd: 'good', Inskickad: 'blue', Utkast: 'warn' }[mStatus] || ''}">${mStatus || 'Ej påbörjad'}</span>${editable ? `<button class="btn sm" data-act="sr-suggest">Föreslå utifrån bedömning</button><button class="btn sm primary" data-act="sr-submit">Skicka till HR</button>` : ''}` : ''}</span></div>
      <div class="table-wrap"><table><thead><tr><th>Medarbetare</th>${isHr ? '<th>Avdelning</th>' : ''}<th>Betyg</th><th class="num">Compa</th><th class="num">Nuvarande lön</th><th class="num" style="width:110px">Förslag %</th><th class="num">Ny lön</th><th class="num">Ökning kr</th></tr></thead><tbody>
      ${rows.map((e) => { const p = SR.proposals[e.id]; const r = latestRated(e.id); const v = p ? p.pct : ''; return `<tr><td>${personChip(e)}</td>${isHr ? `<td class="small">${esc(deptName(e.dept))}</td>` : ''}<td>${r ? `<span class="tag brand" data-tip="${esc(RATING[r.rating])}">${r.rating}</span>` : '<span class="muted small">–</span>'}</td><td class="num ${compa(e) < 0.85 ? '' : ''}">${compa(e) < 0.85 ? `<span class="tag warn">${compa(e).toFixed(2).replace('.', ',')}</span>` : compa(e).toFixed(2).replace('.', ',')}</td><td class="num">${kr(e.salary)}</td><td class="num"><input type="number" step="0.1" min="0" max="25" value="${v}" data-change="sr-pct" data-id="${e.id}" ${editable ? '' : 'disabled'} style="width:80px;text-align:right;border:1px solid var(--line-2);border-radius:6px;padding:4px 6px"></td><td class="num">${p ? kr(e.salary * (1 + p.pct / 100)) : '–'}</td><td class="num">${p ? '+' + kr(e.salary * p.pct / 100) : '–'}</td></tr>`; }).join('')}
      </tbody></table></div></div>
      <div class="callout" style="margin-top:14px">💡 Underlaget kopplar ihop <b>prestation</b> (senaste kalibrerade bedömning), <b>marknad/struktur</b> (compa-ratio) och <b>budget</b> på samma ställe. Det minskar risken för osakliga löneskillnader och gör lönesättningen lätt att förklara i lönesamtalet.</div>`;
    return html;
  }

  function payEquityView() {
    const emps = S.employees.filter((e) => e.level < 7);
    const groups = {};
    emps.forEach((e) => { (groups[e.title] = groups[e.title] || []).push(e); });
    const rows = Object.entries(groups).map(([t, es]) => { const k = es.filter((e) => e.gender === 'K'), m = es.filter((e) => e.gender === 'M'); const ak = avg(k.map((e) => e.salary)), am = avg(m.map((e) => e.salary)); return { t, level: es[0].level, dept: es[0].dept, n: es.length, nk: k.length, nm: m.length, ak, am, gap: k.length && m.length ? ((am - ak) / am) * 100 : null }; }).filter((r) => r.gap !== null).sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap));
    const lv = Object.keys(S.levels).map(Number).filter((l) => l < 7).map((l) => { const es = emps.filter((e) => e.level === l); const ak = avg(es.filter((e) => e.gender === 'K').map((e) => e.salary)), am = avg(es.filter((e) => e.gender === 'M').map((e) => e.salary)); return { l, ak, am, gap: ak && am ? ((am - ak) / am) * 100 : 0, nk: es.filter((e) => e.gender === 'K').length, nm: es.filter((e) => e.gender === 'M').length }; });
    const all = S.employees; const rawK = avg(all.filter((e) => e.gender === 'K').map((e) => e.salary)), rawM = avg(all.filter((e) => e.gender === 'M').map((e) => e.salary));
    const medK = median(all.filter((e) => e.gender === 'K').map((e) => e.salary)), medM = median(all.filter((e) => e.gender === 'M').map((e) => e.salary));
    const flagged = rows.filter((r) => r.gap > 5);
    return `<div class="callout warn" style="margin-bottom:14px"><b>Lagkrav:</b> Diskrimineringslagen (3 kap.) kräver en årlig lönekartläggning. Bolag med minst 10 anställda ska dokumentera den skriftligt. EU:s lönetransparensdirektiv (2023/970) skulle ha införts senast 7 juni 2026. Sverige har pausat sitt lagförslag och vill omförhandla, men direktivet gäller fortfarande. Arbetsgivare bör förbereda sig på krav på lönespann i annonser, rätt till löneinformation, rapportering av lönegap och gemensam lönebedömning vid gap över 5 %.</div>
      <div class="grid g4" style="margin-bottom:14px">${kpi('Ojusterat lönegap (snitt)', pct(((rawM - rawK) / rawM) * 100), 'Män vs kvinnor, hela bolaget')}${kpi('Lönegap median', pct(((medM - medK) / medM) * 100))}${kpi('Lika arbeten med gap > 5 %', flagged.length, 'Kräver analys och åtgärdsplan', flagged.length ? 'down' : 'up')}${kpi('Kostnad att stänga gapen', kr(sum(flagged.map((r) => (r.am - r.ak) * r.nk))) + '/mån', 'Om kvinnors snitt höjs till mäns snitt')}</div>
      <div class="grid g2" style="margin-bottom:14px"><div class="card"><div class="card-head"><h2>Likvärdiga arbeten: gap per nivå</h2></div>${hbars(lv.map((x) => ({ label: levelName(x.l), value: Math.round(x.gap * 10) / 10, color: x.gap > 5 ? 'var(--s2)' : 'var(--s1)', tip: `<b>${esc(levelName(x.l))}</b><br>Kvinnor (${x.nk}): ${kr(x.ak)}<br>Män (${x.nm}): ${kr(x.am)}<br>Gap: ${pct(x.gap)}` })), { fmt: (v) => pct(v) })}<div class="small muted" style="margin-top:8px">Positivt värde = män har högre snittlön. Orange = över 5 %-gränsen i direktivet.</div></div>
      <div class="card"><div class="card-head"><h2>Förklaring & åtgärder</h2></div><div class="prose small"><p>Analysen jämför <b>lika arbeten</b> (samma befattning) och <b>likvärdiga arbeten</b> (samma nivå i arbetsvärderingen). Ett gap är inte i sig diskriminering, men det måste kunna förklaras med sakliga skäl som erfarenhet, prestation eller marknad.</p><ul>${flagged.slice(0, 4).map((r) => `<li><b>${esc(r.t)}</b>: kvinnor tjänar i snitt ${pct(r.gap)} mindre (${r.nk} K / ${r.nm} M). Granska och åtgärda i löneöversynen 2027.</li>`).join('') || '<li>Inga oförklarade gap över 5 %.</li>'}</ul></div><button class="btn" data-act="export-equity">Exportera kartläggning (CSV)</button></div></div>
      <div class="card flush"><div class="card-head"><h2>Lika arbeten – samma befattning, båda kön representerade</h2></div><div class="table-wrap"><table><thead><tr><th>Befattning</th><th>Avdelning</th><th class="num">Kvinnor</th><th class="num">Män</th><th class="num">Snitt kvinnor</th><th class="num">Snitt män</th><th class="num">Gap</th><th></th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td>${esc(r.t)}</td><td class="small">${esc(deptName(r.dept))}</td><td class="num">${r.nk}</td><td class="num">${r.nm}</td><td class="num">${kr(r.ak)}</td><td class="num">${kr(r.am)}</td><td class="num"><b>${pct(r.gap)}</b></td><td>${r.gap > 5 ? '<span class="tag bad">Analysera</span>' : r.gap < -5 ? '<span class="tag warn">Omvänt gap</span>' : '<span class="tag good">OK</span>'}</td></tr>`).join('')}</tbody></table></div><div class="small muted" style="padding:10px 14px">Notera: små grupper (n &lt; 5) bör tolkas försiktigt och analyseras individuellt.</div></div>`;
  }

  // ---------- Frånvaro ----------
  function leaveTable(ls, showPerson = true, actions = false) {
    return `<table><thead><tr>${showPerson ? '<th>Medarbetare</th>' : ''}<th>Typ</th><th>Period</th><th class="num">Arbetsdagar</th><th>Kommentar</th><th>Status</th>${actions ? '<th></th>' : ''}</tr></thead><tbody>
      ${ls.map((l) => { const e = E(l.employeeId); return `<tr>${showPerson ? `<td>${personChip(e)}</td>` : ''}<td>${esc(l.type)}</td><td>${fmtDs(l.from)} – ${fmtD(l.to)}</td><td class="num">${workdays(l.from, l.to)}</td><td class="small">${esc(l.note)}</td><td>${leaveTag(l.status)}</td>${actions ? `<td class="right" style="white-space:nowrap">${l.status === 'Väntar' ? `<button class="btn sm" data-act="leave-deny" data-id="${l.id}">Avslå</button> <button class="btn sm primary" data-act="leave-ok" data-id="${l.id}">Godkänn</button>` : ''}</td>` : ''}</tr>`; }).join('') || `<tr><td colspan="7" class="empty">Inget att visa</td></tr>`}</tbody></table>`;
  }
  VIEWS.franvaro = function (tab) {
    const T = role === 'employee' ? [['mina', 'Mina ansökningar']] : [['attest', 'Att godkänna'], ['kalender', 'Kalender'], ['saldon', 'Saldon'], ['statistik', 'Sjukfrånvaro']];
    if (!tab || !T.some((t) => t[0] === tab)) tab = T[0][0];
    const emps = scope(); const sc = new Set(emps.map((e) => e.id));
    let body = '';
    if (tab === 'mina') body = `<div class="grid g4" style="margin-bottom:14px">${kpi('Semesterdagar kvar', vacationLeft(me()))}${kpi('Sparade dagar', me().vacationSaved)}${kpi('Väntar på beslut', S.leave.filter((l) => l.employeeId === meId() && l.status === 'Väntar').length)}${kpi('Sjukdagar 12 mån', me().sickDays12m)}</div><div class="card flush"><div class="table-wrap">${leaveTable(S.leave.filter((l) => l.employeeId === meId()).sort((a, b) => b.from.localeCompare(a.from)), false)}</div></div>`;
    else if (tab === 'attest') {
      const pend = pendingLeave().sort((a, b) => a.from.localeCompare(b.from));
      const cur = S.leave.filter((l) => sc.has(l.employeeId) && l.status === 'Godkänd' && l.from <= TODAY && l.to >= TODAY);
      body = `<div class="grid g4" style="margin-bottom:14px">${kpi('Väntar på beslut', pend.length)}${kpi('Frånvarande idag', cur.length, `${pct((cur.length / emps.length) * 100, 0)} av styrkan`)}${kpi('Föräldralediga', emps.filter((e) => e.status === 'Föräldraledig').length)}${kpi('Semester över jul', S.leave.filter((l) => sc.has(l.employeeId) && l.type === 'Semester' && l.from <= '2026-12-28' && l.to >= '2026-12-28').length + ' pers')}</div>
        <div class="card flush" style="margin-bottom:14px"><div class="card-head"><h2>Ansökningar att godkänna</h2>${pend.length > 1 ? `<span class="actions"><button class="btn sm" data-act="leave-ok-all">Godkänn alla</button></span>` : ''}</div><div class="table-wrap">${leaveTable(pend, true, true)}</div></div>
        <div class="card flush"><div class="card-head"><h2>Frånvarande idag</h2></div><div class="table-wrap">${leaveTable(cur, true)}</div></div>`;
    } else if (tab === 'kalender') {
      const start = addDays(TODAY, ui.calOffset * 7); const dates = []; for (let d = start; dates.length < 20; d = addDays(d, 1)) if (isWeekday(d)) dates.push(d);
      const active = (id, d) => S.leave.find((l) => l.employeeId === id && l.status !== 'Avslagen' && l.from <= d && l.to >= d);
      const COL = { Semester: 'var(--s1)', Sjukfrånvaro: 'var(--s2)', VAB: '#eda100', Föräldraledighet: '#6250d6', Tjänstledighet: '#8a8a80', Komp: '#1baf7a' };
      const nav = `<div class="filters"><button class="btn sm" data-act="cal" data-d="-1">‹ Föregående</button><button class="btn sm" data-act="cal" data-d="0">Idag</button><button class="btn sm" data-act="cal" data-d="1">Nästa ›</button><span class="muted small">${fmtD(dates[0])} – ${fmtD(dates[dates.length - 1])}</span></div>`;
      const head = `<div></div>${dates.map((d) => `<div class="h">${new Date(d + 'T12:00:00').toLocaleDateString('sv-SE', { weekday: 'narrow' })}<br>${Number(d.slice(8))}</div>`).join('')}`;
      if (role === 'hr') {
        const rows = S.depts.map((dp) => { const ids = emps.filter((e) => e.dept === dp.id).map((e) => e.id); return `<div class="lab">${esc(dp.name)}</div>${dates.map((d) => { const n = ids.filter((id) => active(id, d)).length; const r = n / ids.length; const bg = n === 0 ? 'var(--surface-2)' : r < 0.1 ? '#cde2fb' : r < 0.2 ? '#86b6ef' : r < 0.35 ? '#3987e5' : '#1c5cab'; return `<div class="c" style="background:${bg};color:${r >= 0.2 ? '#fff' : 'var(--ink-2)'}" data-tip="${esc(`<b>${esc(dp.name)}</b> ${fmtD(d)}<br>${n} av ${ids.length} frånvarande`)}">${n || ''}</div>`; }).join('')}`; }).join('');
        body = `${nav}<div class="card"><div class="card-head"><h2>Frånvarande per avdelning och dag</h2><span class="actions small muted">Mörkare = större andel borta</span></div><div class="table-wrap"><div class="cal" style="grid-template-columns:200px repeat(${dates.length},minmax(26px,1fr))">${head}${rows}</div></div></div>`;
      } else {
        const rows = emps.map((e) => `<div class="lab"><a href="#/person/${e.id}">${esc(fullName(e))}</a></div>${dates.map((d) => { const l = active(e.id, d); return `<div class="c" style="background:${l ? COL[l.type] : 'var(--surface-2)'};${l && l.status === 'Väntar' ? 'opacity:.5' : ''}" ${l ? `data-tip="${esc(`<b>${esc(fullName(e))}</b><br>${l.type} (${l.status})<br>${fmtDs(l.from)} – ${fmtDs(l.to)}`)}"` : ''}></div>`; }).join('')}`).join('');
        body = `${nav}<div class="card"><div class="card-head"><h2>Teamkalender</h2></div><div class="table-wrap"><div class="cal" style="grid-template-columns:170px repeat(${dates.length},minmax(24px,1fr))">${head}${rows}</div></div><div class="legend" style="margin-top:10px">${Object.entries(COL).map(([k, c]) => `<span><i style="background:${c}"></i>${k}</span>`).join('')}<span class="muted">Blekare = väntar på beslut</span></div></div>`;
      }
    } else if (tab === 'saldon') {
      const list = emps.slice().sort((a, b) => vacationLeft(b) - vacationLeft(a));
      body = `<div class="callout" style="margin-bottom:14px">Semesterlagen: medarbetaren ska kunna ta ut minst 20 dagar per år, och högst 5 dagar per år får sparas (som mest 5 års sparade dagar). Hög kvarvarande semester i december är en signal att följa upp.</div><div class="card flush"><div class="table-wrap"><table><thead><tr><th>Medarbetare</th><th class="num">Intjänade</th><th class="num">Sparade</th><th class="num">Uttagna</th><th class="num">Kvar</th><th></th></tr></thead><tbody>${list.map((e) => `<tr class="click" data-act="goto" data-href="#/person/${e.id}/franvaro"><td>${personChip(e)}</td><td class="num">${e.vacationDays}</td><td class="num">${e.vacationSaved}</td><td class="num">${e.vacationUsed}</td><td class="num"><b>${vacationLeft(e)}</b></td><td>${e.vacationDays - e.vacationUsed > 5 ? '<span class="tag warn">Risk: förlorade dagar</span>' : ''}</td></tr>`).join('')}</tbody></table></div></div>`;
    } else if (tab === 'statistik') {
      const items = (role === 'hr' ? S.depts : [{ id: null, name: 'Ditt team' }]).map((d) => { const es = d.id ? emps.filter((e) => e.dept === d.id) : emps; return { label: d.name, value: Math.round((sum(es.map((e) => e.sickDays12m)) / (es.length * 225)) * 1000) / 10 }; }).sort((a, b) => b.value - a.value);
      const rehab = emps.filter((e) => e.sickDays12m >= 10).sort((a, b) => b.sickDays12m - a.sickDays12m);
      body = `<div class="grid g2"><div class="card"><div class="card-head"><h2>Sjukfrånvaro per avdelning (12 mån)</h2></div>${hbars(items, { fmt: (v) => pct(v) })}</div>
        <div class="card flush"><div class="card-head"><h2>Rehabsignaler</h2><span class="actions small muted">≥ 10 sjukdagar senaste 12 mån</span></div><table><tbody>${rehab.map((e) => `<tr class="click" data-act="goto" data-href="#/person/${e.id}/franvaro"><td>${personChip(e)}</td><td class="num">${e.sickDays12m} dagar</td><td><span class="tag warn">Boka avstämning</span></td></tr>`).join('') || '<tr><td class="empty">Inga signaler</td></tr>'}</tbody></table><div class="small muted" style="padding:10px 14px">Arbetsgivaren ska ta fram en plan för återgång i arbete senast dag 30 om sjukskrivningen väntas pågå i minst 60 dagar.</div></div></div>`;
    }
    return `<div class="page">${pageHead('Frånvaro', 'Semester, sjukfrånvaro, VAB och ledigheter', `<button class="btn primary" data-act="new-leave">+ ${role === 'employee' ? 'Ansök om ledighet' : 'Registrera frånvaro'}</button>`)}${tabs('franvaro', T, tab)}${body}</div>`;
  };

  // ---------- On/offboarding ----------
  VIEWS.onboarding = function () {
    const sc = new Set(scope().map((e) => e.id));
    const list = S.onboarding.filter((o) => role === 'hr' || (o.employeeId && sc.has(o.employeeId))).sort((a, b) => a.date.localeCompare(b.date));
    const card = (o) => { const e = o.employeeId ? E(o.employeeId) : null; const done = o.tasks.filter((t) => t.done).length; const phases = [...new Set(o.tasks.map((t) => t.phase))];
      return `<div class="card"><div class="card-head">${e ? personChip(e) : `<div class="person"><span class="avatar" style="background:#b9b3a6">${esc(o.name.split(' ').map((x) => x[0]).join(''))}</span><span class="meta"><b>${esc(o.name)}</b><span>${esc(o.title)} · börjar ${fmtD(o.date)}</span></span></div>`}<span class="actions"><span class="tag ${o.kind === 'Onboarding' ? 'brand' : 'warn'}">${o.kind}</span></span></div>
        <div class="small muted" style="margin-bottom:6px">${esc(deptName(o.dept))} · ${o.kind === 'Onboarding' ? 'Startdatum' : 'Sista dag'} ${fmtD(o.date)}${o.buddy ? ` · Fadder: <a href="#/person/${o.buddy}">${esc(fullName(E(o.buddy)))}</a>` : ''}</div>
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">${progBar(done / o.tasks.length, 'good')}<span class="num small">${done}/${o.tasks.length}</span></div>
        <details><summary class="small" style="cursor:pointer;color:var(--brand-2)">Visa checklista</summary>${phases.map((ph) => `<div class="small muted" style="margin-top:8px;font-weight:600">${esc(ph)}</div>${o.tasks.map((t, i) => (t.phase === ph ? `<label class="check ${t.done ? 'done' : ''}"><input type="checkbox" ${t.done ? 'checked' : ''} data-change="task" data-id="${o.id}" data-i="${i}"><span>${esc(t.title)}</span></label>` : '')).join('')}`).join('')}</details></div>`; };
    const on = list.filter((o) => o.kind === 'Onboarding'), off = list.filter((o) => o.kind === 'Offboarding');
    return `<div class="page">${pageHead('On- & offboarding', 'Checklistor skapas automatiskt när en medarbetare läggs upp eller en anställning avslutas', role === 'hr' ? `<button class="btn primary" data-act="new-emp">+ Ny medarbetare</button>` : '')}
      <h2 style="margin:4px 0 10px">Onboarding (${on.length})</h2><div class="grid g3" style="margin-bottom:22px">${on.map(card).join('') || '<div class="card empty">Inga pågående</div>'}</div>
      <h2 style="margin:4px 0 10px">Offboarding (${off.length})</h2><div class="grid g3">${off.map(card).join('') || '<div class="card empty">Inga pågående</div>'}</div></div>`;
  };

  // ---------- Rekrytering ----------
  VIEWS.rekrytering = function () {
    const ST = ['Ansökt', 'Screening', 'Intervju', 'Erbjudande', 'Anställd'];
    const COLS = ['#cde2fb', '#86b6ef', '#3987e5', '#1c5cab', 'var(--good)'];
    const list = S.recruitment.filter((r) => role === 'hr' || r.dept === me().dept);
    return `<div class="page">${pageHead('Rekrytering', 'Öppna tjänster och kandidatflöde. Lönespann anges i varje annons, enligt EU:s krav på lönetransparens.', role === 'hr' ? `<button class="btn primary" data-act="new-req">+ Ny tjänst</button>` : '')}
      <div class="grid g4" style="margin-bottom:14px">${kpi('Öppna tjänster', list.length)}${kpi('Kandidater i process', sum(list.map((r) => sum(ST.slice(0, 4).map((s) => r.stages[s])))))}${kpi('Snitt dagar öppen', Math.round(avg(list.map((r) => days(r.opened, TODAY)))))}${kpi('Erbjudanden ute', sum(list.map((r) => r.stages.Erbjudande)))}</div>
      <div class="grid g2">${list.map((r) => { const lv = S.levels[(S.employees.find((e) => e.title === r.title.replace(/ \(.*\)/, '')) || { level: 3 }).level]; return `<div class="card"><div class="card-head"><div><h2>${esc(r.title)}</h2><div class="small muted">${esc(deptName(r.dept))} · ${esc(r.location)} · öppen ${days(r.opened, TODAY)} dagar</div></div><span class="actions"><span class="tag">${Math.round(lv.min / 1000)}–${Math.round(lv.max / 1000)} tkr/mån</span></span></div>
        <div class="stackbar" style="height:14px">${ST.map((s, i) => (r.stages[s] ? `<i style="width:${(r.stages[s] / sum(ST.map((x) => r.stages[x]))) * 100}%;background:${COLS[i]}" data-tip="${esc(`<b>${s}</b>: ${r.stages[s]}`)}"></i>` : '')).join('')}</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:10px">${ST.map((s, i) => `<div style="text-align:center"><div class="small muted">${s}</div><div style="font-size:20px;font-weight:700" class="num">${r.stages[s]}</div>${i < 4 && r.stages[s] > 0 ? `<button class="btn sm" data-act="req-move" data-id="${r.id}" data-i="${i}" title="Flytta en kandidat till nästa steg">→</button>` : ''}</div>`).join('')}</div></div>`; }).join('')}</div></div>`;
  };

  // ---------- Rapporter ----------
  VIEWS.rapporter = function () {
    const emps = S.employees;
    const ages = [['< 25', 0, 25], ['25–34', 25, 35], ['35–44', 35, 45], ['45–54', 45, 55], ['55+', 55, 99]];
    const ten = [['< 1 år', 0, 1], ['1–3', 1, 3], ['3–5', 3, 5], ['5–10', 5, 10], ['10+', 10, 99]];
    const reasons = {}; S.leavers.forEach((l) => { reasons[l.reason] = (reasons[l.reason] || 0) + 1; });
    const vol = S.leavers.filter((l) => l.voluntary).length;
    return `<div class="page">${pageHead('Rapporter & analys', 'Personalnyckeltal för ledning och styrelse', `<button class="btn" data-act="export-people">Personalregister (CSV)</button><button class="btn" data-act="export-pay">Lönelista (CSV)</button><button class="btn" data-act="print">Skriv ut</button>`)}
      <div class="grid g4" style="margin-bottom:14px">${kpi('Personalomsättning 12 mån', pct((S.leavers.length / emps.length) * 100), `varav frivillig ${pct((vol / emps.length) * 100)}`)}${kpi('eNPS (hela bolaget)', Math.round(avg(Object.values(S.pulse).map((p) => p.enps))), 'Pulsmätning nov 2026')}${kpi('Snittålder', avg(emps.map(age)).toFixed(1).replace('.', ',') + ' år')}${kpi('Chefer', emps.filter(isManager).length, `Snittspann ${(emps.filter((e) => !!e.managerId).length / emps.filter(isManager).length).toFixed(1).replace('.', ',')} medarbetare/chef`)}</div>
      <div class="grid g2">
        <div class="card"><div class="card-head"><h2>Åldersfördelning</h2></div>${columnChart({ labels: ages.map((a) => a[0]), series: [{ name: 'Kvinnor', color: 'var(--s1)', values: ages.map(([, a, b]) => emps.filter((e) => e.gender === 'K' && age(e) >= a && age(e) < b).length) }, { name: 'Män', color: 'var(--s2)', values: ages.map(([, a, b]) => emps.filter((e) => e.gender === 'M' && age(e) >= a && age(e) < b).length) }] })}</div>
        <div class="card"><div class="card-head"><h2>Anställningstid</h2></div>${columnChart({ labels: ten.map((a) => a[0]), series: [{ name: 'Medarbetare', color: 'var(--s1)', values: ten.map(([, a, b]) => emps.filter((e) => years(e.startDate) >= a && years(e.startDate) < b).length) }] })}</div>
        <div class="card"><div class="card-head"><h2>Andel kvinnor per avdelning</h2></div>${hbars(S.depts.map((d) => { const es = emps.filter((e) => e.dept === d.id); return { label: d.name, value: Math.round((es.filter((e) => e.gender === 'K').length / es.length) * 100) }; }).sort((a, b) => b.value - a.value), { fmt: (v) => v + ' %', max: 100 })}</div>
        <div class="card"><div class="card-head"><h2>eNPS per avdelning</h2><span class="actions small muted">−100 till +100</span></div>${hbars(S.depts.map((d) => ({ label: d.name, value: S.pulse[d.id].enps, color: S.pulse[d.id].enps < 10 ? 'var(--s2)' : 'var(--s1)', tip: `<b>${esc(d.name)}</b><br>eNPS ${S.pulse[d.id].enps}<br>Svarsfrekvens ${S.pulse[d.id].responseRate} %<br>Välmående ${S.pulse[d.id].wellbeing}/5` })).sort((a, b) => b.value - a.value))}</div>
        <div class="card"><div class="card-head"><h2>Avgångsorsaker (12 mån)</h2></div>${hbars(Object.entries(reasons).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value))}</div>
        <div class="card flush"><div class="card-head"><h2>Avgångar senaste 12 mån</h2></div><div class="table-wrap" style="max-height:300px;overflow:auto"><table><thead><tr><th>Namn</th><th>Avdelning</th><th>Slutade</th><th>Orsak</th></tr></thead><tbody>${S.leavers.slice().sort((a, b) => b.endDate.localeCompare(a.endDate)).map((l) => `<tr><td>${esc(l.name)}<div class="small muted">${esc(l.title)} · ${l.tenureYears.toString().replace('.', ',')} år</div></td><td class="small">${esc(deptName(l.dept))}</td><td class="small">${fmtD(l.endDate)}</td><td class="small">${esc(l.reason)}</td></tr>`).join('')}</tbody></table></div></div>
      </div></div>`;
  };

  // ---------- Om ----------
  VIEWS.om = function () {
    return `<div class="page">${pageHead('Om demot', 'Ett HRIS byggt från research om vad som gör ett bra HR-system')}
      <div class="grid g2" style="margin-bottom:14px">
        <div class="card"><div class="card-head"><h2>Designprinciper från researchen</h2></div><div class="prose"><ul>
          <li><b>En sanning om medarbetaren.</b> Personalregistret är kärnan, och allt annat (samtal, mål, lön, frånvaro) hänger på samma post.</li>
          <li><b>Självservice.</b> Medarbetare och chefer gör det mesta själva: ledighet, kontaktuppgifter, självskattning, check-ins och löneförslag.</li>
          <li><b>Rollbaserad åtkomst och loggning.</b> HR, chef och medarbetare ser olika saker, och känsliga visningar loggas (GDPR).</li>
          <li><b>Prestation som löpande process.</b> Få mätbara OKR med täta check-ins, och samtal med kalibrering som underlag för lön.</li>
          <li><b>Lön som system.</b> Lönespann, compa-ratio, löneöversyn mot budget och årlig lönekartläggning med förberedelse för EU:s lönetransparensdirektiv.</li>
          <li><b>Chefer får analys utan att gå via HR</b>, och all data kan exporteras.</li>
          <li><b>Mobil först.</b> Hela gränssnittet fungerar i mobilen.</li></ul></div></div>
        <div class="card"><div class="card-head"><h2>Testa rollerna</h2></div><div class="list">${Object.entries(ROLES).map(([k, v]) => `<div class="row"><span><b>${v.label}</b>: ${esc(fullName(E(S.personas[k])))}<br><span class="small muted">${v.desc}</span></span><span class="end"><button class="btn sm ${k === role ? 'primary' : ''}" data-act="set-role" data-id="${k}">${k === role ? 'Aktiv' : 'Byt'}</button></span></div>`).join('')}</div>
          <div class="callout" style="margin-top:12px">All data är <b>fiktiv</b>. Personer, löner och bedömningar är slumpgenererade, och Nordic Builder AB är ett påhittat bolag. Det du ändrar sparas bara i din egen webbläsare (localStorage).</div>
          <button class="btn danger" style="margin-top:12px" data-act="reset">Återställ demodata</button></div></div>
      <div class="card flush"><div class="card-head"><h2>Granskningslogg</h2><span class="actions small muted">Vem gjorde vad – senaste 300 händelserna</span></div><div class="table-wrap" style="max-height:420px;overflow:auto"><table><thead><tr><th>Tid</th><th>Användare</th><th>Roll</th><th>Händelse</th><th>Objekt</th></tr></thead><tbody>${S.audit.map((a) => `<tr><td class="small num">${new Date(a.ts).toLocaleString('sv-SE')}</td><td>${esc(a.who)}</td><td class="small">${esc(a.role)}</td><td>${esc(a.action)}</td><td>${esc(a.target)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Inga händelser ännu. Gör något i systemet!</td></tr>'}</tbody></table></div></div></div>`;
  };

  // =========================================================
  // FORMULÄR
  // =========================================================
  function empForm(e = {}) {
    const mgrs = S.employees.filter((x) => isManager(x) || x.level >= 5).sort((a, b) => a.lastName.localeCompare(b.lastName));
    const isNew = !e.id;
    return `<div class="form-grid">
      ${isNew ? field('Förnamn', `<input name="firstName" required>`) + field('Efternamn', `<input name="lastName" required>`) + field('Kön (för lönekartläggning)', `<select name="gender">${opt('K', 'Kvinna')}${opt('M', 'Man')}</select>`) + field('Födelsedatum', `<input type="date" name="birthDate" value="1992-05-14">`) : ''}
      ${field('Befattning', `<input name="title" value="${esc(e.title || '')}" required>`)}
      ${field('Nivå', `<select name="level">${Object.entries(S.levels).map(([k, v]) => opt(k, v.name, e.level || 3)).join('')}</select>`)}
      ${field('Avdelning', `<select name="dept">${S.depts.map((d) => opt(d.id, d.name, e.dept)).join('')}</select>`)}
      ${field('Chef', `<select name="managerId">${mgrs.map((m) => opt(m.id, `${fullName(m)} – ${m.title}`, e.managerId)).join('')}</select>`)}
      ${field('Kontor', `<select name="location">${['Stockholm', 'Göteborg', 'Malmö', 'Uppsala', 'Umeå'].map((l) => opt(l, l, e.location)).join('')}</select>`)}
      ${field('Anställningsform', `<select name="employmentType">${['Tillsvidare', 'Provanställning', 'Visstid'].map((l) => opt(l, l, e.employmentType || 'Provanställning')).join('')}</select>`)}
      ${field('Sysselsättningsgrad %', `<input type="number" name="workPct" min="0" max="100" value="${e.workPct ?? 100}">`)}
      ${isNew ? field('Startdatum', `<input type="date" name="startDate" value="${addDays(TODAY, 30)}">`) + field('Månadslön (kr)', `<input type="number" name="salary" value="42000" step="100">`) : field('Status', `<select name="status">${['Aktiv', 'Föräldraledig', 'Tjänstledig', 'Uppsägningstid'].map((l) => opt(l, l, e.status)).join('')}</select>`) + field('Slutdatum (visstid)', `<input type="date" name="endDate" value="${e.endDate || ''}">`)}
    </div>`;
  }

  // =========================================================
  // HÄNDELSER
  // =========================================================
  const A = {};
  A.goto = (el) => { location.hash = el.dataset.href; };
  A.close = closeModal;
  A['modal-bg'] = (el, ev) => { if (ev.target === el) closeModal(); };
  A.menu = () => $('#sidebar').classList.toggle('open');
  A.sort = (el) => { const p = ui.personal; if (p.sort === el.dataset.k) p.dir *= -1; else { p.sort = el.dataset.k; p.dir = 1; } $('#ptable').innerHTML = peopleTable(); };
  A['set-role'] = (el) => setRole(el.dataset.id);
  A.reset = () => { if (!confirm('Återställa all demodata? Dina ändringar försvinner.')) return; localStorage.removeItem(KEY); S = window.NB_SEED(); reindex(); save(); toast('Demodata återställd'); render(); };
  A.print = () => window.print();
  A['org-toggle'] = (el, ev) => { ev.stopPropagation(); const id = el.dataset.id; ui.orgOpen.has(id) ? ui.orgOpen.delete(id) : ui.orgOpen.add(id); render(); };
  A['org-all'] = () => { S.employees.filter((e) => isManager(e) && e.level >= 5).forEach((e) => ui.orgOpen.add(e.id)); render(); };
  A['org-none'] = () => { ui.orgOpen.clear(); render(); };
  A['nb-cycle'] = (el) => { ui.nbCycle = el.dataset.id; render(); };
  A['okr-mode'] = (el) => { ui.okrMode = el.dataset.id; render(); };
  A.cal = (el) => { const d = Number(el.dataset.d); ui.calOffset = d === 0 ? 0 : ui.calOffset + d * 4; render(); };
  A.review = (el) => openReview(el.dataset.id, el.dataset.cycle);
  A.rate = (el) => {
    const { key, comp, v } = el.dataset; const val = Number(v);
    if (key === 'rating') { draft.rating = val; const l = $('#rating-lbl'); if (l) l.textContent = RATING[val]; } else draft[key][comp] = val;
    el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el));
  };
  A['save-review'] = (el) => {
    const mode = el.dataset.mode; const f = formData(); const r = reviewFor(draft.employeeId, draft.cycle); const e = E(draft.employeeId);
    if (mode.startsWith('self')) { r.selfComps = draft.selfComps; r.selfComment = f.selfComment; r.selfStatus = mode === 'self-done' ? 'Klar' : 'Pågår'; if (mode === 'self-done' && Object.keys(r.selfComps).length < S.competencies.length) return toast('Skatta alla kompetenser först'); }
    else {
      Object.assign(r, { comps: draft.comps, rating: draft.rating, strengths: f.strengths, development: f.development, goals: f.goals, potential: f.potential ? Number(f.potential) : null, meetingDate: f.meetingDate || null });
      if (mode === 'mgr-done') { if (!r.rating || !r.potential) return toast('Sätt helhetsbedömning och potential först'); r.mgrStatus = 'Klar'; } else r.mgrStatus = 'Pågår';
    }
    log(mode.endsWith('done') ? 'Slutförde medarbetarsamtal' : 'Sparade utkast medarbetarsamtal', fullName(e)); save(); closeModal(); toast(mode.endsWith('done') ? 'Klart! Sparat.' : 'Utkast sparat'); render();
  };
  A.remind = () => { const n = new Set(S.reviews.filter((r) => r.cycle === currentCycle().id && r.mgrStatus !== 'Klar').map((r) => E(r.employeeId).managerId)).size; log('Skickade påminnelse medarbetarsamtal', `${n} chefer`); toast(`Påminnelse skickad till ${n} chefer (demo)`); };
  A.checkin = (el) => openCheckin(el.dataset.o, el.dataset.k);
  A['save-checkin'] = (el) => {
    const f = formData(); const o = S.objectives.find((x) => x.id === el.dataset.o); const k = o.krs.find((x) => x.id === el.dataset.k);
    const v = parseFloat(String(f.value).replace(',', '.')); if (isNaN(v)) return toast('Ange ett värde');
    k.current = v; k.checkins.push({ date: TODAY, value: v, confidence: f.confidence, comment: f.comment || '–', by: meId() });
    log('Check-in på nyckelresultat', k.title); save(); closeModal(); toast('Check-in sparad'); render();
  };
  A['new-obj'] = () => {
    const parents = S.objectives;
    modal('Nytt mål', `${field('Mål (objective) – inspirerande och kvalitativt', `<input name="title" placeholder="t.ex. Halvera tiden för egenkontroller">`)}
      <div class="form-grid">${field('Nivå', `<select name="level">${(role === 'hr' ? ['Bolag', 'Avdelning', 'Team', 'Individ'] : role === 'manager' ? ['Team', 'Individ'] : ['Individ']).map((l) => opt(l, l, role === 'employee' ? 'Individ' : 'Team')).join('')}</select>`)}${field('Bidrar till', `<select name="parent"><option value="">– Inget –</option>${parents.map((p) => opt(p.id, `${p.level}: ${p.title}`)).join('')}</select>`)}</div>
      <h3 style="margin:6px 0 8px">Nyckelresultat (mätbara)</h3>${[1, 2, 3].map((i) => `<div style="display:grid;grid-template-columns:1fr 80px 80px 70px;gap:8px;margin-bottom:8px"><input name="kr${i}" placeholder="Nyckelresultat ${i}${i > 1 ? ' (valfritt)' : ''}" style="border:1px solid var(--line-2);border-radius:8px;padding:7px 10px"><input name="s${i}" type="number" placeholder="Start" style="border:1px solid var(--line-2);border-radius:8px;padding:7px"><input name="t${i}" type="number" placeholder="Mål" style="border:1px solid var(--line-2);border-radius:8px;padding:7px"><input name="u${i}" placeholder="Enhet" style="border:1px solid var(--line-2);border-radius:8px;padding:7px"></div>`).join('')}`,
    `<button class="btn" data-act="close">Avbryt</button><button class="btn primary" data-act="save-obj">Skapa mål</button>`);
  };
  A['save-obj'] = () => {
    const f = formData(); if (!f.title) return toast('Ange ett mål');
    const krs = [1, 2, 3].filter((i) => f['kr' + i]).map((i) => ({ id: 'KR' + Date.now() + i, title: f['kr' + i], start: Number(f['s' + i]) || 0, target: Number(f['t' + i]) || 100, current: Number(f['s' + i]) || 0, unit: f['u' + i] || '', owner: meId(), dir: Number(f['t' + i]) < Number(f['s' + i]) ? 'down' : 'up', checkins: [] }));
    if (!krs.length) return toast('Lägg till minst ett nyckelresultat');
    S.objectives.push({ id: 'X' + Date.now(), level: f.level, parent: f.parent || null, owner: meId(), dept: me().dept, title: f.title, period: 'Q4 2026', krs });
    log('Skapade mål', f.title); save(); closeModal(); toast('Mål skapat'); ui.okrMode = f.parent ? 'tree' : 'mine'; render();
  };
  A['new-leave'] = (el) => {
    const forId = el.dataset.id || meId();
    const people = role === 'employee' ? [me()] : [me(), ...scope().filter((e) => e.id !== meId())];
    modal(role === 'employee' ? 'Ansök om ledighet' : 'Registrera frånvaro', `<div class="form-grid">${field('Medarbetare', `<select name="employeeId">${people.map((p) => opt(p.id, fullName(p), forId)).join('')}</select>`)}${field('Typ', `<select name="type">${S.leaveTypes.map((t) => opt(t, t, 'Semester')).join('')}</select>`)}${field('Från', `<input type="date" name="from" value="${addDays(TODAY, 14)}">`)}${field('Till och med', `<input type="date" name="to" value="${addDays(TODAY, 18)}">`)}</div>${field('Kommentar', `<input name="note" placeholder="Valfritt">`)}<div class="small muted">Semester och tjänstledighet godkänns av närmaste chef. Sjukfrånvaro och VAB registreras direkt och rapporteras till lön och Försäkringskassan.</div>`,
      `<button class="btn" data-act="close">Avbryt</button><button class="btn primary" data-act="save-leave">${role === 'employee' ? 'Skicka ansökan' : 'Spara'}</button>`);
  };
  A['save-leave'] = () => {
    const f = formData(); if (!f.from || !f.to || f.to < f.from) return toast('Kontrollera datumen');
    const auto = ['Sjukfrånvaro', 'VAB'].includes(f.type) || (role !== 'employee' && f.employeeId !== meId());
    S.leave.push({ id: 'L' + Date.now(), employeeId: f.employeeId, type: f.type, from: f.from, to: f.to, status: auto ? 'Godkänd' : 'Väntar', note: f.note });
    log(auto ? 'Registrerade frånvaro' : 'Ansökte om ledighet', `${fullName(E(f.employeeId))}: ${f.type} ${f.from}–${f.to}`); save(); closeModal();
    toast(auto ? 'Frånvaro registrerad' : `Skickad till ${fullName(E(E(f.employeeId).managerId))} för godkännande`); render();
  };
  const decide = (l, st) => { l.status = st; if (st === 'Godkänd' && l.type === 'Semester') { const e = E(l.employeeId); e.vacationUsed += workdays(l.from, l.to); } log(st === 'Godkänd' ? 'Godkände ledighet' : 'Avslog ledighet', `${fullName(E(l.employeeId))}: ${l.type} ${l.from}`); };
  A['leave-ok'] = (el) => { decide(S.leave.find((l) => l.id === el.dataset.id), 'Godkänd'); save(); toast('Godkänd ✓'); render(); };
  A['leave-deny'] = (el) => { decide(S.leave.find((l) => l.id === el.dataset.id), 'Avslagen'); save(); toast('Avslagen'); render(); };
  A['leave-ok-all'] = () => { const p = pendingLeave(); p.forEach((l) => decide(l, 'Godkänd')); save(); toast(`${p.length} ansökningar godkända`); render(); };
  A['new-emp'] = () => modal('Ny medarbetare', empForm() + `<div class="callout">När du sparar skapas personalposten och en onboarding-checklista med fadder. Kontobeställningar och avtal skickas automatiskt (simulerat).</div>`, `<button class="btn" data-act="close">Avbryt</button><button class="btn primary" data-act="save-new-emp">Skapa medarbetare</button>`, { wide: true });
  A['save-new-emp'] = () => {
    const f = formData(); if (!f.firstName || !f.lastName || !f.title) return toast('Fyll i namn och befattning');
    const id = 'NB' + (Math.max(...S.employees.map((e) => Number(e.id.slice(2)))) + 1);
    const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
    const e = { id, firstName: f.firstName, lastName: f.lastName, gender: f.gender, birthDate: f.birthDate, email: `${slug(f.firstName)}.${slug(f.lastName)}@nordicbuilder.example`, phone: '070-174 06 99', title: f.title, level: Number(f.level), dept: f.dept, team: null, location: f.location, managerId: f.managerId, startDate: f.startDate, employmentType: f.employmentType, workPct: Number(f.workPct), status: 'Aktiv', salary: Number(f.salary), agreement: 'Tjänstemannaavtalet', vacationDays: 25, vacationUsed: 0, vacationSaved: 0, sickDays12m: 0, emergency: { name: '–', relation: '–', phone: '–' }, skills: [], endDate: null, flightRisk: 'Låg', salaryHistory: [{ date: f.startDate, salary: Number(f.salary), change: null, reason: 'Anställning' }] };
    S.employees.push(e); reindex();
    const buddy = S.employees.find((x) => x.managerId === f.managerId && x.id !== id);
    S.onboarding.push({ id: 'OB-' + id, kind: 'Onboarding', employeeId: id, name: null, title: e.title, dept: e.dept, date: e.startDate, buddy: buddy ? buddy.id : null, tasks: ['Skicka anställningsavtal för signering', 'Beställ dator, telefon och arbetskläder', 'Skapa konton (AD, mejl, ID06)', 'Utse fadder', 'Välkomstfika och genomgång av kontor/arbetsplats', 'Säkerhetsintroduktion och skyddsutrustning', 'Introduktion till KMA-systemet', 'Genomgång av mål och förväntningar med chef', 'Uppföljningssamtal 30 dagar', 'Provanställningssamtal'].map((t, i) => ({ phase: ['Före start', 'Före start', 'Före start', 'Före start', 'Dag 1', 'Dag 1', 'Vecka 1', 'Vecka 1', 'Månad 1', 'Månad 3'][i], title: t, done: i === 0 })) });
    log('Skapade medarbetare', fullName(e)); save(); closeModal(); toast(`${fullName(e)} skapad – onboarding startad`); location.hash = '#/person/' + id;
  };
  A['edit-emp'] = (el) => { const e = E(el.dataset.id); modal('Redigera ' + esc(fullName(e)), empForm(e), `<button class="btn" data-act="close">Avbryt</button><button class="btn primary" data-act="save-emp" data-id="${e.id}">Spara</button>`, { wide: true }); };
  A['save-emp'] = (el) => {
    const e = E(el.dataset.id); const f = formData(); if (f.managerId === e.id || subtree(e.id).some((x) => x.id === f.managerId)) return toast('Ogiltig chef (cirkulär rapportering)');
    const changes = []; ['title', 'dept', 'managerId', 'location', 'employmentType', 'status'].forEach((k) => { if (f[k] !== e[k]) { changes.push(k); e[k] = f[k]; } });
    if (Number(f.level) !== e.level) { e.level = Number(f.level); changes.push('nivå'); } if (Number(f.workPct) !== e.workPct) { e.workPct = Number(f.workPct); changes.push('omfattning'); } e.endDate = f.endDate || null;
    log('Uppdaterade anställning', `${fullName(e)} (${changes.join(', ') || 'inga ändringar'})`); save(); closeModal(); toast('Sparat'); render();
  };
  A['edit-self'] = () => { const e = me(); modal('Mina uppgifter', `<div class="form-grid">${field('Mobilnummer', `<input name="phone" value="${esc(e.phone)}">`)}${field('E-post (styrs av IT)', `<input value="${esc(e.email)}" disabled>`)}${field('Närmast anhörig', `<input name="ename" value="${esc(e.emergency.name)}">`)}${field('Relation', `<input name="erel" value="${esc(e.emergency.relation)}">`)}${field('Anhörigs telefon', `<input name="ephone" value="${esc(e.emergency.phone)}">`)}</div>${field('Kompetenser (kommaseparerade)', `<input name="skills" value="${esc(e.skills.join(', '))}">`)}`, `<button class="btn" data-act="close">Avbryt</button><button class="btn primary" data-act="save-self">Spara</button>`); };
  A['save-self'] = () => { const e = me(); const f = formData(); e.phone = f.phone; e.emergency = { name: f.ename, relation: f.erel, phone: f.ephone }; e.skills = f.skills.split(',').map((s) => s.trim()).filter(Boolean); log('Uppdaterade egna uppgifter (självservice)', fullName(e)); save(); closeModal(); toast('Dina uppgifter är uppdaterade'); render(); };
  A['salary-change'] = (el) => { const e = E(el.dataset.id); modal('Lönejustering – ' + esc(fullName(e)), `<div class="form-grid">${field('Nuvarande lön', `<input value="${kr(e.salary)}" disabled>`)}${field('Ny månadslön (kr)', `<input type="number" name="salary" value="${e.salary}" step="100">`)}${field('Gäller från', `<input type="date" name="date" value="${TODAY.slice(0, 8)}01">`)}${field('Orsak', `<select name="reason">${['Befordran', 'Ändrade arbetsuppgifter', 'Marknadsjustering', 'Justering efter lönekartläggning', 'Övrigt'].map((r) => opt(r, r)).join('')}</select>`)}</div><div class="small muted">Lönespann för ${esc(levelName(e.level))}: ${kr(S.levels[e.level].min)} – ${kr(S.levels[e.level].max)}</div>`, `<button class="btn" data-act="close">Avbryt</button><button class="btn primary" data-act="save-salary" data-id="${e.id}">Spara lön</button>`); };
  A['save-salary'] = (el) => { const e = E(el.dataset.id); const f = formData(); const ns = Number(f.salary); if (!ns || ns === e.salary) return toast('Ange en ny lön'); const ch = ((ns - e.salary) / e.salary) * 100; e.salaryHistory.push({ date: f.date, salary: ns, change: Math.round(ch * 10) / 10, reason: f.reason }); e.salaryHistory.sort((a, b) => a.date.localeCompare(b.date)); e.salary = ns; log('Ändrade lön', `${fullName(e)}: ${f.reason}`); save(); closeModal(); toast('Lön uppdaterad'); render(); };
  A.offboard = (el) => { const e = E(el.dataset.id); modal('Avsluta anställning – ' + esc(fullName(e)), `<div class="form-grid">${field('Sista arbetsdag', `<input type="date" name="end" value="${addDays(TODAY, 30)}">`)}${field('Orsak', `<select name="reason">${['Egen uppsägning', 'Pension', 'Avslutad visstid', 'Arbetsbrist', 'Överenskommelse'].map((r) => opt(r, r)).join('')}</select>`)}</div><div class="callout warn">En offboarding-checklista skapas: slutlön, återlämning av utrustning, stängning av konton och exitsamtal. Personuppgifter gallras enligt rutin efter avslut.</div>`, `<button class="btn" data-act="close">Avbryt</button><button class="btn primary" data-act="save-offboard" data-id="${e.id}">Starta offboarding</button>`); };
  A['save-offboard'] = (el) => { const e = E(el.dataset.id); const f = formData(); e.endDate = f.end; e.status = 'Uppsägningstid'; S.onboarding.push({ id: 'OF-' + e.id, kind: 'Offboarding', employeeId: e.id, name: null, title: e.title, dept: e.dept, date: f.end, buddy: null, tasks: ['Bekräfta uppsägning skriftligt', 'Slutlön och semesterersättning till lön', 'Överlämningsplan för pågående projekt', 'Återlämna dator, telefon, ID06-kort', 'Stäng konton sista dagen', 'Exitsamtal', 'Utfärda tjänstgöringsintyg'].map((t, i) => ({ phase: ['Administration', 'Administration', 'Kunskapsöverföring', 'Utrustning', 'IT', 'Avslut', 'Avslut'][i], title: t, done: false })) }); log('Startade offboarding', `${fullName(e)} (${f.reason})`); save(); closeModal(); toast('Offboarding startad'); location.hash = '#/onboarding'; };
  A.payslip = (el) => { const e = E(el.dataset.id); const m = el.dataset.m; const gross = (e.salary * e.workPct) / 100 || e.salary; const tax = gross * (gross > 60000 ? 0.36 : 0.3); modal('Lönespecifikation ' + new Date(m + '-25').toLocaleDateString('sv-SE', { month: 'long', year: 'numeric' }), `<div class="small muted" style="margin-bottom:10px">${esc(fullName(e))} · ${e.id} · Utbetalning 25 ${new Date(m + '-25').toLocaleDateString('sv-SE', { month: 'long' })}</div><table><tbody><tr><td>Månadslön</td><td class="num">${kr(gross)}</td></tr><tr><td>Preliminär skatt (tabell ${gross > 60000 ? 34 : 32})</td><td class="num">−${kr(tax)}</td></tr><tr><td><b>Att utbetala</b></td><td class="num"><b>${kr(gross - tax)}</b></td></tr><tr><td class="muted">Semesterdagar kvar</td><td class="num muted">${vacationLeft(e)}</td></tr><tr><td class="muted">Tjänstepension ITP1 (arbetsgivaren betalar)</td><td class="num muted">${kr(gross * 0.045)}</td></tr></tbody></table><div class="small muted" style="margin-top:10px">Demo – förenklad beräkning.</div>`, `<button class="btn" data-act="close">Stäng</button>`); log('Visade lönespecifikation', fullName(e)); };
  A['sr-suggest'] = () => { const SR = S.salaryReview; const team = S.employees.filter((e) => e.managerId === meId() && e.level < 7); team.forEach((e) => { const r = latestRated(e.id); let p = r ? 1.4 + r.rating * 0.55 : 3.0; if (compa(e) < 0.9) p += 0.6; SR.proposals[e.id] = { pct: Math.round(p * 10) / 10, comment: '' }; }); SR.managerStatus[meId()] = 'Utkast'; log('Genererade löneförslag utifrån bedömning', `${team.length} medarbetare`); save(); toast('Förslag ifyllda – justera vid behov'); render(); };
  A['sr-submit'] = () => { const SR = S.salaryReview; const team = S.employees.filter((e) => e.managerId === meId() && e.level < 7); if (team.some((e) => !SR.proposals[e.id])) return toast('Lämna förslag för alla i teamet först'); SR.managerStatus[meId()] = 'Inskickad'; log('Skickade in löneförslag', fullName(me())); save(); toast('Skickat till HR ✓'); render(); };
  A['sr-approve'] = (el) => { S.salaryReview.managerStatus[el.dataset.id] = 'Godkänd'; log('Godkände löneförslag', fullName(E(el.dataset.id))); save(); render(); };
  A['sr-approve-all'] = () => { let n = 0; for (const [k, v] of Object.entries(S.salaryReview.managerStatus)) if (v === 'Inskickad') { S.salaryReview.managerStatus[k] = 'Godkänd'; n++; } log('Godkände alla inskickade löneförslag', n + ' chefer'); save(); toast(`${n} chefers förslag godkända`); render(); };
  A['export-sr'] = () => { const SR = S.salaryReview; download('loneoversyn-2027.csv', csv([['Anst.nr', 'Namn', 'Avdelning', 'Nuvarande lön', 'Höjning %', 'Ny lön', 'Gäller från', 'Status chef'], ...S.employees.filter((e) => SR.proposals[e.id]).map((e) => [e.id, fullName(e), deptName(e.dept), e.salary, SR.proposals[e.id].pct, Math.round(e.salary * (1 + SR.proposals[e.id].pct / 100)), SR.effective, SR.managerStatus[e.managerId]])])); log('Exporterade löneöversyn'); };
  A['export-people'] = () => { download('personalregister.csv', csv([['Anst.nr', 'Förnamn', 'Efternamn', 'Befattning', 'Avdelning', 'Ort', 'Chef', 'Anställd', 'Form', 'Omfattning', 'Status', 'E-post'], ...S.employees.map((e) => [e.id, e.firstName, e.lastName, e.title, deptName(e.dept), e.location, fullName(E(e.managerId)), e.startDate, e.employmentType, e.workPct, e.status, e.email])])); log('Exporterade personalregister'); };
  A['export-pay'] = () => { const list = scope(); download('lonelista.csv', csv([['Anst.nr', 'Namn', 'Avdelning', 'Befattning', 'Nivå', 'Månadslön', 'Omfattning'], ...list.map((e) => [e.id, fullName(e), deptName(e.dept), e.title, e.level, e.salary, e.workPct])])); log('Exporterade lönelista', `${list.length} rader`); };
  A['export-equity'] = () => { const g = {}; S.employees.forEach((e) => { (g[e.title] = g[e.title] || []).push(e); }); download('lonekartlaggning-2026.csv', csv([['Befattning', 'Nivå', 'Antal K', 'Antal M', 'Snitt K', 'Snitt M', 'Gap %'], ...Object.entries(g).map(([t, es]) => { const k = es.filter((e) => e.gender === 'K').map((e) => e.salary), m = es.filter((e) => e.gender === 'M').map((e) => e.salary); return [t, es[0].level, k.length, m.length, Math.round(avg(k)), Math.round(avg(m)), k.length && m.length ? (((avg(m) - avg(k)) / avg(m)) * 100).toFixed(1) : '']; })])); log('Exporterade lönekartläggning'); };
  A['new-req'] = () => modal('Ny tjänst', `<div class="form-grid">${field('Titel', `<input name="title">`)}${field('Avdelning', `<select name="dept">${S.depts.map((d) => opt(d.id, d.name)).join('')}</select>`)}${field('Ort', `<select name="location">${['Stockholm', 'Göteborg', 'Malmö', 'Uppsala', 'Umeå'].map((l) => opt(l, l)).join('')}</select>`)}</div>`, `<button class="btn" data-act="close">Avbryt</button><button class="btn primary" data-act="save-req">Publicera</button>`);
  A['save-req'] = () => { const f = formData(); if (!f.title) return toast('Ange titel'); S.recruitment.unshift({ id: 'R' + Date.now(), title: f.title, dept: f.dept, location: f.location, opened: TODAY, stages: { Ansökt: 0, Screening: 0, Intervju: 0, Erbjudande: 0, Anställd: 0 } }); log('Publicerade tjänst', f.title); save(); closeModal(); render(); };
  A['req-move'] = (el) => { const ST = ['Ansökt', 'Screening', 'Intervju', 'Erbjudande', 'Anställd']; const r = S.recruitment.find((x) => x.id === el.dataset.id); const i = Number(el.dataset.i); if (r.stages[ST[i]] < 1) return; r.stages[ST[i]]--; r.stages[ST[i + 1]]++; log('Flyttade kandidat', `${r.title}: ${ST[i]} → ${ST[i + 1]}`); save(); render(); };

  const CH = {};
  CH['sr-pct'] = (el) => { const SR = S.salaryReview; const v = parseFloat(el.value.replace(',', '.')); if (isNaN(v)) delete SR.proposals[el.dataset.id]; else SR.proposals[el.dataset.id] = { pct: v, comment: '' }; const m = E(el.dataset.id).managerId; if (role === 'manager' || !SR.managerStatus[m] || SR.managerStatus[m] === 'Ej påbörjad') SR.managerStatus[m] = 'Utkast'; save(); render(); };
  CH.task = (el) => { const o = S.onboarding.find((x) => x.id === el.dataset.id); const t = o.tasks[Number(el.dataset.i)]; t.done = el.checked; el.closest('.check').classList.toggle('done', t.done); log(t.done ? 'Bockade av uppgift' : 'Återöppnade uppgift', `${o.name || fullName(E(o.employeeId))}: ${t.title}`); save(); const det = el.closest('details'); render(); if (det) { const all = document.querySelectorAll('details'); all.forEach((d) => { if (d.innerHTML.includes(`data-id="${o.id}"`)) d.open = true; }); } };
  CH.upload = (el) => { const e = E(el.dataset.id); const file = el.files[0]; if (!file) return; e.docs = e.docs || []; e.docs.unshift({ name: file.name, date: TODAY, cat: 'Uppladdad', size: Math.max(1, Math.round(file.size / 1024)) + ' kB' }); log('Laddade upp dokument', `${fullName(e)}: ${file.name}`); save(); toast('Dokument tillagt'); render(); };

  function setRole(r) { role = r; localStorage.setItem(KEY + '-role', r); const s = $('#roleSel'); if (s) s.value = r; log('Bytte roll (demo)', ROLES[r].label); toast(`Visar systemet som ${ROLES[r].label}: ${fullName(me())}`); if (location.hash.startsWith('#/person/') && !location.hash.includes(meId())) location.hash = '#/'; render(); }

  function bind() {
    document.addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-act]'); if (!el) return;
      if (el.tagName === 'A' && el.getAttribute('href') && !el.dataset.act) return;
      if (ev.target.closest('a[href]') && ev.target.closest('a[href]') !== el && el.dataset.act === 'goto') return;
      const fn = A[el.dataset.act]; if (fn) { if (el.dataset.act !== 'modal-bg') ev.preventDefault(); fn(el, ev); }
    });
    document.addEventListener('change', (ev) => { const el = ev.target.closest('[data-change]'); if (el && CH[el.dataset.change]) CH[el.dataset.change](el); });
    document.addEventListener('input', (ev) => {
      const el = ev.target;
      if (el.dataset.filter) { ui.personal[el.dataset.filter] = el.type === 'checkbox' ? el.checked : el.value; $('#ptable').innerHTML = peopleTable(); }
      if (el.dataset.rfilter) { ui.revFilter[el.dataset.rfilter] = el.value; const pos = el.selectionStart; render(); const n = document.querySelector(`[data-rfilter="${el.dataset.rfilter}"]`); if (n) { n.focus(); if (n.setSelectionRange && pos != null) try { n.setSelectionRange(pos, pos); } catch (e) { /* select */ } } }
    });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { closeModal(); $('#gresults').classList.remove('open'); } if (ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { ev.preventDefault(); $('#gsearch').focus(); } });
    $('#roleSel').addEventListener('change', (ev) => setRole(ev.target.value));
    // global sök
    const gs = $('#gsearch'), gr = $('#gresults');
    gs.addEventListener('input', () => {
      const q = gs.value.toLowerCase().trim(); if (!q) { gr.classList.remove('open'); return; }
      const hits = S.employees.filter((e) => `${fullName(e)} ${e.title} ${deptName(e.dept)} ${e.location}`.toLowerCase().includes(q)).slice(0, 8);
      gr.innerHTML = hits.length ? hits.map((e) => `<a href="#/person/${e.id}">${avatar(e, 'xs')}<span><b>${esc(fullName(e))}</b> <span class="muted small">${esc(e.title)} · ${esc(deptName(e.dept))}</span></span></a>`).join('') : '<div class="empty small">Inga träffar</div>';
      gr.classList.add('open');
    });
    gs.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { const a = gr.querySelector('a'); if (a) { location.hash = a.getAttribute('href'); gs.value = ''; gr.classList.remove('open'); gs.blur(); } } });
    document.addEventListener('click', (ev) => { if (!ev.target.closest('.search')) gr.classList.remove('open'); else if (ev.target.closest('#gresults a')) { gs.value = ''; gr.classList.remove('open'); } });
    // tooltip
    const tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip);
    document.addEventListener('mousemove', (ev) => { const t = ev.target.closest && ev.target.closest('[data-tip]'); if (!t) { tip.style.display = 'none'; return; } tip.innerHTML = t.getAttribute('data-tip'); tip.style.display = 'block'; const x = Math.min(ev.clientX + 14, innerWidth - tip.offsetWidth - 8); const y = ev.clientY + 16 + tip.offsetHeight > innerHeight ? ev.clientY - tip.offsetHeight - 10 : ev.clientY + 16; tip.style.left = x + 'px'; tip.style.top = y + 'px'; });
    window.addEventListener('hashchange', render);
  }

  shell(); bind(); render();
})();
