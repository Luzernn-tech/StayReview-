/* StayReview — Admin panel (/admin).
   Sections: Overview, Payments, Certifications, Reports, Briefs & slots, Reviewers, Support, Settings.
   All data comes from SR.Admin / SR.Api in core.js. BACKEND SWAP POINT: those become server calls guarded by
   an admin role; this file does not change. */
(function () {
  "use strict";
  const { Api, Admin, Payments, CERT_CONFIG, Opportunities } = window.SR;
  const SR = window.SR;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "$" + Number(n || 0).toFixed(2);
  const VIEWS = [["overview", "Overview"], ["activity", "Activity"], ["payments", "Payments"], ["certifications", "Certifications"], ["reports", "Reports"], ["payouts", "Payouts"], ["briefs", "Briefs & slots"], ["reviewers", "Reviewers"], ["support", "Support"], ["settings", "Settings"], ["countries", "Countries"], ["malawi", "Malawi"]];
  const CATEGORIES = [["interiors", "Luxury Interiors"], ["experience", "Guest Experience"], ["culinary", "Culinary & Lounges"], ["wellness", "Wellness & Spa"], ["digital", "Digital & Research"]];

  const state = {
    admin: null, all: [], taken: {}, view: "overview", q: "",
    sel: {}, filter: { ovrange: "14d", activity: "all", actwin: "24h", payments: "waiting", certifications: "all", reports: "review", payouts: "pending", support: "open" }, wd: [],
    notes: {}, reqOpen: null, editing: null, updatedAt: null, busy: false
  };
  let toastTimer = null;

  /* ---------- helpers ---------- */
  function toast(msg) {
    const t = $("toastNotification"); $("toastMessage").textContent = msg;
    t.classList.remove("opacity-0", "translate-y-3"); t.classList.add("opacity-100", "translate-y-0");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.classList.add("opacity-0", "translate-y-3"); t.classList.remove("opacity-100", "translate-y-0"); }, 3200);
  }
  const mins = (iso) => iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000)) : 0;
  function ago(iso) {
    if (!iso) return "";
    const m = mins(iso);
    if (m < 1) return "just now"; if (m < 60) return m + " min ago";
    const h = Math.floor(m / 60); if (h < 24) return h + " h ago";
    const d = Math.floor(h / 24); return d + (d === 1 ? " day ago" : " days ago");
  }
  function short(iso) {
    const m = mins(iso); if (m < 60) return m + " min"; const h = Math.floor(m / 60); if (h < 24) return h + " h"; const d = Math.floor(h / 24); return d + (d === 1 ? " day" : " days");
  }
  const clock = (iso) => { try { return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } };
  const dayTime = (iso) => { try { const d = new Date(iso); return (isToday(iso) ? "today " : d.toLocaleDateString([], { day: "numeric", month: "short" }) + " ") + clock(iso); } catch (e) { return ""; } };
  const isToday = (iso) => { if (!iso) return false; const d = new Date(iso), n = new Date(); return d.toDateString() === n.toDateString(); };
  const words = (t) => (String(t || "").trim().match(/\S+/g) || []).length;
  const first = (name) => String(name || "").split(" ")[0];
  const brief = (id) => (window.SR_BRIEFS || []).find(b => b.id === Number(id));
  const chip = (txt, kind) => `<span class="chip chip-${kind}">${esc(txt)}</span>`;
  const waitChip = (iso) => { const m = mins(iso); if (m >= 60) return chip(short(iso) + " · late", "red"); return chip(m + " min" + (m > 10 ? " · late" : ""), m > 10 ? "red" : m >= 5 ? "amber" : "green"); };
  const match = (q, ...fields) => !q || fields.some(f => String(f || "").toLowerCase().includes(q));

  /* ---------- data ---------- */
  async function load() {
    const all = await Admin.all();
    const taken = await Api.slotsTaken();
    state.all = all.map(({ user, data }) => ({
      user, data, cert: data.cert || null,
      res: Object.entries(data.reservations || {}).map(([id, r]) => ({ id: Number(id), r })),
      tickets: data.tickets || [], cap: Opportunities.capacity(data)
    }));
    try { state.wd = await Admin.withdrawals(); } catch (e) { state.wd = []; }
    state.taken = taken; state.updatedAt = new Date();
    $("liveText").textContent = "Live · updated " + clock(state.updatedAt.toISOString());
  }

  function lists() {
    const P = state.all, waiting = [], verified = [], notFound = [], reports = [], tickets = [];
    P.forEach(p => {
      const c = p.cert;
      if (c && c.payment && c.status === "pending_review") waiting.push(p);
      if (c && c.payment && c.payment.status === "verified") verified.push(p);
      if (c && c.lastNotFound && !c.payment && c.status === "in_progress") notFound.push(p);
      p.res.forEach(x => { if (x.r.report) reports.push({ p, id: x.id, r: x.r }); });
      p.tickets.forEach(t => tickets.push({ p, t }));
    });
    waiting.sort((a, b) => new Date(a.cert.submittedAt) - new Date(b.cert.submittedAt));
    verified.sort((a, b) => new Date(b.cert.payment.verifiedAt) - new Date(a.cert.payment.verifiedAt));
    reports.sort((a, b) => new Date(b.r.report.submittedAt) - new Date(a.r.report.submittedAt));
    tickets.sort((a, b) => new Date(b.t.createdAt) - new Date(a.t.createdAt));
    const openT = tickets.filter(x => x.t.status !== "answered");
    return {
      waiting, verified, verifiedToday: verified.filter(p => isToday(p.cert.payment.verifiedAt)), notFound,
      toReview: reports.filter(x => x.r.status === "submitted").reverse(),
      approved: reports.filter(x => x.r.status === "approved"),
      changes: reports.filter(x => x.r.status === "rejected"),
      wdPending: state.wd.filter(w => w.status === "pending"), wdPaid: state.wd.filter(w => w.status === "paid"), wdRejected: state.wd.filter(w => w.status === "rejected"),
      tickets, openT, answered: tickets.filter(x => x.t.status === "answered")
    };
  }
  const repKey = (p, id) => p.user.id + "|" + id;
  const rewardOf = (x) => x.r.reward != null ? x.r.reward : ((brief(x.id) || {}).reward || 0);
  const repTitle = (x) => x.r.title || (brief(x.id) || {}).title || "Brief " + x.id;
  const repCode = (x) => x.r.code || (brief(x.id) || {}).code || "";

  /* ---------- shell ---------- */
  function renderNav(L) {
    const counts = { activity: state.all.filter(p => p.user.createdAt && Date.now() - new Date(p.user.createdAt).getTime() <= 864e5).length, payments: L.waiting.length, reports: L.toReview.length, payouts: L.wdPending.length, support: L.openT.length };
    $("nav").innerHTML = VIEWS.map(([id, label]) => {
      const n = counts[id];
      return `<a href="#${id}" ${state.view === id ? 'aria-current="page"' : ""}>${esc(label)}${n ? `<span class="adm-count">${n}</span>` : ""}</a>`;
    }).join("");
    const placeholders = { overview: "Search…", activity: "Search people by name or email…", payments: "Search applicants or references…", certifications: "Search certifications…", reports: "Search reports by reviewer or brief…", payouts: "Search payouts by reviewer…", briefs: "Search briefs…", reviewers: "Search reviewers…", support: "Search requests…", settings: "Search…", countries: "Search…", malawi: "Search…" };
    $("q").placeholder = placeholders[state.view] || "Search…";
    $("q").disabled = state.view === "overview" || state.view === "settings";
  }
  function head(eyebrow, title, sub, right) {
    return `<div class="adm-between"><div><div class="adm-eyebrow">${esc(eyebrow)}</div><h1 class="adm-h1">${esc(title)}</h1>${sub ? `<p class="adm-sub">${sub}</p>` : ""}</div>${right || ""}</div>`;
  }
  const pills = (kind, items) => `<div class="adm-pills">${items.map(([k, label, n]) => `<button type="button" class="adm-pill ${state.filter[kind] === k ? "on" : ""}" data-act="filter" data-kind="${kind}" data-val="${k}">${esc(label)}${n != null ? " " + n : ""}</button>`).join("")}</div>`;
  const empty = (msg) => `<div class="empty">${msg}</div>`;

  function render() {
    const L = lists();
    renderNav(L);
    const fn = { overview, activity, payments, certifications, reports, payouts, briefs, reviewers, support, settings, countries, malawi }[state.view] || overview;
    $("view").innerHTML = fn(L);
    if (state.view === "overview") hydrateCharts();
  }


  /* ---------- ANALYTICS: charts for the overview (inline SVG, no libraries) ---------- */
  const CC = { gold: "#E0A93B", green: "#4CC38A", blue: "#6FA8E8" };
  const charts = {};
  const RANGES = { "24h": "last 24 hours", "14d": "last 14 days", "30d": "last 30 days" };
  const msOf = (iso) => { const t = iso ? new Date(iso).getTime() : NaN; return isNaN(t) ? null : t; };
  function makeBuckets(range) {
    const out = [], now = new Date();
    if (range === "24h") {
      const end = new Date(now); end.setMinutes(0, 0, 0); end.setHours(end.getHours() + 1);
      for (let i = 24; i > 0; i--) { const e = end.getTime() - (i - 1) * 36e5, st = e - 36e5, d = new Date(st); out.push({ s: st, e, label: d.toLocaleTimeString([], { hour: "numeric" }), full: d.toLocaleString([], { month: "short", day: "numeric", hour: "numeric" }) }); }
    } else {
      const n = range === "30d" ? 30 : 14, end = new Date(now); end.setHours(24, 0, 0, 0);
      for (let i = n; i > 0; i--) { const e = new Date(end); e.setDate(e.getDate() - (i - 1)); const st = new Date(e); st.setDate(st.getDate() - 1); out.push({ s: st.getTime(), e: e.getTime(), label: st.toLocaleDateString([], { month: "short", day: "numeric" }), full: st.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) }); }
    }
    return out;
  }
  const bucketSum = (items, B) => B.map(b => items.reduce((t, it) => t + (it.t >= b.s && it.t < b.e ? it.v : 0), 0));
  const sumArr = (a) => a.reduce((t, x) => t + x, 0);
  function niceMax(m) { if (m <= 4) return 4; const p = Math.pow(10, Math.floor(Math.log10(m))), f = m / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  const fmtVal = (kind, v) => kind === "$" ? money(v) : String(Math.round(v));
  const fmtTick = (kind, v) => { const r = v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + "K" : String(Math.round(v * 10) / 10); return kind === "$" ? "$" + r : r; };

  function spark(vals, color) {
    const max = Math.max(1, ...vals), n = vals.length, pts = vals.map((v, i) => [n === 1 ? 50 : (i / (n - 1)) * 100, 30 - (v / max) * 26]);
    const ly = pts[pts.length - 1][1];
    return `<div class="spark"><svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="M${pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" L")} L100,34 L0,34 Z" fill="${color}" fill-opacity=".1"/><path d="M${pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" L")}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg><i class="spark-dot" style="top:calc(${(ly / 34 * 100).toFixed(1)}% - 4px);background:${color}"></i></div>`;
  }
  function kpi(label, cur, prev, color, vals, rangeLabel, kind) {
    let d = "", cls = "flat";
    if (prev === 0 && cur > 0) { d = "New activity"; cls = "up"; }
    else if (prev > 0) { const pc = Math.round((cur - prev) / prev * 100); if (pc > 0) { d = "▲ " + pc + "% vs previous"; cls = "up"; } else if (pc < 0) { d = "▼ " + Math.abs(pc) + "% vs previous"; cls = "down"; } else d = "No change vs previous"; }
    else d = "No activity yet";
    return `<div class="adm-stat kpi"><div class="adm-kicker" style="color:#9AA59D">${esc(label)}</div><div class="n">${kind === "$" ? money(cur) : cur}</div><div class="kpi-d ${cls}">${d}</div>${spark(vals, color)}</div>`;
  }
  function tableView(B, series, kind) {
    return `<details class="chart-table"><summary>View as table</summary><div class="ct-wrap"><table><thead><tr><th>${state.filter.ovrange === "24h" ? "Hour" : "Day"}</th>${series.map(x => `<th>${esc(x.name)}</th>`).join("")}</tr></thead><tbody>${B.map((b, i) => `<tr><td>${esc(b.full)}</td>${series.map(x => `<td>${esc(fmtVal(kind, x.v[i]))}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
  }
  function chartCard(id, title, sub, type, B, series, kind) {
    charts[id] = { type, B, series, kind };
    const legend = series.length > 1 ? `<div class="legend">${series.map(x => `<span><i style="background:${x.color}"></i>${esc(x.name)}</span>`).join("")}</div>` : "";
    return `<div class="adm-card chart-card"><div class="adm-between" style="align-items:flex-start;gap:10px"><div><h2 class="adm-h2">${esc(title)}</h2><div class="adm-muted" style="font-size:12px;margin-top:2px">${esc(sub)}</div></div>${legend}</div><div class="chart" data-cid="${id}" role="img" aria-label="${esc(title + ", " + sub + ". " + series.map(x => x.name + " total " + fmtVal(kind, sumArr(x.v))).join(", "))}"></div>${tableView(B, series, kind)}</div>`;
  }
  function colPath(x, y, w, h) { const r = Math.min(4, w / 2, h); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; }
  function drawChart(el) {
    const sp = charts[el.dataset.cid]; if (!sp) return;
    const w = Math.max(240, el.clientWidth || 320), h = 224, L = 40, R = 12, T = 12, Bm = 28, pw = w - L - R, ph = h - T - Bm, n = sp.B.length;
    const max = niceMax(Math.max(1, ...sp.series.map(x => Math.max(...x.v)))), y = (v) => T + ph - (v / max) * ph;
    let g = "";
    for (let i = 0; i <= 4; i++) { const v = max / 4 * i, yy = y(v); g += `<line x1="${L}" x2="${w - R}" y1="${yy}" y2="${yy}" stroke="#EAE5D8" stroke-width="1"/><text x="${L - 8}" y="${yy + 4}" text-anchor="end" font-size="11" fill="#6B7068">${fmtTick(sp.kind, v)}</text>`; }
    const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(pw / 62))));
    const gx = (i) => sp.type === "line" ? L + (n === 1 ? pw / 2 : i * pw / (n - 1)) : L + (pw / n) * (i + .5);
    for (let i = 0; i < n; i += step) g += `<text x="${gx(i)}" y="${h - 8}" text-anchor="middle" font-size="11" fill="#6B7068">${esc(sp.B[i].label)}</text>`;
    let marks = "";
    if (sp.type === "line") {
      sp.series.forEach(x => {
        const pts = x.v.map((v, i) => [gx(i), y(v)]), d = "M" + pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" L");
        marks += `<path d="${d} L${pts[n - 1][0]},${T + ph} L${pts[0][0]},${T + ph}Z" fill="${x.color}" fill-opacity=".1"/><path d="${d}" fill="none" stroke="${x.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
      });
      sp.series.forEach(x => { marks += `<circle cx="${gx(n - 1)}" cy="${y(x.v[n - 1])}" r="4" fill="${x.color}" stroke="#141816" stroke-width="2"/>`; });
    } else {
      const gw = pw / n, k = sp.series.length, bw = Math.max(3, Math.min(18, (gw - 6) / k - 2));
      sp.series.forEach((x, si) => x.v.forEach((v, i) => { const bh = (v / max) * ph; if (bh <= 0) return; const bx = gx(i) - (k * bw + (k - 1) * 2) / 2 + si * (bw + 2); marks += `<path d="${colPath(bx, y(v), bw, bh)}" fill="${x.color}"/>`; }));
    }
    el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${g}${marks}<g class="hv" style="display:none"><line class="hl" y1="${T}" y2="${T + ph}" stroke="#9A9F96" stroke-width="1"/>${sp.series.map(() => '<circle r="5" stroke="#141816" stroke-width="2"/>').join("")}</g><rect class="hit" x="${L}" y="${T}" width="${pw}" height="${ph}" fill="transparent"/></svg><div class="tip" style="display:none"></div>`;
    const svg = el.querySelector("svg"), hv = svg.querySelector(".hv"), hl = svg.querySelector(".hl"), dots = hv.querySelectorAll("circle"), tip = el.querySelector(".tip");
    const move = (e) => {
      const r = svg.getBoundingClientRect(), px = e.clientX - r.left - L;
      let i = sp.type === "line" ? Math.round(px / pw * (n - 1)) : Math.floor(px / (pw / n)); i = Math.max(0, Math.min(n - 1, i));
      const x = gx(i); hv.style.display = ""; hl.setAttribute("x1", x); hl.setAttribute("x2", x);
      dots.forEach((c, si) => { c.setAttribute("cx", x); c.setAttribute("cy", y(sp.series[si].v[i])); c.setAttribute("fill", sp.series[si].color); c.style.display = sp.type === "line" ? "" : "none"; });
      tip.innerHTML = `<b>${esc(sp.B[i].full)}</b>` + sp.series.map(s2 => `<div><i style="background:${s2.color}"></i>${esc(s2.name)} <strong>${esc(fmtVal(sp.kind, s2.v[i]))}</strong></div>`).join("");
      tip.style.display = "block"; const tw = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(w - tw, x + 12 + tw > w ? x - tw - 12 : x + 12)) + "px"; tip.style.top = "8px";
    };
    const out = () => { hv.style.display = "none"; tip.style.display = "none"; };
    svg.addEventListener("pointermove", move); svg.addEventListener("pointerdown", move); svg.addEventListener("pointerleave", out);
  }
  function hydrateCharts() { document.querySelectorAll(".chart[data-cid]").forEach(drawChart); }
  let rzT = null; window.addEventListener("resize", () => { clearTimeout(rzT); rzT = setTimeout(() => { if (state.view === "overview") hydrateCharts(); }, 150); });

  function analytics(L) {
    const range = state.filter.ovrange || "14d", B = makeBuckets(range), span = B[B.length - 1].e - B[0].s, start = B[0].s;
    const users = state.all.filter(p => !p.user.isAdmin), tm = (arr) => arr.filter(t => t.t != null);
    const T = {
      joined: tm(users.map(p => ({ t: msOf(p.user.createdAt), v: 1 }))),
      cert: tm(users.filter(p => p.cert && p.cert.status === "certified").map(p => ({ t: msOf(p.cert.issuedAt || p.cert.decidedAt), v: 1 }))),
      res: tm([].concat(...users.map(p => p.res.map(x => ({ t: msOf(x.r.createdAt), v: 1 }))))),
      rep: tm([].concat(...users.map(p => p.res.filter(x => x.r.report).map(x => ({ t: msOf(x.r.report.submittedAt), v: 1 }))))),
      appr: tm([].concat(...users.map(p => p.res.filter(x => x.r.status === "approved").map(x => ({ t: msOf(x.r.reviewedAt), v: 1 }))))),
      fee: tm(users.filter(p => p.cert && p.cert.payment && p.cert.payment.verifiedAt).map(p => ({ t: msOf(p.cert.payment.verifiedAt), v: Number(p.cert.payment.amount != null ? p.cert.payment.amount : CERT_CONFIG.price) || 0 }))),
      reward: tm([].concat(...users.map(p => p.res.filter(x => x.r.status === "approved").map(x => ({ t: msOf(x.r.reviewedAt), v: Number(x.r.reward) || 0 })))))
    };
    const per = (a) => bucketSum(a, B), prevSum = (a) => a.reduce((t, it) => t + (it.t >= start - span && it.t < start ? it.v : 0), 0);
    const V = { joined: per(T.joined), cert: per(T.cert), res: per(T.res), rep: per(T.rep), appr: per(T.appr), fee: per(T.fee), reward: per(T.reward) };
    const stages = users.map(stageOf), N = users.length;
    const FN = [["Joined", N], ["Applied", stages.filter(s => s >= 1).length], ["Paid", stages.filter(s => s >= 2).length], ["Certified", stages.filter(s => s >= 3).length], ["Reserved", stages.filter(s => s >= 4).length], ["Reported", stages.filter(s => s >= 5).length], ["Approved", stages.filter(s => s >= 6).length]];
    const ramp = ["#C4E2D3", "#A5D3BC", "#83C2A3", "#5FAE88", "#3D9A71", "#2A855F", "#1B6E4E"];
    let worst = null; for (let i = 1; i < FN.length; i++) { const lost = FN[i - 1][1] - FN[i][1]; if (lost > 0 && (!worst || lost > worst.lost)) worst = { lost, a: FN[i - 1][0], b: FN[i][0] }; }
    const funnel = `<div class="adm-card"><h2 class="adm-h2">Where people get to</h2><div class="adm-muted" style="font-size:12px;margin-top:2px">All ${N} accounts, by furthest step reached</div><div class="funnel" role="img" aria-label="Funnel: ${FN.map(f => f[0] + " " + f[1]).join(", ")}">${FN.map((f, i) => `<div class="fn-row" title="${esc(f[0])}: ${f[1]} of ${N} (${N ? Math.round(f[1] / N * 100) : 0}%)"><span class="fn-l">${f[0]}</span><span class="fn-t"><i style="width:${N ? Math.max(f[1] ? 2 : 0, f[1] / N * 100).toFixed(1) : 0}%;background:${ramp[i]}"></i></span><span class="fn-v">${f[1]}</span></div>`).join("")}</div>${worst ? `<div class="fn-note"><b>Biggest drop-off:</b> ${esc(worst.a)} → ${esc(worst.b)}, ${worst.lost} ${worst.lost === 1 ? "person" : "people"}. <a href="#activity" style="color:#98C46E;font-weight:600">See who →</a></div>` : ""}</div>`;
    const money3 = [["Fees collected", sumArr(V.fee)], ["Rewards approved", sumArr(V.reward)], ["Payouts waiting", L.wdPending.reduce((t, w) => t + Number(w.amount || 0), 0)]];
    return `<div class="adm-between" style="align-items:center;gap:10px"><div><div class="adm-eyebrow">Analytics</div><h2 class="adm-h2" style="margin-top:2px">Performance · ${RANGES[range]}</h2></div><div class="adm-pills" style="margin:0">${Object.keys(RANGES).map(k => `<button type="button" class="adm-pill ${range === k ? "on" : ""}" data-act="filter" data-kind="ovrange" data-val="${k}">${k === "24h" ? "24 hours" : k === "14d" ? "14 days" : "30 days"}</button>`).join("")}</div></div>
      <div class="adm-stats">${kpi("Joined", sumArr(V.joined), prevSum(T.joined), CC.gold, V.joined)}${kpi("Certified", sumArr(V.cert), prevSum(T.cert), CC.green, V.cert)}${kpi("Reservations", sumArr(V.res), prevSum(T.res), CC.blue, V.res)}${kpi("Reports submitted", sumArr(V.rep), prevSum(T.rep), CC.gold, V.rep)}</div>
      <div class="adm-split"><div style="flex:2 1 460px;min-width:0">${chartCard("growth", "Sign-ups and certifications", RANGES[range] + ", per " + (range === "24h" ? "hour" : "day"), "line", B, [{ name: "Joined", color: CC.gold, v: V.joined }, { name: "Certified", color: CC.green, v: V.cert }], "n")}</div><div style="flex:1 1 300px;min-width:0">${funnel}</div></div>
      <div class="adm-split"><div style="flex:1 1 360px;min-width:0">${chartCard("reports", "Reports", RANGES[range] + ", per " + (range === "24h" ? "hour" : "day"), "cols", B, [{ name: "Submitted", color: CC.blue, v: V.rep }, { name: "Approved", color: CC.green, v: V.appr }], "n")}</div><div style="flex:1 1 360px;min-width:0">${chartCard("fees", "Certificate fees collected", RANGES[range] + ", verified payments", "cols", B, [{ name: "Fees collected", color: CC.gold, v: V.fee }], "$")}</div></div>
      <div class="adm-stats" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">${money3.map(m => `<div class="adm-stat"><div class="adm-kicker" style="color:#9AA59D">${m[0]}</div><div class="n">${money(m[1])}</div><div class="adm-muted" style="margin-top:2px">${m[0] === "Payouts waiting" ? "Pending withdrawals" : RANGES[range]}</div></div>`).join("")}</div>`;
  }

  /* ---------- COUNTRIES: Chariow link + fee per country ---------- */
  const CTRY = { rows: null, err: "" };
  const CC_ORDER = ["UG", "TZ", "KE", "GH"];
  async function loadCountries() { try { const r = await SR.sb.from("settings").select("value").eq("key", "countries").maybeSingle(); CTRY.rows = (r.data && r.data.value) || {}; } catch (e) { CTRY.rows = {}; } if (state.view === "countries") render(); }
  function countries() {
    if (!CTRY.rows) { loadCountries(); return `${head("Countries", "Countries")}<div class="adm-card adm-muted">Loading…</div>`; }
    const dn = (() => { try { return new Intl.DisplayNames(["en"], { type: "region" }); } catch (e) { return null; } })();
    const codes = CC_ORDER.concat(Object.keys(CTRY.rows).filter(k => CC_ORDER.indexOf(k) < 0));
    const card = (k) => { const v = CTRY.rows[k] || {}; return `<div class="adm-card adm-stack" style="gap:12px" data-cc="${k}"><div class="adm-between"><h2 class="adm-h2">${esc((dn && dn.of(k)) || k)} <span class="adm-muted" style="font-weight:500">${k}</span></h2><span class="chip ${v.link ? "chip-green" : "chip-amber"}">${v.link ? "Live" : "No link yet"}</span></div>
      <div><label class="alabel">Chariow checkout link</label><input class="afield" data-f="link" value="${esc(v.link || "")}" placeholder="https://…mychariow.shop/…" /></div>
      <div class="arow"><div><label class="alabel">Currency</label><input class="afield" data-f="currency" value="${esc(v.currency || "")}" placeholder="UGX" maxlength="3" /></div><div><label class="alabel">Fee (local)</label><input class="afield" data-f="fee" inputmode="decimal" value="${esc(v.fee || "")}" /></div><div><label class="alabel">Units per 1 USD</label><input class="afield" data-f="rate" inputmode="decimal" value="${esc(v.rate || "")}" /></div></div></div>`; };
    return `${head("Countries", "Countries", "Each country's Chariow link, local fee and exchange rate. Saved changes apply on the next page load. Malawi is managed in the Malawi desk.")}
      <div class="adm-stack" style="gap:14px;max-width:720px">${codes.map(card).join("")}
        <div class="adm-card adm-stack" style="gap:10px"><h2 class="adm-h2">Add a country</h2><div class="arow"><div><label class="alabel">Code</label><input class="afield" id="ccNew" maxlength="2" placeholder="NG" /></div><div class="adm-muted" style="align-self:end;font-size:12px">Two-letter code. Then fill in its card and save.</div></div><div><button type="button" class="abtn" data-act="cc-add">Add</button></div></div>
        <div class="err" id="ccErr">${esc(CTRY.err)}</div>
        <div class="adm-actions"><button type="button" class="abtn pri" data-act="cc-save">Save countries</button></div></div>`;
  }
  async function saveCountries() {
    const out = {}; let bad = "";
    document.querySelectorAll("[data-cc]").forEach(el => {
      const k = el.dataset.cc, g = (f) => el.querySelector('[data-f="' + f + '"]').value.trim();
      const link = g("link"), cur = g("currency").toUpperCase(), fee = parseFloat(g("fee")), rate = parseFloat(g("rate"));
      if (link && !/^https:\/\/\S+\.\S+/.test(link)) bad = k + ": the link must start with https://";
      if (!/^[A-Z]{3}$/.test(cur) || !(fee > 0) || !(rate > 0)) bad = bad || (k + ": enter a 3-letter currency, a fee and a rate");
      out[k] = { link, currency: cur, fee, rate };
    });
    if (bad) { CTRY.err = bad; render(); return; }
    const r = await SR.sb.from("settings").upsert({ key: "countries", value: out });
    if (r.error) { CTRY.err = r.error.message; render(); return; }
    CTRY.rows = out; CTRY.err = ""; render(); toast("Countries saved");
  }

  /* ---------- MALAWI (separate desk page) ---------- */
  function malawi() {
    return `${head("Malawi", "Malawi desk")}
      <div class="adm-card"><p class="adm-muted" style="margin:0 0 14px">Airtel Money payments from Malawi, verified by the Certificate Issuance Officer. You can also confirm payments, change the fee and rate, and give or remove desk access there.</p><a class="btn-primary px-5 py-3 rounded-xl text-xs font-semibold" href="/mw-admin" style="display:inline-block;text-decoration:none">Open the Malawi desk →</a></div>`;
  }

  /* ---------- OVERVIEW ---------- */
  function overview(L) {
    const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();
    const oldest = L.waiting[0];
    const certified = state.all.filter(p => p.cert && p.cert.status === "certified");
    const issuedToday = certified.filter(p => isToday(p.cert.issuedAt)).length;
    const rewardsDue = L.toReview.reduce((t, x) => t + rewardOf(x), 0);
    const oldT = L.openT.filter(x => mins(x.t.createdAt) > 1440).length;
    const stat = (k, n, sub) => `<div class="adm-stat"><div class="adm-kicker" style="color:#9AA59D">${k}</div><div class="n">${n}</div><div class="adm-muted" style="margin-top:2px">${sub}</div></div>`;

    const items = [];
    L.waiting.forEach(p => items.push({ chip: waitChip(p.cert.submittedAt), t: p.user.name, s: `Payment · ${p.cert.payment.ref} · ${money(p.cert.payment.amount)}`, btn: "Verify", go: ["payments", p.user.id] }));
    L.toReview.forEach(x => items.push({ chip: chip("Report", "mute"), t: repTitle(x), s: `${repCode(x)} · ${first(x.p.user.name)} · ${money(rewardOf(x))}`, btn: "Review", go: ["reports", repKey(x.p, x.id)] }));
    L.wdPending.forEach(w => items.push({ chip: chip("Payout", "amber"), t: w.user.name, s: `Withdrawal · ${money(w.amount)} · waiting ${short(w.created_at)}`, btn: "Pay", go: ["payouts", String(w.id)] }));
    L.openT.forEach(x => items.push({ chip: chip("Ticket", "mute"), t: x.t.topic, s: `${first(x.p.user.name)} · waiting ${short(x.t.createdAt)}`, btn: "Reply", go: ["support", x.p.user.id + "|" + x.t.id] }));

    const active = Opportunities.active(state.taken);
    const filling = active.map(b => ({ b, n: state.taken[b.id] || 0 })).filter(x => x.n > 0).sort((a, b) => b.n / b.b.slots - a.n / a.b.slots).slice(0, 4);
    const queue = window.SR_BRIEFS || [];
    const fullCount = queue.filter(b => (state.taken[b.id] || 0) >= b.slots).length;
    const nextIn = queue.filter(b => !b.paused && (state.taken[b.id] || 0) < b.slots)[Opportunities.rules().activeCount - 1];
    const committed = active.reduce((t, b) => t + (state.taken[b.id] || 0) * b.reward, 0), maxPay = active.reduce((t, b) => t + b.slots * b.reward, 0);

    return `
      ${head(today, "Overview")}
      <div class="adm-stats">
        ${stat("Payments to verify", L.waiting.length, oldest ? `Oldest waiting ${short(oldest.cert.submittedAt)}` : "All clear")}
        ${stat("Certified reviewers", certified.length, issuedToday + " issued today")}
        ${stat("Reports to review", L.toReview.length, money(rewardsDue) + " in rewards")}
        ${stat("Open tickets", L.openT.length, oldT ? oldT + " older than a day" : "None older than a day")}
      </div>
      ${analytics(L)}
      <div class="adm-split">
        <div class="r adm-card" style="flex:2 1 420px">
          <div class="adm-between" style="align-items:center"><h2 class="adm-h2">Needs attention</h2><a href="#payments" class="adm-muted" style="font-weight:600;color:#98C46E">Open payments →</a></div>
          <div style="margin-top:8px">${items.length ? items.slice(0, 7).map(i => `<div class="att">${i.chip}<div class="m"><b>${esc(i.t)}</b><span>${esc(i.s)}</span></div><button type="button" class="abtn sm" data-act="go" data-view="${i.go[0]}" data-id="${esc(i.go[1])}">${i.btn}</button></div>`).join("") + (items.length > 7 ? `<div class="adm-muted" style="padding-top:10px">+ ${items.length - 7} more in the sections</div>` : "") : `<div class="adm-muted" style="padding:18px 0">Nothing is waiting. New payments, reports and tickets appear here.</div>`}</div>
        </div>
        <div class="side adm-stack" style="flex:1 1 300px">
          <div class="adm-card">
            <div class="adm-between" style="align-items:center"><h2 class="adm-h2">Briefs filling up</h2><a href="#briefs" class="adm-muted" style="font-weight:600;color:#98C46E">Manage →</a></div>
            <div class="adm-stack" style="margin-top:14px;gap:14px">${filling.length ? filling.map(({ b, n }) => `<div><div class="adm-between" style="flex-wrap:nowrap;font-size:12px;font-weight:600"><span style="min-width:0;overflow-wrap:anywhere">${esc(b.code)} · ${esc(b.title)}</span><span style="white-space:nowrap">${n} of ${b.slots}</span></div><div class="bar" style="margin-top:6px"><i style="width:${Math.min(100, n / b.slots * 100)}%"></i></div></div>`).join("") : `<div class="adm-muted">No reservations yet. Slots fill as reviewers reserve briefs.</div>`}</div>
            <div class="adm-muted" style="margin-top:14px">${fullCount} ${fullCount === 1 ? "brief is" : "briefs are"} full${nextIn && fullCount ? " · " + esc(nextIn.code) + " moved in from the queue" : ""}</div>
          </div>
          <div class="adm-card dark">
            <div class="adm-kicker" style="color:#98C46E">Reward exposure · active briefs</div>
            <div style="margin-top:8px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><span style="font-family:'DM Sans',sans-serif;font-size:32px">${"$" + Math.round(committed)}</span><span style="font-size:12px;color:#C9CDC3">reserved of ${"$" + Math.round(maxPay)} maximum</span></div>
            <div class="bar" style="margin-top:12px;background:#1B201D"><i style="width:${maxPay ? Math.min(100, committed / maxPay * 100) : 0}%;background:#98C46E"></i></div>
          </div>
        </div>
      </div>`;
  }

  /* ---------- PAYMENTS ---------- */
  function payments(L) {
    const f = state.filter.payments, q = state.q;
    const src = f === "waiting" ? L.waiting : f === "verified" ? L.verifiedToday : L.notFound;
    const rows = src.filter(p => match(q, p.user.name, p.user.email, p.cert.payment && p.cert.payment.ref, p.cert.lastNotFound && p.cert.lastNotFound.ref));
    const sel = rows.find(p => p.user.id === state.sel.payments) || rows[0];
    const dash = (window.SR.Admin.config().cert || {}).dashboardUrl;
    const rowHtml = (p) => {
      const c = p.cert, pay = c.payment || {}, ref = pay.ref || (c.lastNotFound && c.lastNotFound.ref) || "";
      const at = c.submittedAt || (c.lastNotFound && c.lastNotFound.at);
      const wait = f === "waiting" ? waitChip(c.submittedAt) : f === "verified" ? chip("Verified " + clock(pay.verifiedAt), "green") : chip("Not found", "red");
      return `<div class="tr ${sel && sel.user.id === p.user.id ? "on" : ""}" data-act="sel" data-kind="payments" data-id="${esc(p.user.id)}">
        <div class="cell full"><b>${esc(p.user.name)}</b><small>${esc(p.user.email)}</small></div>
        <div class="cell mono"><span class="lbl">Reference</span>${esc(ref)}</div>
        <div class="cell"><span class="lbl">Amount</span>${money(pay.amount != null ? pay.amount : CERT_CONFIG.price)}</div>
        <div class="cell"><span class="lbl">Submitted</span>${clock(at)}</div>
        <div class="cell"><span class="lbl">Waiting</span>${wait}</div>
        <div class="cell full" style="display:flex;gap:8px;flex-wrap:wrap">${f === "waiting" ? `<button type="button" class="abtn pri sm" data-act="verify" data-id="${esc(p.user.id)}">Verify</button><button type="button" class="abtn sm" data-act="notfound" data-id="${esc(p.user.id)}">Not found</button>` : ""}<button type="button" class="abtn sm hide-d" data-act="sel" data-kind="payments" data-id="${esc(p.user.id)}">Details</button></div>
      </div>`;
    };
    const detail = sel ? paymentDetail(sel, f) : "";
    return `
      ${head("Payments", "Verify payments", "Match each reference to a receipt from the payment provider. Target: verified within 10 minutes.", dash ? `<a class="abtn" href="${esc(dash)}" target="_blank" rel="noopener">Open payment dashboard ↗</a>` : "")}
      ${pills("payments", [["waiting", "Waiting", L.waiting.length], ["verified", "Verified today", L.verifiedToday.length], ["notfound", "Not found", L.notFound.length]])}
      ${rows.length ? `<div class="tbl tbl-pay"><div class="tr head"><span>Applicant</span><span>Reference</span><span>Amount</span><span>Submitted</span><span>Waiting</span><span>Action</span></div>${rows.map(rowHtml).join("")}</div>` : empty(f === "waiting" ? "No payments are waiting. New ones appear here as soon as an applicant submits." : f === "verified" ? "Nothing verified yet today." : "No payments are marked not found.")}
      <div class="adm-split">
        <div class="r">${detail}</div>
        <div class="side adm-card tint"><div class="adm-kicker">Automatic verification</div><h2 class="adm-h2" style="margin-top:6px">Payment webhook</h2><p class="adm-sub">Once connected, matching payments verify on their own and appear here as Verified. Manual checks stay available as a fallback.</p><div style="margin-top:12px">${chip("Set up with the backend", "amber")}</div></div>
      </div>`;
  }
  function paymentDetail(p, f) {
    const c = p.cert, a = c.application || {}, pay = c.payment || {};
    const sample = (c.sample && c.sample.text) || "";
    const key = "cert:" + p.user.id;
    const status = f === "waiting" ? chip("Awaiting verification", "amber") : f === "verified" ? chip("Verified", "green") : chip("Not found", "red");
    const appLines = Object.keys(a).filter(k => a[k] && typeof a[k] !== "object").map(k => `<div class="rule"><span>${esc(k.replace(/([A-Z])/g, " $1").replace(/^./, s => s.toUpperCase()))}</span><span>${esc(a[k])}</span></div>`).join("");
    return `<div class="adm-card adm-stack" style="gap:16px">
      <div class="adm-between" style="align-items:center"><h2 class="adm-h2">${esc(p.user.name)}</h2>${status}</div>
      <div class="kv">
        <div><div class="k">Payment reference</div><div class="v" style="font-size:13px">${esc(pay.ref || "—")}</div></div>
        <div><div class="k">Applied</div><div class="v" style="font-size:13px">${esc(c.submittedAt ? ago(c.submittedAt) : "—")}</div></div>
        <div><div class="k">Email at checkout</div><div class="v" style="font-size:13px">${esc(pay.email || p.user.email)}</div></div>
      </div>
      ${f === "notfound" ? `<div class="quote">${esc(c.paymentNote || "")}</div>` : ""}
      ${sample ? `<div><div class="adm-kicker" style="margin-bottom:8px">Sample review</div><div class="quote">“${esc(sample.length > 700 ? sample.slice(0, 700) + "…" : sample)}”</div></div>` : ""}
      ${appLines ? `<details><summary class="adm-kicker" style="cursor:pointer">Application details</summary><div style="margin-top:8px">${appLines}</div></details>` : ""}
      ${f === "waiting" ? `<div class="adm-actions"><button type="button" class="abtn pri" data-act="verify" data-id="${esc(p.user.id)}">Verify &amp; issue certificate</button><button type="button" class="abtn" data-act="req-open" data-id="${esc(p.user.id)}">Request changes</button></div>
        ${state.reqOpen === p.user.id ? `<div><label class="alabel" for="n-${esc(key)}">Note to the applicant (shown on their certification page)</label><textarea id="n-${esc(key)}" class="afield" data-note="${esc(key)}" placeholder="What should they change?">${esc(state.notes[key] || "")}</textarea><div class="adm-actions" style="margin-top:10px"><button type="button" class="abtn pri" data-act="req-send" data-id="${esc(p.user.id)}">Send note</button><button type="button" class="abtn" data-act="req-cancel">Cancel</button></div></div>` : ""}` : ""}
      ${f === "verified" ? `<div class="adm-muted">Certificate ${esc(c.certificateId || "")} issued ${esc(dayTime(c.issuedAt))}.</div>` : ""}
    </div>`;
  }

  /* ---------- CERTIFICATIONS ---------- */
  function certifications(L) {
    const f = state.filter.certifications, q = state.q;
    const all = state.all.filter(p => p.cert);
    const by = { all: all, progress: all.filter(p => p.cert.status === "in_progress"), pending: all.filter(p => p.cert.status === "pending_review"), certified: all.filter(p => p.cert.status === "certified"), changes: all.filter(p => p.cert.status === "rejected") };
    const rows = (by[f] || all).filter(p => match(q, p.user.name, p.user.email, p.cert.certificateId));
    const sel = rows.find(p => p.user.id === state.sel.certifications) || rows[0];
    const label = { in_progress: ["In progress", "mute"], pending_review: ["Verifying", "amber"], certified: ["Certified", "green"], rejected: ["Needs changes", "red"] };
    const stepOf = (c) => !c.application ? "Application" : "Pay & submit";
    const row = (p) => { const c = p.cert, l = label[c.status] || label.in_progress; return `<div class="tr ${sel && sel.user.id === p.user.id ? "on" : ""}">
      <div class="cell full"><b>${esc(p.user.name)}</b><small>${esc(p.user.email)}</small></div>
      <div class="cell"><span class="lbl">Status</span>${chip(l[0], l[1])}</div>
      <div class="cell"><span class="lbl">Payment</span>${c.payment ? (c.payment.status === "verified" ? "Verified" : "Claimed") : "—"}</div>
      <div class="cell"><span class="lbl">Step / ID</span>${c.status === "certified" ? `<span class="mono">${esc(c.certificateId)}</span>` : c.status === "in_progress" ? esc(stepOf(c)) : "—"}</div>
      <div class="cell full"><button type="button" class="abtn sm" data-act="sel" data-kind="certifications" data-id="${esc(p.user.id)}">Details</button></div></div>`; };
    let detail = "";
    if (sel) {
      const c = sel.cert, a = c.application || {}, cool = false;
      const appLines = Object.keys(a).filter(k => a[k] && typeof a[k] !== "object").map(k => `<div class="rule"><span>${esc(k.replace(/([A-Z])/g, " $1").replace(/^./, s => s.toUpperCase()))}</span><span>${esc(a[k])}</span></div>`).join("");
      const l = label[c.status] || label.in_progress;
      detail = `<div class="adm-card adm-stack" style="gap:16px"><div class="adm-between" style="align-items:center"><h2 class="adm-h2">${esc(sel.user.name)}</h2>${chip(l[0], l[1])}</div>
        <div class="kv"><div><div class="k">Payment</div><div class="v" style="font-size:13px">${c.payment ? esc((c.payment.status === "verified" ? "Verified" : "Claimed") + (c.payment.email ? " · " + c.payment.email : "")) : "—"}</div></div><div><div class="k">Certificate</div><div class="v mono" style="font-size:13px">${esc(c.certificateId || "—")}</div></div></div>
        ${c.decisionNote ? `<div class="quote">${esc(c.decisionNote)}</div>` : ""}
        ${appLines ? `<div>${appLines}</div>` : ""}
        <div class="adm-actions">${cool ? `<button type="button" class="abtn" data-act="cooldown" data-id="${esc(sel.user.id)}">Reset test wait</button>` : ""}${c.status === "pending_review" ? `<button type="button" class="abtn pri" data-act="go" data-view="payments" data-id="${esc(sel.user.id)}">Open in Payments</button>` : ""}${c.status === "certified" ? `<button type="button" class="abtn" data-act="req-open" data-id="${esc(sel.user.id)}">Withdraw with a note</button>` : ""}</div>
        ${state.reqOpen === sel.user.id ? `<div><label class="alabel">Note to the reviewer</label><textarea class="afield" data-note="cert:${esc(sel.user.id)}" placeholder="What changed?">${esc(state.notes["cert:" + sel.user.id] || "")}</textarea><div class="adm-actions" style="margin-top:10px"><button type="button" class="abtn pri" data-act="req-send" data-id="${esc(sel.user.id)}">Send note</button><button type="button" class="abtn" data-act="req-cancel">Cancel</button></div></div>` : ""}
      </div>`;
    }
    return `${head("Certifications", "Reviewer certifications", "Every application, from first step to certificate. Payments waiting for verification are handled in Payments.")}
      ${pills("certifications", [["all", "All", all.length], ["progress", "In progress", by.progress.length], ["pending", "Verifying", by.pending.length], ["certified", "Certified", by.certified.length], ["changes", "Needs changes", by.changes.length]])}
      ${rows.length ? `<div class="tbl tbl-cert"><div class="tr head"><span>Applicant</span><span>Status</span><span>Payment</span><span>Step / ID</span><span></span></div>${rows.map(row).join("")}</div>` : empty("No certification records match. They appear here when someone starts an application.")}
      ${detail}`;
  }

  /* ---------- REPORTS ---------- */
  function reports(L) {
    const f = state.filter.reports, q = state.q;
    const src = f === "review" ? L.toReview : f === "approved" ? L.approved : L.changes;
    const rows = src.filter(x => match(q, x.p.user.name, repTitle(x), repCode(x)));
    const sel = rows.find(x => repKey(x.p, x.id) === state.sel.reports) || rows[0];
    const item = (x) => `<button type="button" class="item ${sel && repKey(sel.p, sel.id) === repKey(x.p, x.id) ? "on" : ""}" data-act="sel" data-kind="reports" data-id="${esc(repKey(x.p, x.id))}"><div class="t"><span>${esc(repTitle(x))}</span><span style="font-weight:700">${money(rewardOf(x))}</span></div><div class="s">${esc(repCode(x))} · ${esc(first(x.p.user.name))} ${esc((x.p.user.name.split(" ")[1] || "")[0] ? (x.p.user.name.split(" ")[1] || "")[0] + "." : "")} · ${esc(ago(x.r.report.submittedAt))}</div></button>`;
    let detail = "";
    if (sel) {
      const b = brief(sel.id) || {}, r = sel.r, key = "rep:" + repKey(sel.p, sel.id), rub = state.notes[key + ":rub"] || [];
      const reqs = b.requirements || [];
      const ticked = r.status === "approved" ? (r.rubric || []) : rub;
      const stat = r.status === "submitted" ? null : r.status === "approved" ? chip("Approved", "green") : chip("Needs changes", "amber");
      detail = `<div class="adm-card adm-stack" style="gap:18px">
        <div class="adm-between"><div style="min-width:0"><div class="adm-kicker">${esc(repCode(sel))}${b.categoryLabel ? " · " + esc(b.categoryLabel) : ""}</div><h2 class="adm-h2" style="margin-top:4px">${esc(repTitle(sel))}</h2><div class="adm-muted" style="margin-top:4px;font-size:12px">${esc(sel.p.user.name)} · Level ${sel.p.cap.level.level} · ${sel.p.cap.approved} approved ${sel.p.cap.approved === 1 ? "report" : "reports"}</div></div>
          <div style="text-align:right"><div class="adm-kicker" style="color:#9AA59D">${r.status === "approved" ? "Credited" : "Reward on approval"}</div><div style="font-family:'DM Sans',sans-serif;font-size:26px">${money(rewardOf(sel))}</div>${stat ? `<div style="margin-top:4px">${stat}</div>` : ""}</div></div>
        ${reqs.length ? `<div><div class="adm-kicker" style="margin-bottom:8px">Rubric · tick what the review covers</div><div class="adm-stack" style="gap:8px">${reqs.map((t, i) => { const rt = r.report.ratings && r.report.ratings.items ? r.report.ratings.items[i] : 0; return `<div style="display:flex;gap:10px;align-items:flex-start;justify-content:space-between"><button type="button" class="rub ${ticked.includes(i) ? "on" : ""}" data-act="rubric" data-key="${esc(key)}" data-i="${i}" ${r.status !== "submitted" ? "disabled" : ""}><span class="bx">${ticked.includes(i) ? "✓" : ""}</span><span>${esc(t)}</span></button>${rt ? `<span style="color:#9E825C;font-size:13px;white-space:nowrap" title="Reviewer rating">${"★".repeat(rt)}${"☆".repeat(5 - rt)}</span>` : ""}</div>`; }).join("")}</div>${r.report.ratings ? `<div class="adm-muted" style="margin-top:8px">Overall rating by reviewer: <b style="color:#9E825C">${"★".repeat(r.report.ratings.overall)}${"☆".repeat(5 - r.report.ratings.overall)}</b></div>` : ""}</div>` : ""}
        <div><div class="adm-kicker" style="margin-bottom:8px">Report · ${words(r.report.text)} words · submitted ${esc(ago(r.report.submittedAt))}</div><div class="quote">${esc(r.report.text)}</div></div>
        ${r.status === "submitted" ? `<div><label class="alabel" for="n-${esc(key)}" style="font-size:10px;letter-spacing:.08em;color:#9AA59D">NOTE TO REVIEWER (SENT WITH A CHANGE REQUEST)</label><textarea id="n-${esc(key)}" class="afield" style="min-height:64px" data-note="${esc(key)}" placeholder="Add a few lines on…">${esc(state.notes[key] || "")}</textarea></div>
          <div class="adm-actions"><button type="button" class="abtn pri" data-act="approve" data-uid="${esc(sel.p.user.id)}" data-job="${sel.id}" data-key="${esc(key)}">Approve &amp; credit ${money(rewardOf(sel))}</button><button type="button" class="abtn" data-act="changes" data-uid="${esc(sel.p.user.id)}" data-job="${sel.id}" data-key="${esc(key)}">Request changes</button></div>` : r.status === "rejected" ? `<div class="quote">Note sent: ${esc(r.reviewNote || "")}</div>` : `<div class="adm-muted">Approved ${esc(ago(r.reviewedAt))}. ${money(rewardOf(sel))} is in the reviewer's balance.</div>`}
      </div>`;
    }
    return `${head("Reports", "Review reports")}
      ${pills("reports", [["review", "To review", L.toReview.length], ["approved", "Approved", L.approved.length], ["changes", "Needs changes", L.changes.length]])}
      ${rows.length ? `<div class="adm-split"><div class="l adm-stack" style="gap:10px">${rows.map(item).join("")}</div><div class="r">${detail}</div></div>` : empty(f === "review" ? "No reports are waiting. Submitted reports appear here." : "Nothing here yet.")}`;
  }

  /* ---------- PAYOUTS ---------- */
  const METHOD = { mobile: "Mobile money", paypal: "PayPal", bank: "Bank transfer", crypto: "Crypto (USDT)" };
  const DETAIL_LABELS = { country: "Country", provider: "Mobile money provider", swift: "SWIFT / BIC", name: "Name", phone: "Phone", email: "Email", bank: "Bank", accountName: "Receiver’s full name", accountNumber: "Account number", country: "Country", network: "Network", address: "Wallet address" };
  function payouts(L) {
    const f = state.filter.payouts, q = state.q;
    const src = f === "pending" ? L.wdPending : f === "paid" ? L.wdPaid : L.wdRejected;
    const rows = src.filter(w => match(q, w.user.name, w.user.email, w.reference));
    const sel = rows.find(w => String(w.id) === state.sel.payouts) || rows[0];
    const item = (w) => `<button type="button" class="item ${sel && sel.id === w.id ? "on" : ""}" data-act="sel" data-kind="payouts" data-id="${w.id}"><div class="t"><span>${esc(w.user.name)}</span><span style="font-weight:700">${money(w.amount)}</span></div><div class="s">${esc(METHOD[w.account.method] || "")} · ${esc(ago(w.created_at))}</div></button>`;
    let detail = "";
    if (sel) {
      const a = sel.account || {}, d = a.details || {}, key = "wd:" + sel.id;
      const gapH = a.addedAt ? (new Date(sel.created_at) - new Date(a.addedAt)) / 3600000 : 999;
      const person = state.all.find(p => p.user.id === sel.user_id);
      detail = `<div class="adm-card adm-stack" style="gap:16px">
        <div class="adm-between"><div style="min-width:0"><div class="adm-kicker">${esc(METHOD[a.method] || "")}</div><h2 class="adm-h2" style="margin-top:4px">${esc(sel.user.name)}</h2><div class="adm-muted" style="margin-top:4px;font-size:12px;overflow-wrap:anywhere">${esc(sel.user.email)} · requested ${esc(dayTime(sel.created_at))}</div></div>
          <div style="text-align:right"><div class="adm-kicker" style="color:#9AA59D">Amount</div><div style="font-family:'DM Sans',sans-serif;font-size:26px">${money(sel.amount)}</div>${Number(sel.fee) > 0 ? `<div style="font-size:11px;color:#9AA59D;margin-top:2px">Send exactly this. Fee ${money(sel.fee)} was charged on top.</div>` : ""}${sel.status === "paid" ? `<div style="margin-top:4px">${chip("Paid", "green")}</div>` : sel.status === "rejected" ? `<div style="margin-top:4px">${chip("Not paid", "red")}</div>` : ""}</div></div>
        <div><div class="adm-kicker" style="margin-bottom:6px">Send to</div>${Object.keys(d).map(k => `<div class="rule"><span>${esc(DETAIL_LABELS[k] || k)}</span><span style="overflow-wrap:anywhere;user-select:all">${esc(d[k])}</span></div>`).join("")}</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">${gapH < 48 ? chip("Account added " + (gapH < 1 ? "under an hour" : Math.round(gapH) + " h") + " before this request", "amber") : ""}${person ? chip(person.cap.approved + " approved reports", "mute") + chip("Level " + person.cap.level.level, "mute") : ""}</div>
        ${sel.status === "pending" ? `<div><label class="alabel" for="r-${esc(key)}">Payment reference / transaction ID</label><input id="r-${esc(key)}" class="afield" data-note="${esc(key)}:ref" value="${esc(state.notes[key + ":ref"] || "")}" placeholder="e.g. M-Pesa code" /></div>
          <div><label class="alabel" for="n-${esc(key)}">Note to the reviewer (optional, shown if not paid)</label><textarea id="n-${esc(key)}" class="afield" style="min-height:56px" data-note="${esc(key)}">${esc(state.notes[key] || "")}</textarea></div>
          <div class="adm-actions"><button type="button" class="abtn pri" data-act="wd-paid" data-id="${sel.id}" data-key="${esc(key)}">Mark as paid</button><button type="button" class="abtn" data-act="wd-reject" data-id="${sel.id}" data-key="${esc(key)}">Not paid</button></div>
          <div class="adm-muted">Send the money first from your own mobile money, PayPal, bank or wallet, then mark it paid here.</div>`
        : `<div class="adm-muted">${sel.reference ? "Reference " + esc(sel.reference) + " · " : ""}${esc(dayTime(sel.processed_at))}${sel.note ? " · " + esc(sel.note) : ""}</div>`}
      </div>`;
    }
    return `${head("Payouts", "Withdrawal requests", "Pay each request from your own account, then record the reference here.")}
      ${pills("payouts", [["pending", "To pay", L.wdPending.length], ["paid", "Paid", L.wdPaid.length], ["rejected", "Not paid", L.wdRejected.length]])}
      ${rows.length ? `<div class="adm-split"><div class="l adm-stack" style="gap:10px">${rows.map(item).join("")}</div><div class="r">${detail}</div></div>` : empty(f === "pending" ? "No withdrawals are waiting. Requests appear here when reviewers withdraw." : "Nothing here yet.")}`;
  }

  /* ---------- BRIEFS ---------- */
  function briefStatus() {
    const queue = window.SR_BRIEFS || [], R = Opportunities.rules(); let left = R.activeCount, nextSet = false; const out = {};
    queue.forEach(b => {
      const t = state.taken[b.id] || 0;
      if (b.paused) out[b.id] = ["Paused", "mute"];
      else if (t >= b.slots) out[b.id] = ["Full · closed", "red"];
      else if (left > 0) { out[b.id] = ["Active", "green"]; left--; }
      else if (!nextSet) { out[b.id] = ["Next in line", "amber"]; nextSet = true; }
      else out[b.id] = ["Queued", "mute"];
    });
    return out;
  }
  function briefs() {
    const q = state.q, R = Opportunities.rules(), queue = window.SR_BRIEFS || [], st = briefStatus();
    const rows = queue.map((b, i) => ({ b, i })).filter(({ b }) => match(q, b.title, b.code, b.categoryLabel));
    const row = ({ b, i }) => { const t = state.taken[b.id] || 0, s = st[b.id]; return `<div class="tr ${state.editing === b.id ? "on" : ""}">
      <div class="cell hide-m" style="color:#9AA59D;font-weight:600">${i + 1}</div>
      <div class="cell"><b>${esc(b.title)}</b><small>${esc(b.code)} · ${esc(b.categoryLabel)}</small></div>
      <div class="cell"><span class="lbl">Reward</span>${money(b.reward)}</div>
      <div class="cell"><span class="lbl">Slots taken</span>${t} of ${b.slots}${t ? `<div class="bar ${t >= b.slots ? "full" : ""}" style="margin-top:5px;max-width:110px"><i style="width:${Math.min(100, t / b.slots * 100)}%"></i></div>` : ""}</div>
      <div class="cell"><span class="lbl">Status</span>${chip(s[0], s[1])}</div>
      <div class="cell full" style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="abtn sm" data-act="brief-edit" data-id="${b.id}">Edit</button><button type="button" class="abtn sm" data-act="brief-move" data-id="${b.id}" data-dir="-1" aria-label="Move up" ${i === 0 ? "disabled" : ""}>↑</button><button type="button" class="abtn sm" data-act="brief-move" data-id="${b.id}" data-dir="1" aria-label="Move down" ${i === queue.length - 1 ? "disabled" : ""}>↓</button></div></div>`; };
    return `${head("Briefs & slots", "Opportunity queue", `The homepage shows the first ${R.activeCount} briefs that still have a free slot. When one fills, the next in line opens.`, `<button type="button" class="abtn pri" data-act="brief-new">Add brief</button>`)}
      <div class="adm-split">
        <div class="r" style="flex:2 1 520px">${rows.length ? `<div class="tbl tbl-brief"><div class="tr head"><span>#</span><span>Brief</span><span>Reward</span><span>Slots taken</span><span>Status</span><span>Edit</span></div>${rows.map(row).join("")}</div>` : empty("No briefs match.")}</div>
        <div class="side adm-stack" style="flex:1 1 300px;gap:16px">
          ${state.editing !== null ? briefForm() : ""}
          <div class="adm-card"><h2 class="adm-h2">Slot rules</h2><div style="margin-top:8px">
            <div class="rule"><span>Budget per brief</span><span>$${R.budget}</span></div>
            <div class="rule"><span>Slots</span><span>$${R.budget} ÷ reward (${R.minSlots}–${R.maxSlots})</span></div>
            <div class="rule"><span>Shown on homepage</span><span>${R.activeCount} briefs</span></div>
            <div class="rule"><span>Applications per 24 hours</span><span>${R.dailyLimit}</span></div></div>
            <a href="#settings" class="adm-muted" style="display:inline-block;margin-top:8px;font-weight:600;color:#98C46E">Change in Settings →</a></div>
          <div class="adm-card"><h2 class="adm-h2">Reviewer levels</h2><div class="adm-stack" style="margin-top:10px;gap:10px;font-size:12px">${R.levels.map(l => `<div><b>Level ${l.level} · ${esc(l.name)}</b><br><span class="adm-muted">${l.minApproved} approved · ${l.maxOpen} open · up to $${l.maxReward}</span></div>`).join("")}</div></div>
        </div>
      </div>`;
  }
  function briefForm() {
    const isNew = state.editing === "new", b = isNew ? {} : (brief(state.editing) || {}), R = Opportunities.rules();
    const auto = b.reward ? R.slotsFor(Number(b.reward)) : "";
    return `<form class="adm-card adm-stack" data-form="brief" novalidate style="gap:12px">
      <div class="adm-between" style="align-items:center"><div class="adm-kicker">${isNew ? "New brief" : "Editing · " + esc(b.code)}</div><button type="button" class="abtn sm" data-act="brief-close">Close</button></div>
      <div><label class="alabel" for="bTitle">Title</label><input id="bTitle" name="title" class="afield" value="${esc(b.title || "")}" maxlength="90" /></div>
      <div class="arow"><div><label class="alabel" for="bReward">Reward (USD, 1–6)</label><input id="bReward" name="reward" class="afield" inputmode="decimal" value="${esc(b.reward != null ? b.reward : "")}" /></div>
        <div><label class="alabel" for="bSlots">Slots</label><input id="bSlots" name="slots" class="afield" inputmode="numeric" value="${esc((state.notes["slotsExplicit:" + state.editing] || (Admin.config().edits || {})[state.editing] || {}).slots || "")}" placeholder="${auto ? "Auto · " + auto : "Auto"}" /><div class="ahint">Leave blank to use $${R.budget} ÷ reward.</div></div></div>
      ${isNew ? `<div><label class="alabel" for="bCat">Category</label><select id="bCat" name="category" class="afield">${CATEGORIES.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")}</select></div>` : ""}
      <div><label class="alabel" for="bMode">Mode</label><input id="bMode" name="mode" class="afield" value="${esc(b.mode || "")}" placeholder="e.g. On-Site / Local Visit" /></div>
      <div><label class="alabel" for="bSummary">Summary</label><textarea id="bSummary" name="summary" class="afield" style="min-height:70px">${esc(b.summary || "")}</textarea></div>
      <div><label class="alabel" for="bDeliv">Deliverable</label><textarea id="bDeliv" name="deliverable" class="afield" style="min-height:56px">${esc(b.deliverable || "")}</textarea></div>
      <div><label class="alabel" for="bReq">Rubric (one point per line)</label><textarea id="bReq" name="requirements" class="afield">${esc((b.requirements || []).join("\n"))}</textarea></div>
      <div><label class="alabel" for="bImg">Image link (optional)</label><input id="bImg" name="image" class="afield" value="${esc(b.image || "")}" placeholder="https://…" /></div>
      ${isNew ? "" : `<label style="display:flex;gap:8px;align-items:center;font-size:12px"><input type="checkbox" name="paused" ${b.paused ? "checked" : ""} /> Pause this brief (hide it from the homepage)</label>`}
      <div class="err" id="bErr"></div>
      <div class="adm-actions"><button type="submit" class="abtn pri">${isNew ? "Add brief" : "Save brief"}</button></div>
    </form>`;
  }

  /* ---------- REVIEWERS ---------- */
  function accountActions(sel, bal) {
    const certified = sel.cert && sel.cert.status === "certified";
    const act = certified ? "" : `<div class="rule" style="margin-bottom:10px"><span><b>Not certified yet</b><br><span class="adm-muted">Activate to certify this user and give full access.</span></span><button type="button" class="abtn sm pri" data-act="activate-user" data-id="${esc(sel.user.id)}">Activate user</button></div>`;
    return act + accountActions0(sel, bal);
  }
  function accountActions0(sel, bal) {
    const id = sel.user.id, k = (n) => n + ":" + id, v = (key, d) => esc(state.notes[key] !== undefined ? state.notes[key] : (d || ""));
    const open = state.acct && state.acct.id === id ? state.acct.kind : null;
    const levels = (SR.Opportunities.rules().levels || []);
    const curLevel = state.notes[k("lvl")] !== undefined ? state.notes[k("lvl")] : (sel.user.levelOverride == null ? "" : String(sel.user.levelOverride));
    const certState = sel.cert && sel.cert.status;
    const adj = (sel.data.adjustments || []).slice(0, 4);
    const status = sel.user.disabled
      ? `<div class="rule"><span><b>Account deactivated</b>${sel.user.disabledNote ? `<br><span class="adm-muted">${esc(sel.user.disabledNote)}</span>` : ""}</span><button type="button" class="abtn sm pri" data-act="acct-enable" data-id="${esc(id)}">Reactivate</button></div>`
      : (open === "disable"
        ? `<div class="adm-stack" style="gap:8px"><label class="alabel" for="dn-${esc(id)}">Reason (kept in the admin record)</label><input id="dn-${esc(id)}" class="afield" data-note="${esc(k("dn"))}" value="${v(k("dn"))}" placeholder="e.g. Duplicate account" /><div class="ahint">They are signed out and cannot reserve, submit, or withdraw until reactivated. Their data is kept.</div><div class="adm-actions"><button type="button" class="abtn pri sm" data-act="acct-disable" data-id="${esc(id)}">Deactivate account</button><button type="button" class="abtn sm" data-act="acct-cancel">Cancel</button></div></div>`
        : `<div class="rule"><span>Account is active</span><button type="button" class="abtn sm" data-act="acct-open" data-kind="disable" data-id="${esc(id)}">Deactivate</button></div>`);
    const level = `<div class="adm-stack" style="gap:8px"><label class="alabel" for="lv-${esc(id)}">Reviewer level</label><div style="display:flex;gap:8px;flex-wrap:wrap"><select id="lv-${esc(id)}" class="afield" style="flex:1 1 200px" data-note="${esc(k("lvl"))}"><option value="">Automatic (by approved reports)</option>${levels.map(l => `<option value="${l.level}"${String(l.level) === curLevel ? " selected" : ""}>Level ${l.level} · ${esc(l.name)}</option>`).join("")}</select><button type="button" class="abtn sm pri" data-act="acct-level" data-id="${esc(id)}">Save level</button></div><div class="ahint">A level set here stays until you switch back to Automatic.</div></div>`;
    const balance = `<div class="adm-stack" style="gap:8px"><label class="alabel" for="ba-${esc(id)}">Credit or debit balance (USD)</label><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="ba-${esc(id)}" class="afield" style="flex:1 1 90px" inputmode="decimal" data-note="${esc(k("ba"))}" value="${v(k("ba"))}" placeholder="Amount, e.g. 2.50" /><input class="afield" style="flex:2 1 160px" data-note="${esc(k("bn"))}" value="${v(k("bn"))}" placeholder="Note, e.g. Bonus for quality" aria-label="Note" /></div><div class="adm-actions"><button type="button" class="abtn sm pri" data-act="acct-credit" data-id="${esc(id)}">Credit</button><button type="button" class="abtn sm" data-act="acct-debit" data-id="${esc(id)}">Debit</button></div>${adj.length ? `<div class="adm-muted" style="font-size:12px">${adj.map(a => `${a.amount > 0 ? "+" : "−"}${money(Math.abs(a.amount))} · ${esc(a.note)} · ${esc(ago(a.at))}`).join("<br>")}</div>` : ""}</div>`;
    const revoke = certState === "certified" || certState === "pending_review"
      ? (open === "revoke"
        ? `<div class="adm-stack" style="gap:8px"><label class="alabel" for="rv-${esc(id)}">Note shown to the applicant</label><textarea id="rv-${esc(id)}" class="afield" data-note="${esc(k("rv"))}" placeholder="We could not confirm your payment. Please complete the certificate fee to continue.">${v(k("rv"))}</textarea><div class="ahint">Removes the certificate and sends them back to the payment step. Unsubmitted reservations are released. Submitted and approved reports stay.</div><div class="adm-actions"><button type="button" class="abtn pri sm" data-act="acct-revoke" data-id="${esc(id)}">Revoke certification</button><button type="button" class="abtn sm" data-act="acct-cancel">Cancel</button></div></div>`
        : `<div class="rule"><span>Certification is ${certState === "certified" ? "active" : "being verified"}</span><button type="button" class="abtn sm" data-act="acct-open" data-kind="revoke" data-id="${esc(id)}">Revoke certification</button></div>`)
      : "";
    return `<div class="adm-stack" style="gap:14px;border-top:1px solid rgba(255,255,255,.08);padding-top:14px"><div class="adm-kicker">Account actions</div>${status}${level}${balance}${revoke}</div>`;
  }


  /* ---------- ACTIVITY: who joined, how far they got, and a way to ask what went wrong ---------- */
  const STAGES = ["Applied", "Paid", "Certified", "Reserved", "Reported", "Approved"];
  const WIN_MS = { "24h": 864e5, "7d": 6048e5, all: Infinity };
  const inWin = (iso) => iso && !isNaN(new Date(iso)) && (Date.now() - new Date(iso).getTime()) <= (WIN_MS[state.filter.actwin] || WIN_MS["24h"]);
  const CKEY = "sr_admin_inquiries";
  const contactedAt = (id) => { try { return (JSON.parse(localStorage.getItem(CKEY) || "{}") || {})[id] || null; } catch (e) { return null; } };
  const markContacted = (id) => { try { const o = JSON.parse(localStorage.getItem(CKEY) || "{}") || {}; o[id] = new Date().toISOString(); localStorage.setItem(CKEY, JSON.stringify(o)); } catch (e) {} };

  function stageOf(p) {
    const c = p.cert; let s = 0;
    if (c) s = 1;
    if (c && c.payment) s = 2;
    if (c && c.status === "certified") s = 3;
    if (p.res.length) s = Math.max(s, 4);
    if (p.res.some(x => x.r.report)) s = Math.max(s, 5);
    if (p.cap.approved > 0) s = 6;
    return s;
  }
  function issueOf(p) {
    const c = p.cert, s = stageOf(p), joined = p.user.createdAt;
    if (p.user.disabled) return null;
    if (c && c.status === "rejected") return { code: "rej", text: "Application needs changes", tone: "red" };
    if (c && c.lastNotFound && !c.payment && c.status !== "certified") return { code: "nf", text: "Payment not found", tone: "red" };
    if (c && c.payment && c.status === "pending_review" && c.submittedAt && mins(c.submittedAt) > 15) return { code: "verifying", text: "Waiting on verification", tone: "amber" };
    if (!c && joined && mins(joined) > 30) return { code: "notstarted", text: "Hasn't started certification", tone: "amber" };
    if (c && !c.payment && c.status !== "certified" && joined && mins(joined) > 60) return { code: "nopay", text: "Started but hasn't paid", tone: "amber" };
    if (s === 3 && !p.res.length && (c.issuedAt || c.decidedAt) && mins(c.issuedAt || c.decidedAt) > 1440) return { code: "noreserve", text: "Certified, no reservation yet", tone: "amber" };
    const stale = p.res.find(x => x.r.status === "reserved" && !x.r.report && x.r.createdAt && mins(x.r.createdAt) > 2880);
    if (stale) return { code: "noreport", text: "Reserved, no report yet", tone: "amber" };
    return null;
  }
  function userEvents(p) {
    const ev = [], u = p.user, c = p.cert;
    const add = (at, text, tone) => { if (at && !isNaN(new Date(at))) ev.push({ at, text, tone: tone || "mute", p }); };
    add(u.createdAt, "Joined StayReview", "green");
    if (c) {
      add(c.submittedAt, "Submitted certification application", "amber");
      if (c.payment) { add(c.payment.claimedAt, "Reported a payment" + (c.payment.ref ? " (ref " + c.payment.ref + ")" : ""), "amber"); add(c.payment.verifiedAt, "Payment verified", "green"); }
      if (c.lastNotFound) add(c.lastNotFound.at, "Payment check found no matching payment", "red");
      if (c.status === "certified") add(c.issuedAt || c.decidedAt, "Became a certified reviewer", "green");
      if (c.status === "rejected") add(c.decidedAt, "Application needs changes", "red");
    }
    p.res.forEach(x => {
      add(x.r.createdAt, "Reserved: " + repTitle(x), "amber");
      if (x.r.report) add(x.r.report.submittedAt, "Submitted report: " + repTitle(x), "amber");
      if (x.r.reviewedAt) add(x.r.reviewedAt, (x.r.status === "approved" ? "Report approved: " : "Report needs changes: ") + repTitle(x), x.r.status === "approved" ? "green" : "red");
    });
    p.tickets.forEach(t => add(t.createdAt, "Opened support request: " + t.topic, "mute"));
    (state.wd || []).filter(w => w.user_id === u.id).forEach(w => add(w.created_at, "Requested a withdrawal of " + money(w.amount), "amber"));
    return ev.sort((a, b) => new Date(b.at) - new Date(a.at));
  }
  function inquiryDraft(p, issue) {
    const n = first(p.user.name) || "there", sign = "\n\nWarm regards,\nStayReview Support";
    const code = issue ? issue.code : "";
    const M = {
      notstarted: "Hi " + n + ",\n\nThanks for joining StayReview. I noticed you haven't started your certification yet, and I'd love to know if something got in the way. Which of these is closest?\n\n1. I wasn't sure how it works\n2. The certificate fee or how to pay\n3. A technical problem on the site\n4. I'm still deciding\n5. Something else\n\nJust reply with the number or a few words and I'll help you sort it out.",
      nopay: "Hi " + n + ",\n\nI saw you started your StayReview application but haven't completed the payment step. Did something stop you? For example:\n\n1. My payment method wasn't available\n2. The checkout page showed an error\n3. I wasn't sure about the fee\n4. Something else\n\nReply with the number or a few words and we'll fix it with you.",
      nf: "Hi " + n + ",\n\nWe tried to match your payment but couldn't find it yet. Could you reply with the email you used at checkout and a screenshot of your receipt? As soon as we have that, we'll verify it for you.",
      rej: "Hi " + n + ",\n\nYour certification application needs a few changes before we can approve it. If anything about the feedback is unclear, reply here and tell us what part, and we'll guide you.",
      verifying: "Hi " + n + ",\n\nWe have your payment and it's waiting on verification. This normally takes about ten minutes, so I'm sorry for the delay. If you can reply with a screenshot of your receipt, I'll push it through right away.",
      noreserve: "Hi " + n + ",\n\nCongratulations on becoming a certified StayReview reviewer! I noticed you haven't reserved a brief yet. Is anything unclear about choosing or reserving one? Tell us what's holding you back and we'll help.",
      noreport: "Hi " + n + ",\n\nI saw you reserved a brief but haven't submitted your report yet. Do you need more time or help with something? Reply with a quick note and we'll sort it out so the slot isn't lost.",
      "": "Hi " + n + ",\n\nJust checking in from StayReview. Is there anything we can help you with, or anything that isn't working as expected? Reply with a few words and we'll look into it."
    };
    return { subject: "Quick check-in on your StayReview account", body: (M[code] || M[""]) + sign };
  }
  function inquiry(act, id) {
    const p = state.all.find(x => x.user.id === id); if (!p) return;
    const subject = ($("inqSubject") || {}).value || "", body = ($("inqBody") || {}).value || "", to = p.user.email;
    if (act === "inq-copy") {
      const txt = "To: " + to + "\nSubject: " + subject + "\n\n" + body;
      const done = () => toast("Email copied. Paste it into your mail app.");
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => toast("Couldn't copy. Select the text and copy it.")); else toast("Couldn't copy. Select the text and copy it.");
      return;
    }
    if (act === "inq-gmail") window.open("https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(to) + "&su=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body), "_blank", "noopener");
    else window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    markContacted(id); toast("Opened your email with the message to " + first(p.user.name) + ".");
    setTimeout(render, 400);
  }

  function activity() {
    const q = state.q, win = state.filter.actwin || "24h", seg = state.filter.activity || "all";
    const all = state.all.filter(p => !p.user.isAdmin);
    const evAll = [].concat(...all.map(userEvents)).filter(e => inWin(e.at)).sort((a, b) => new Date(b.at) - new Date(a.at));
    const joined = all.filter(p => inWin(p.user.createdAt));
    const withIssue = (p) => ({ p, issue: issueOf(p), s: stageOf(p) });
    let pool = joined.map(withIssue);
    const counts = { all: pool.length, stuck: pool.filter(x => x.issue).length, notcert: pool.filter(x => x.s < 3).length, cert: pool.filter(x => x.s >= 3).length };
    let rows = pool.filter(x => seg === "stuck" ? x.issue : seg === "notcert" ? x.s < 3 : seg === "certified" ? x.s >= 3 : true)
      .filter(x => match(q, x.p.user.name, x.p.user.email)).sort((a, b) => new Date(b.p.user.createdAt) - new Date(a.p.user.createdAt));
    const tile = (k, n, sub) => `<div class="adm-stat"><div class="adm-kicker" style="color:#9AA59D">${k}</div><div class="n">${n}</div><div class="adm-muted" style="margin-top:2px">${sub}</div></div>`;
    const evCount = (word) => evAll.filter(e => e.text.indexOf(word) === 0).length;
    const winLabel = { "24h": "last 24 hours", "7d": "last 7 days", all: "all time" }[win];
    const sel = (state.sel.activity && state.all.find(p => p.user.id === state.sel.activity)) || (rows[0] && rows[0].p);

    const prog = (s) => `<div class="prog" aria-label="Progress ${s} of 6">${STAGES.map((_, i) => `<i class="${i < s ? "on" : ""}"></i>`).join("")}</div>`;
    const row = ({ p, issue, s }) => `<div class="tr ${sel && sel.user.id === p.user.id ? "on" : ""}" data-act="sel" data-kind="activity" data-id="${esc(p.user.id)}" style="grid-template-columns:minmax(0,1fr)">
      <div class="cell"><div class="adm-between" style="gap:8px;align-items:flex-start"><div style="min-width:0"><b>${esc(p.user.name || "Unnamed")}</b><small>${esc(p.user.email)}</small></div><div style="text-align:right;flex:0 0 auto"><small>joined ${esc(ago(p.user.createdAt))}</small>${issue ? chip(issue.text, issue.tone) : s >= 3 ? chip("On track", "green") : chip("In progress", "mute")}</div></div>
      <div style="margin-top:8px">${prog(s)}<small style="margin-top:4px">${s ? esc(STAGES[s - 1]) + " (" + s + "/6)" : "Joined, nothing started"}${contactedAt(p.user.id) ? " · emailed " + esc(ago(contactedAt(p.user.id))) : ""}</small></div></div></div>`;

    let detail = "";
    if (sel) {
      const s = stageOf(sel), issue = issueOf(sel), ev = userEvents(sel), draft = inquiryDraft(sel, issue), ca = contactedAt(sel.user.id);
      detail = `<div id="actDetail" class="adm-card adm-stack" style="gap:16px">
        <div class="adm-between" style="align-items:flex-start;gap:10px"><div style="min-width:0"><h2 class="adm-h2">${esc(sel.user.name || "Unnamed")}</h2><div class="adm-muted" style="margin-top:4px;font-size:12px;overflow-wrap:anywhere">${esc(sel.user.email)}${sel.user.location ? " · " + esc(sel.user.location) : ""} · joined ${esc(ago(sel.user.createdAt))}</div></div>${issue ? chip(issue.text, issue.tone) : s >= 3 ? chip("On track", "green") : chip("In progress", "mute")}</div>
        <div><div class="adm-kicker" style="margin-bottom:8px">Progress</div>${prog(s)}<div class="stagelabels">${STAGES.map((n, i) => `<span class="${i < s ? "on" : ""}">${n}</span>`).join("")}</div></div>
        <div class="kv"><div><div class="k">Stage</div><div class="v">${s ? esc(STAGES[s - 1]) : "Joined"}</div></div><div><div class="k">Level</div><div class="v">${sel.cap.level.level} · ${esc(sel.cap.level.name)}</div></div><div><div class="k">Reservations</div><div class="v">${sel.res.length}</div></div><div><div class="k">Approved reports</div><div class="v">${sel.cap.approved}</div></div></div>
        <div><div class="adm-kicker" style="margin-bottom:8px">History</div><div class="tl">${ev.length ? ev.map(e => `<div class="tl-i"><span class="dot ${e.tone}"></span><div><div>${esc(e.text)}</div><small title="${esc(new Date(e.at).toLocaleString())}">${esc(ago(e.at))} · ${esc(new Date(e.at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }))}</small></div></div>`).join("") : '<div class="adm-muted">No recorded activity.</div>'}</div></div>
        <div class="inq"><div class="adm-between" style="align-items:center"><div class="adm-kicker">Ask what the issue is</div>${ca ? chip("Emailed " + ago(ca), "green") : ""}</div>
          <p class="adm-muted" style="font-size:12px;margin:6px 0 10px">Pre-written for this person's situation. Edit it, then open it in your email app or Gmail. It sends from your own mailbox, so replies come straight to you.</p>
          <label class="adm-kicker" for="inqSubject" style="display:block;margin-bottom:4px">Subject</label><input id="inqSubject" class="adm-search" style="max-width:none;width:100%" value="${esc(draft.subject)}" />
          <label class="adm-kicker" for="inqBody" style="display:block;margin:10px 0 4px">Message</label><textarea id="inqBody" class="adm-search" rows="10" style="max-width:none;width:100%;line-height:1.5;font-family:inherit">${esc(draft.body)}</textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="abtn pri" data-act="inq-gmail" data-id="${esc(sel.user.id)}">Open in Gmail</button><button type="button" class="abtn" data-act="inq-mail" data-id="${esc(sel.user.id)}">Open in email app</button><button type="button" class="abtn" data-act="inq-copy" data-id="${esc(sel.user.id)}">Copy</button></div>
          <p class="adm-muted" style="font-size:11px;margin:8px 0 0">"Emailed" is remembered on this device only.</p></div></div>`;
    }
    const feed = evAll.slice(0, 40).map(e => `<div class="tl-i" data-act="sel" data-kind="activity" data-id="${esc(e.p.user.id)}" style="cursor:pointer"><span class="dot ${e.tone}"></span><div style="min-width:0"><div><b>${esc(e.p.user.name || "Unnamed")}</b> · ${esc(e.text)}</div><small>${esc(ago(e.at))}</small></div></div>`).join("");
    return `${head("Activity", "Activity", "Everyone who joined in the " + winLabel + ", how far each person got, and a quick way to ask what went wrong.")}
      <div class="adm-pills">${[["24h", "Last 24 hours"], ["7d", "Last 7 days"], ["all", "All time"]].map(([k, l]) => `<button type="button" class="adm-pill ${win === k ? "on" : ""}" data-act="filter" data-kind="actwin" data-val="${k}">${l}</button>`).join("")}</div>
      <div class="adm-stats">${tile("Joined", joined.length, winLabel)}${tile("Became certified", evCount("Became a certified"), winLabel)}${tile("Reservations", evCount("Reserved:"), winLabel)}${tile("Reports submitted", evCount("Submitted report"), winLabel)}</div>
      <div class="adm-pills">${[["all", "Everyone", counts.all], ["stuck", "Needs follow-up", counts.stuck], ["notcert", "Not certified", counts.notcert], ["certified", "Certified", counts.cert]].map(([k, l, n]) => `<button type="button" class="adm-pill ${seg === k ? "on" : ""}" data-act="filter" data-kind="activity" data-val="${k}">${l} ${n}</button>`).join("")}</div>
      ${rows.length ? `<div class="adm-split"><div class="l adm-stack" style="flex:1 1 320px;gap:10px"><div class="tbl">${rows.map(row).join("")}</div></div><div class="r">${detail}</div></div>` : empty("Nobody joined in the " + winLabel + (seg !== "all" ? " matching this filter" : "") + ". Try a longer window.")}
      <div class="adm-card"><div class="adm-between" style="align-items:center"><h2 class="adm-h2">Live activity feed</h2><span class="adm-muted" style="font-size:12px">${evAll.length} events · ${winLabel}</span></div><div class="tl" style="margin-top:12px">${feed || '<div class="adm-muted">Nothing yet in this window.</div>'}</div></div>`;
  }

  function reviewers() {
    const q = state.q;
    const rows = state.all.filter(p => match(q, p.user.name, p.user.email));
    const sel = rows.find(p => p.user.id === state.sel.reviewers) || rows[0];
    const balance = (p) => p.res.filter(x => x.r.status === "approved").reduce((t, x) => t + (x.r.reward || 0), 0) + ((p.data.adjustments || []).reduce((t, a) => t + a.amount, 0));
    const label = (p) => p.cert ? ({ certified: ["Certified", "green"], pending_review: ["Verifying", "amber"], rejected: ["Needs changes", "red"], in_progress: ["In progress", "mute"] }[p.cert.status] || ["—", "mute"]) : ["No application", "mute"];
    const row = (p) => { const l = label(p); return `<div class="tr ${sel && sel.user.id === p.user.id ? "on" : ""}">
      <div class="cell full"><b>${esc(p.user.name)}${p.user.disabled ? ' ' + chip("Deactivated", "red") : ""}</b><small>${esc(p.user.email)}</small></div>
      <div class="cell"><span class="lbl">Certification</span>${chip(l[0], l[1])}</div>
      <div class="cell"><span class="lbl">Level</span>${p.cap.level.level} · ${esc(p.cap.level.name)}${p.user.levelOverride != null ? " *" : ""}</div>
      <div class="cell"><span class="lbl">Approved</span>${p.cap.approved}</div>
      <div class="cell"><span class="lbl">Balance</span>${money(balance(p))}</div></div>`; };
    let detail = "";
    if (sel) {
      const l = label(sel), reps = sel.res.filter(x => x.r.report);
      detail = `<div class="adm-card adm-stack" style="gap:16px"><div class="adm-between" style="align-items:center"><div><h2 class="adm-h2">${esc(sel.user.name)}</h2><div class="adm-muted" style="margin-top:4px;font-size:12px">${esc(sel.user.email)}${sel.user.location ? " · " + esc(sel.user.location) : ""} · joined ${esc(ago(sel.user.createdAt))}</div></div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${sel.user.disabled ? chip("Deactivated", "red") : ""}${chip(l[0], l[1])}</div></div>
        <div class="kv"><div><div class="k">Level</div><div class="v">${sel.cap.level.level} · ${esc(sel.cap.level.name)}${sel.user.levelOverride != null ? " (set by admin)" : ""}</div></div><div><div class="k">Approved</div><div class="v">${sel.cap.approved}</div></div><div><div class="k">Balance</div><div class="v">${money(balance(sel))}</div></div><div><div class="k">Open reservations</div><div class="v">${sel.cap.open} of ${sel.cap.maxOpen}</div></div><div><div class="k">Applications (24 h)</div><div class="v">${sel.cap.usedToday} of ${sel.cap.dailyLimit}</div></div></div>
        ${reps.length ? `<div><div class="adm-kicker" style="margin-bottom:6px">Reports</div>${reps.map(x => `<div class="rule"><span>${esc(repCode(x))} · ${esc(repTitle(x))}</span><span>${esc({ submitted: "In review", approved: "Approved", rejected: "Needs changes" }[x.r.status] || x.r.status)}</span></div>`).join("")}</div>` : `<div class="adm-muted">No reports submitted yet.</div>`}
        ${sel.tickets.length ? `<div class="adm-muted">${sel.tickets.length} support ${sel.tickets.length === 1 ? "request" : "requests"} · <a href="#support" style="font-weight:600;color:#98C46E">Open Support</a></div>` : ""}
        ${accountActions(sel, balance(sel))}</div>`;
    }
    return `${head("Reviewers", "Reviewers", "Every account created on this site, with level, approved reports and balance.")}
      ${rows.length ? `<div class="adm-split"><div class="l adm-stack" style="flex:1 1 320px;gap:10px"><div class="tbl tbl-rev"><div class="tr head"><span>Reviewer</span><span>Certification</span><span>Level</span><span>Approved</span><span>Balance</span></div>${rows.map(r => row(r).replace('class="tr', 'data-act="sel" data-kind="reviewers" data-id="' + esc(r.user.id) + '" style="cursor:pointer" class="tr')).join("")}</div></div><div class="r">${detail}</div></div>` : empty(state.all.length ? "No reviewers match your search." : "No reviewer accounts yet. They appear here when people register.")}`;
  }

  /* ---------- SUPPORT ---------- */
  const QUICK = ["Payment verified", "Send your receipt", "Report approved", "Reservation cancelled"];
  const QUICK_TEXT = {
    "Payment verified": "Your payment is verified and your certificate is now in your dashboard.",
    "Send your receipt": "Please send the payment reference from your receipt so we can find your payment.",
    "Report approved": "Your report is approved and the reward is now in your balance.",
    "Reservation cancelled": "Your reservation is cancelled. You can reserve another brief whenever you are ready."
  };
  function support(L) {
    const f = state.filter.support, q = state.q;
    const src = f === "open" ? L.openT : L.answered;
    const rows = src.filter(x => match(q, x.t.topic, x.t.message, x.p.user.name));
    const sel = rows.find(x => x.p.user.id + "|" + x.t.id === state.sel.support) || rows[0];
    const item = (x) => `<button type="button" class="item ${sel && sel.t.id === x.t.id ? "on" : ""}" data-act="sel" data-kind="support" data-id="${esc(x.p.user.id + "|" + x.t.id)}"><div class="t"><span>${esc(x.t.topic)}</span>${mins(x.t.createdAt) > 1440 && f === "open" ? chip(short(x.t.createdAt), "amber") : `<span class="adm-muted">${esc(short(x.t.createdAt))}</span>`}</div><div class="s">${esc(x.p.user.name)} · “${esc(x.t.message.length > 44 ? x.t.message.slice(0, 44) + "…" : x.t.message)}”</div></button>`;
    let detail = "";
    if (sel) {
      const t = sel.t, key = "tk:" + sel.p.user.id + "|" + t.id, ref = sel.p.cert && sel.p.cert.payment && sel.p.cert.payment.ref;
      detail = `<div class="adm-card adm-stack" style="gap:16px">
        <div class="adm-between"><div style="min-width:0"><h2 class="adm-h2">${esc(t.topic)}</h2><div class="adm-muted" style="margin-top:4px;font-size:12px;overflow-wrap:anywhere">${esc(sel.p.user.name)} · ${esc(sel.p.user.email)}${ref ? " · Reference " + esc(ref) : ""} · Level ${sel.p.cap.level.level}</div></div>${t.status === "answered" ? chip("Answered", "green") : chip("Open", "amber")}</div>
        <div class="adm-stack" style="gap:10px"><div class="bubble in">${esc(t.message)}<small>${esc(first(sel.p.user.name))} · ${esc(dayTime(t.createdAt))}</small></div>${(t.replies || []).map(r => `<div class="bubble out">${esc(r.text)}<small>${esc(r.from === "staff" ? first(state.admin.name) : first(sel.p.user.name))} · ${esc(dayTime(r.at))}</small></div>`).join("")}</div>
        <div><div class="adm-kicker" style="margin-bottom:8px">Quick replies</div><div style="display:flex;flex-wrap:wrap;gap:8px">${QUICK.map(k => `<button type="button" class="quick" data-act="quick" data-key="${esc(key)}" data-q="${esc(k)}">${esc(k)}</button>`).join("")}</div></div>
        <textarea class="afield" data-note="${esc(key)}" placeholder="Write a reply…" aria-label="Reply">${esc(state.notes[key] || "")}</textarea>
        <div class="adm-actions"><button type="button" class="abtn pri" data-act="reply" data-uid="${esc(sel.p.user.id)}" data-id="${esc(t.id)}" data-key="${esc(key)}">Send reply</button>${t.status === "answered" ? `<button type="button" class="abtn" data-act="reopen" data-uid="${esc(sel.p.user.id)}" data-id="${esc(t.id)}">Reopen</button>` : `<button type="button" class="abtn" data-act="answered" data-uid="${esc(sel.p.user.id)}" data-id="${esc(t.id)}">Mark answered</button>`}</div>
      </div>`;
    }
    return `${head("Support", "Support inbox")}
      ${pills("support", [["open", "Open", L.openT.length], ["answered", "Answered", L.answered.length]])}
      ${rows.length ? `<div class="adm-split"><div class="l adm-stack" style="gap:10px">${rows.map(item).join("")}</div><div class="r">${detail}</div></div>` : empty(f === "open" ? "No open requests. New ones from the reviewer dashboard appear here." : "No answered requests yet.")}`;
  }

  /* ---------- SETTINGS ---------- */
  function settings() {
    const R = Opportunities.rules(), cfg = Admin.config(), c = cfg.cert || {};
    return `${head("Settings", "Settings", "Rules and details used across the site. Changes apply to everyone on the next page load.")}
      <form class="adm-card adm-stack" data-form="settings" novalidate style="gap:16px;max-width:720px">
        <h2 class="adm-h2">Opportunity rules</h2>
        <div class="arow">
          <div><label class="alabel" for="sBudget">Budget per brief (USD)</label><input id="sBudget" name="budget" class="afield" inputmode="decimal" value="${esc(R.budget)}" /><div class="ahint">Slots = budget ÷ reward.</div></div>
          <div><label class="alabel" for="sActive">Briefs shown on homepage</label><input id="sActive" name="activeCount" class="afield" inputmode="numeric" value="${esc(R.activeCount)}" /></div>
          <div><label class="alabel" for="sDaily">Applications per 24 hours</label><input id="sDaily" name="dailyLimit" class="afield" inputmode="numeric" value="${esc(R.dailyLimit)}" /></div>
        </div>
        <h2 class="adm-h2" style="margin-top:4px">Reviews &amp; payouts</h2>
        <div class="arow">
          <div><label class="alabel" for="sMinW">Review minimum (words)</label><input id="sMinW" name="minWords" class="afield" inputmode="numeric" value="${esc(SR.Limits.minWords)}" /></div>
          <div><label class="alabel" for="sMaxW">Review maximum (words)</label><input id="sMaxW" name="maxWords" class="afield" inputmode="numeric" value="${esc(SR.Limits.maxWords)}" /></div>
          <div><label class="alabel" for="sMinP">Minimum withdrawal (USD)</label><input id="sMinP" name="minPayout" class="afield" inputmode="decimal" value="${esc(SR.Limits.minPayout)}" /></div>
        </div>
        <h2 class="adm-h2" style="margin-top:4px">Certification &amp; payments</h2>
        <div class="arow">
          <div><label class="alabel" for="sPrice">Certificate fee (USD)</label><input id="sPrice" name="price" class="afield" inputmode="decimal" value="${esc(CERT_CONFIG.price)}" /></div>
          <div><label class="alabel" for="sSupport">Support email</label><input id="sSupport" name="supportEmail" class="afield" type="email" value="${esc(CERT_CONFIG.supportEmail || "")}" placeholder="support@yourdomain.com" /></div>
        </div>
        <div><label class="alabel" for="sCheckout">Checkout link</label><input id="sCheckout" name="checkoutUrl" class="afield" value="${esc(CERT_CONFIG.checkoutUrl || "")}" placeholder="https://…" /></div>
        <div><label class="alabel" for="sDash">Payment dashboard link (optional)</label><input id="sDash" name="dashboardUrl" class="afield" value="${esc(c.dashboardUrl || "")}" placeholder="https://…" /><div class="ahint">Adds an “Open payment dashboard” button in Payments.</div></div>
        <div class="err" id="sErr"></div>
        <div class="adm-actions"><button type="submit" class="abtn pri">Save settings</button></div>
      </form>
      <div class="adm-card" style="max-width:720px"><h2 class="adm-h2">Reviewer levels</h2><div class="adm-stack" style="margin-top:10px;gap:10px;font-size:12px">${R.levels.map(l => `<div><b>Level ${l.level} · ${esc(l.name)}</b><br><span class="adm-muted">${l.minApproved} approved · ${l.maxOpen} open · up to $${l.maxReward}</span></div>`).join("")}</div><p class="adm-sub" style="font-size:12px">Levels are set in js/briefs.js.</p></div>`;
  }

  /* ---------- actions ---------- */
  async function run(fn, okMsg) {
    if (state.busy) return; state.busy = true;
    try { await fn(); await load(); render(); if (okMsg) toast(okMsg); }
    catch (e) { toast(e.message || "Something went wrong"); }
    finally { state.busy = false; }
  }
  function flashReload(msg) { try { sessionStorage.setItem("sr_admin_flash", msg); } catch (e) {} location.reload(); }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]"); if (!t) return;
    const act = t.dataset.act, id = t.dataset.id, d = t.dataset;
    const desk = window.matchMedia("(min-width: 1024px)").matches;
    if (act === "menu-open") {
      if (desk) { document.body.classList.remove("side-off"); try { localStorage.setItem("sr_admin_side", "0"); } catch (x) {} return; }
      $("side").classList.add("open"); $("scrim").classList.add("open"); return;
    }
    if (act === "menu-close") {
      if (desk) { document.body.classList.add("side-off"); try { localStorage.setItem("sr_admin_side", "1"); } catch (x) {} return; }
      $("side").classList.remove("open"); $("scrim").classList.remove("open"); return;
    }
    if (act === "logout") { Api.logout().then(() => location.reload()); return; }
    if (act === "login-tab") { gateMode = d.mode; renderGate(); return; }
    if (act === "cc-save") { saveCountries(); return; }
    if (act === "cc-add") { const k = (($("ccNew") || {}).value || "").trim().toUpperCase(); if (/^[A-Z]{2}$/.test(k) && !CTRY.rows[k]) { document.querySelectorAll("[data-cc]").forEach(el => { const kk = el.dataset.cc; CTRY.rows[kk] = Object.fromEntries([...el.querySelectorAll("[data-f]")].map(i => [i.dataset.f, i.value])); }); CTRY.rows[k] = {}; render(); } return; }
    if (act === "filter") { state.filter[d.kind] = d.val; state.sel[d.kind] = null; render(); return; }
    if (act === "sel") { state.sel[d.kind] = id; state.reqOpen = null; state.acct = null; render(); if (d.kind === "activity") { const el = $("actDetail"); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "nearest" }); } return; }
    if (act === "inq-mail" || act === "inq-gmail" || act === "inq-copy") { inquiry(act, id); return; }
    if (act === "go") { state.sel[d.view] = id; if (d.view === "payments") state.filter.payments = "waiting"; if (d.view === "reports") state.filter.reports = "review"; if (d.view === "support") state.filter.support = "open"; if (d.view === "payouts") state.filter.payouts = "pending"; if (location.hash.slice(1) === d.view) { render(); } else location.hash = d.view; return; }
    if (act === "activate-user") return run(async () => { const r = await SR.sb.rpc("admin_activate_user", { p_user: id }); if (r.error) throw new Error(r.error.message); }, "User activated. Certified with full access.");
    if (act === "verify") return run(() => Admin.verifyPayment(id), "Payment verified. Certificate issued.");
    if (act === "notfound") return run(() => Admin.paymentNotFound(id), "Marked not found. The applicant can enter the reference again.");
    if (act === "req-open") { state.reqOpen = id; render(); return; }
    if (act === "req-cancel") { state.reqOpen = null; render(); return; }
    if (act === "req-send") { const key = "cert:" + id; return run(async () => { await Admin.requestCertChanges(id, state.notes[key]); state.reqOpen = null; delete state.notes[key]; }, "Note sent to the applicant."); }
    if (act === "cooldown") return run(() => Admin.clearCooldown(id), "Test wait reset.");
    if (act === "rubric") { const k = d.key + ":rub", i = Number(d.i), cur = state.notes[k] || []; state.notes[k] = cur.includes(i) ? cur.filter(x => x !== i) : cur.concat(i); render(); return; }
    if (act === "approve") return run(async () => { await Admin.approveReport(d.uid, Number(d.job), state.notes[d.key + ":rub"] || []); delete state.notes[d.key]; }, "Report approved and reward credited.");
    if (act === "changes") return run(async () => { await Admin.requestReportChanges(d.uid, Number(d.job), state.notes[d.key]); delete state.notes[d.key]; }, "Change request sent.");
    if (act === "quick") { state.notes[d.key] = QUICK_TEXT[d.q] || d.q; render(); return; }
    if (act === "reply") return run(async () => { await Admin.replyTicket(d.uid, id, state.notes[d.key]); delete state.notes[d.key]; state.filter.support = "answered"; state.sel.support = d.uid + "|" + id; }, "Reply sent.");
    if (act === "answered") return run(() => Admin.setTicketStatus(d.uid, id, "answered"), "Marked answered.");
    if (act === "reopen") return run(() => Admin.setTicketStatus(d.uid, id, "open"), "Request reopened.");
    if (act === "wd-paid") return run(async () => { await Admin.processWithdrawal(Number(id), "paid", state.notes[d.key + ":ref"], state.notes[d.key]); delete state.notes[d.key]; delete state.notes[d.key + ":ref"]; }, "Marked as paid.");
    if (act === "wd-reject") return run(async () => { await Admin.processWithdrawal(Number(id), "rejected", "", state.notes[d.key]); delete state.notes[d.key]; }, "Marked as not paid. The amount is back in the reviewer's balance.");
    if (act === "acct-open") { state.acct = { id, kind: d.kind }; render(); return; }
    if (act === "acct-cancel") { state.acct = null; render(); return; }
    if (act === "acct-disable") return run(async () => { await Admin.setDisabled(id, true, state.notes["dn:" + id]); delete state.notes["dn:" + id]; state.acct = null; }, "Account deactivated. They are signed out.");
    if (act === "acct-enable") return run(() => Admin.setDisabled(id, false), "Account reactivated.");
    if (act === "acct-level") return run(async () => { await Admin.setLevel(id, state.notes["lvl:" + id]); delete state.notes["lvl:" + id]; }, "Level saved.");
    if (act === "acct-credit" || act === "acct-debit") {
      const raw = String(state.notes["ba:" + id] || "").replace(",", ".").trim(), n = Number(raw);
      if (!raw || !isFinite(n) || n <= 0) { toast("Enter an amount greater than zero."); return; }
      const sign = act === "acct-debit" ? -1 : 1;
      return run(async () => { await Admin.adjustBalance(id, sign * n, state.notes["bn:" + id]); delete state.notes["ba:" + id]; delete state.notes["bn:" + id]; }, sign > 0 ? "Balance credited." : "Balance debited.");
    }
    if (act === "acct-revoke") return run(async () => { await Admin.revokeCertification(id, state.notes["rv:" + id]); delete state.notes["rv:" + id]; state.acct = null; }, "Certification revoked. They are back at the payment step.");
    if (act === "brief-new") { state.editing = "new"; render(); return; }
    if (act === "brief-edit") { state.editing = Number(id); render(); return; }
    if (act === "brief-close") { state.editing = null; render(); return; }
    if (act === "brief-move") { Admin.moveBrief(Number(id), Number(d.dir)).then(() => flashReload("Queue order updated.")).catch(er => toast(er.message)); return; }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "q") { state.q = e.target.value.trim().toLowerCase(); render(); return; }
    if (e.target.dataset && e.target.dataset.note) state.notes[e.target.dataset.note] = e.target.value;
  });

  document.addEventListener("submit", (e) => {
    const f = e.target.closest("form[data-form]"); if (!f) return; e.preventDefault();
    if (f.dataset.form === "brief") return saveBrief(f);
    if (f.dataset.form === "settings") return saveSettings(f);
    if (f.dataset.form === "gate") return submitGate(f);
  });

  function num(v) { const n = Number(String(v).replace(",", ".").trim()); return Number.isFinite(n) ? n : NaN; }
  async function saveBrief(f) {
    const v = (n) => f.elements[n] ? f.elements[n].value.trim() : "", err = $("bErr"), R = Opportunities.rules();
    const reward = num(v("reward")), slotsRaw = v("slots"), slots = slotsRaw === "" ? null : Number(slotsRaw);
    if (v("title").length < 3) { err.textContent = "Enter a title."; return; }
    if (!(reward >= 1 && reward <= 6)) { err.textContent = "Reward must be between $1 and $6."; return; }
    if (slots !== null && !(Number.isInteger(slots) && slots >= 1 && slots <= 200)) { err.textContent = "Slots must be a whole number, or blank for automatic."; return; }
    const fields = { title: v("title"), reward, mode: v("mode"), summary: v("summary"), deliverable: v("deliverable"), image: v("image"), requirements: v("requirements").split("\n").map(s => s.trim()).filter(Boolean) };
    if (slots !== null) fields.slots = slots;
    try {
      if (state.editing === "new") {
        if (!fields.summary || !fields.deliverable || !fields.requirements.length) { err.textContent = "Add a summary, a deliverable and at least one rubric point."; return; }
        const cat = v("category"); fields.category = cat; fields.categoryLabel = (CATEGORIES.find(c => c[0] === cat) || [])[1] || "Hospitality"; fields.mode = fields.mode || "Remote Portfolio Audit";
        if (slots === null) delete fields.slots; else fields.slots = slots;
        await Admin.addBrief(fields);
      } else {
        const id = state.editing, prev = Admin.config().edits && Admin.config().edits[id];
        if (slots === null && prev && prev.slots) fields.slots = null;
        fields.paused = !!(f.elements.paused && f.elements.paused.checked);
        await Admin.editBrief(id, fields);
      }
      flashReload("Brief saved.");
    } catch (er) { err.textContent = er.message; }
  }
  async function saveSettings(f) {
    const v = (n) => f.elements[n].value.trim(), err = $("sErr");
    const budget = num(v("budget")), active = Number(v("activeCount")), daily = Number(v("dailyLimit")), price = num(v("price"));
    if (!(budget >= 6 && budget <= 500)) { err.textContent = "Budget must be between $6 and $500."; return; }
    if (!(Number.isInteger(active) && active >= 1 && active <= 40)) { err.textContent = "Briefs on the homepage must be a whole number from 1 to 40."; return; }
    if (!(Number.isInteger(daily) && daily >= 1 && daily <= 50)) { err.textContent = "Applications per day must be a whole number from 1 to 50."; return; }
    const minW = Number(v("minWords")), maxW = Number(v("maxWords")), minP = num(v("minPayout"));
    if (!(Number.isInteger(minW) && Number.isInteger(maxW) && minW >= 20 && maxW > minW && maxW <= 2000)) { err.textContent = "Word limits must be whole numbers, with the maximum above the minimum."; return; }
    if (!(minP >= 1 && minP <= 1000)) { err.textContent = "Enter a minimum withdrawal between $1 and $1000."; return; }
    if (!(price > 0 && price <= 100)) { err.textContent = "Enter a certificate fee between $0.01 and $100."; return; }
    if (v("supportEmail") && !window.SR.EMAIL_RE.test(v("supportEmail"))) { err.textContent = "Enter a valid support email."; return; }
    for (const n of ["checkoutUrl", "dashboardUrl"]) { if (v(n) && !/^https:\/\/\S+$/.test(v(n))) { err.textContent = "Links must start with https://"; return; } }
    try { await Admin.saveRules({ budget, activeCount: active, dailyLimit: daily }, { price, supportEmail: v("supportEmail"), checkoutUrl: v("checkoutUrl"), dashboardUrl: v("dashboardUrl") }, { minWords: minW, maxWords: maxW, minPayout: minP }); flashReload("Settings saved."); }
    catch (er) { err.textContent = er.message; }
  }

  /* ---------- sign-in gate ---------- */
  let gateMode = "login", gateNote = "";
  async function renderGate() {
    const g = $("gate"); g.hidden = false; $("app").hidden = true;
    const configured = await Admin.isConfigured(), me = await Api.me();
    if (!configured && gateMode === "login" && !me) gateMode = "login";
    const denied = me && configured;
    g.innerHTML = `<div class="w-full max-w-md">
      <div class="flex items-center gap-2.5 justify-center mb-6"><span class="w-9 h-9 rounded-full bg-forest text-brass-light flex items-center justify-center font-serif text-xl font-semibold">S</span><span class="font-serif text-2xl font-semibold text-forest">Stay<span class="text-brass">Review</span></span></div>
      <div class="bg-ivory border border-sand rounded-2xl p-6 sm:p-8 shadow-editorial">
        <div class="adm-eyebrow">Admin</div>
        ${denied ? `<h1 class="font-serif text-2xl text-forest mt-1">No admin access</h1><p class="text-xs text-muted mt-2 leading-relaxed">You are signed in as ${esc(me.email)}, which is not an admin account. Log out to use a different one.</p><button type="button" class="btn-primary w-full mt-5 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider" data-act="logout">Log out</button>`
        : `<h1 class="font-serif text-2xl text-forest mt-1">${configured ? "Admin sign in" : "Set up admin access"}</h1>
        <p class="text-xs text-muted mt-2 leading-relaxed">${configured ? "Sign in with your admin account." : "No admin exists yet. The account you use here becomes the admin."}</p>
        ${!configured ? `<div class="flex gap-2 mt-4"><button type="button" data-act="login-tab" data-mode="register" class="adm-pill ${gateMode === "register" ? "on" : ""}">New account</button><button type="button" data-act="login-tab" data-mode="login" class="adm-pill ${gateMode === "login" ? "on" : ""}">I have an account</button></div>` : ""}
        <form data-form="gate" class="space-y-3 mt-4" novalidate>
          ${!configured && gateMode === "register" ? `<div><label class="field-label" for="gName">Full name</label><input id="gName" name="name" class="field" autocomplete="name" /></div>` : ""}
          <div><label class="field-label" for="gEmail">Email</label><input id="gEmail" name="email" type="email" class="field" autocomplete="email" /></div>
          <div><label class="field-label" for="gPass">Password</label><input id="gPass" name="password" type="password" class="field" autocomplete="${gateMode === "register" && !configured ? "new-password" : "current-password"}" /></div>
          <div class="field-error" id="gErr">${esc(gateNote)}</div>
          <button type="submit" class="btn-primary w-full py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">${configured ? "Sign in" : gateMode === "register" ? "Create admin account" : "Sign in and set as admin"}</button>
        </form>`}
      </div>
      <p class="text-[11px] text-muted text-center mt-4 leading-relaxed">Admin access is stored in this browser. Account roles move to the server with the backend.</p>
    </div>`;
  }
  async function submitGate(f) {
    const err = $("gErr"), btn = f.querySelector("button[type=submit]"); err.textContent = ""; btn.disabled = true;
    try {
      const configured = await Admin.isConfigured(), email = f.elements.email.value, pw = f.elements.password.value;
      let user;
      if (!configured && gateMode === "register") user = await Api.register({ name: f.elements.name.value, email, password: pw });
      else user = await Api.login(email, pw);
      if (!configured) await Admin.claimFirstAdmin(user.id);
      gateNote = ""; await start();
    } catch (er) { err.textContent = er.message; btn.disabled = false; }
  }

  /* ---------- boot ---------- */
  function route() {
    const h = location.hash.slice(1); state.view = VIEWS.some(v => v[0] === h) ? h : "overview"; state.reqOpen = null; state.q = ""; $("q").value = "";
    $("side").classList.remove("open"); $("scrim").classList.remove("open");
    render(); window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", () => { if (!$("app").hidden) route(); });

  async function start() {
    const admin = await Admin.currentAdmin();
    if (!admin) { try { const m = await Api.me(); if (m && m.adminScope === "mw") { location.replace("/mw-admin"); return; } } catch (e) {} await renderGate(); return; }
    state.admin = admin; $("gate").hidden = true; $("app").hidden = false; $("meName").textContent = admin.name;
    await load(); route();
    let flash = null; try { flash = sessionStorage.getItem("sr_admin_flash"); sessionStorage.removeItem("sr_admin_flash"); } catch (e) {}
    if (flash) toast(flash);
    setInterval(async () => {
      const a = document.activeElement; if (a && (a.tagName === "TEXTAREA" || a.tagName === "INPUT" || a.tagName === "SELECT") && a.id !== "q") return;
      if (state.busy || document.hidden) return;
      try { await load(); render(); } catch (e) {}
    }, 20000);
  }
  start().catch(e => { $("gate").hidden = false; $("gate").innerHTML = '<div style="padding:24px;font-family:sans-serif">Something went wrong loading the admin panel: ' + esc(e.message) + '</div>'; });
})();
