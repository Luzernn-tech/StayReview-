/* StayReview — Reviewer Dashboard (uses core.js, briefs.js, certificate.js, help.js). */
(function () {
  "use strict";
  const { Api, CERT_CONFIG, priceText } = window.SR;
  const BRIEFS = window.SR_BRIEFS || [];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* withdrawal helpers: balances are stored in USD; in local mode the user types local currency */
  const wdRate = () => (window.SR && SR.localMode && window.SR_REGION && SR_REGION.cfg && SR_REGION.cfg.usdRate) ? Number(SR_REGION.cfg.usdRate) : 1;
  const wdCur = () => (wdRate() !== 1 && window.SR_REGION) ? SR_REGION.cfg.currency : "USD";
  const feeUsd = (amt, b) => { const r = Number(b.feeRate || 129), kes = Math.round(Number(amt) * r); let f = 0; (b.tiers || []).forEach(t => { if (kes >= Number(t[0])) f = Number(t[1]); }); return Math.round(f / r * 10000) / 10000; };
  const money = (n) => (window.SR && SR.fmt) ? SR.fmt(n) : "$" + Number(n || 0).toFixed(2);
  const fmtDate = (iso) => { try { return new Date(iso && iso.length === 10 ? iso + "T00:00:00" : iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); } catch (e) { return iso || "—"; } };
  const brief = (id) => BRIEFS.find(b => String(b.id) === String(id));

  const SECTIONS = [["overview", "Overview"], ["reservations", "Reservations"], ["earnings", "Earnings"], ["payouts", "Payouts"], ["referrals", "Invite"], ["certificate", "Certificate"], ["support", "Support"], ["profile", "Profile"]];
const ICONS = {"overview": "M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z", "reservations": "M4 6h16M4 12h16M4 18h10", "earnings": "M3 17l6-6 4 4 8-8M15 7h6v6", "payouts": "M3 7h18v12H3zM3 11h18M16 15h2", "referrals": "M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 21a8 8 0 0116 0", "certificate": "M12 15a6 6 0 100-12 6 6 0 000 12zM8 14l-2 7 6-3 6 3-2-7", "support": "M21 12a9 9 0 11-4-7.5L21 3v6h-6", "profile": "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0"};
  const MOBILE_TABS = ["overview", "reservations", "payouts", "profile"];
  const svg = (id) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[id] || ICONS.overview}"/></svg>`;
  const STATUS = {
    reserved: ["Reserved", "bg-brass/15 text-brass-dark"],
    submitted: ["In review", "bg-sage/20 text-forest"],
    approved: ["Approved", "bg-forest text-white"],
    rejected: ["Needs changes", "bg-[#b4483c]/15 text-[#b4483c]"]
  };
  const pill = (s) => { const m = STATUS[s] || STATUS.reserved; return `<span class="badge ${m[1]}">${m[0]}</span>`; };

  const state = { user: null, data: null, tickets: [], section: "overview", open: null, filter: "all", prefillTopic: "", bal: null, pay: null, addAcc: false, removing: null, method: "mobile" };

  let toastTimer = null;
  function toast(msg) {
    $("toastMessage").textContent = msg;
    const t = $("toastNotification");
    t.classList.remove("opacity-0", "translate-y-3"); t.classList.add("opacity-100", "translate-y-0");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.classList.add("opacity-0", "translate-y-3"); t.classList.remove("opacity-100", "translate-y-0"); }, 3200);
  }

  /* ---------- derived data ---------- */
  const certStatus = () => (state.data.cert ? state.data.cert.status : "none");
  const isCertified = () => certStatus() === "certified";
  function reservations() {
    return Object.entries(state.data.reservations || {}).map(([id, r]) => {
      const b = brief(id) || {};
      return { id, r, title: r.title || b.title || "Brief " + id, code: r.code || b.code || "", reward: r.reward != null ? r.reward : (b.reward || 0), image: b.image, mode: b.mode, brief: b };
    }).sort((a, b) => new Date(b.r.createdAt) - new Date(a.r.createdAt));
  }
  function savedBriefs() {
    const res = state.data.reservations || {};
    return (state.data.saved || []).map(id => ({ id, b: brief(id) })).filter(x => x.b).map(x => ({ id: String(x.id), b: x.b, reserved: !!res[x.id] || !!res[String(x.id)] }));
  }
  function totals() {
    const list = reservations(), sum = (st) => list.filter(x => x.r.status === st).reduce((t, x) => t + x.reward, 0);
    return { balance: sum("approved"), pending: sum("submitted"), reservedValue: sum("reserved"), n: { reserved: list.filter(x => x.r.status === "reserved").length, submitted: list.filter(x => x.r.status === "submitted").length, approved: list.filter(x => x.r.status === "approved").length }, list };
  }

  const WN = { referral: "Referrals & bonus", reviews: "Hotel reviews" };
  const wal = (n) => (state.bal && state.bal.wallets && state.bal.wallets[n]) || null;
  const curWal = () => { const n = state.wallet || "referral"; return wal(n) ? n : "referral"; };
  /* ---------- currency converter (live rate, falls back to the site rate) ---------- */
  const fxCur = () => (window.SR_REGION && SR_REGION.cfg && SR_REGION.cfg.currency) || "USD";
  const fxBase = () => (window.SR_REGION && SR_REGION.cfg && Number(SR_REGION.cfg.usdRate)) || 1;
  function fxStored() { try { const c = JSON.parse(localStorage.getItem("sr_fx") || "null"); if (c && c.cur === fxCur() && c.rate > 0) return c; } catch (e) {} return null; }
  const fxRate = () => { const c = fxStored(); return c ? c.rate : fxBase(); };
  function fxAge(t) { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 2 ? "just now" : m < 60 ? m + " min ago" : Math.round(m / 60) + " h ago"; }
  function fxLine() { const c = fxStored(), r = fxRate(), dec = r < 20 ? 2 : 2; return "1 USD = " + fxCur() + " " + r.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (c ? " · live rate, updated " + fxAge(c.t) : " · reference rate"); }
  async function fxRefresh() {
    const cur = fxCur(); if (cur === "USD") return;
    const c = fxStored(); if (c && Date.now() - c.t < 6 * 3600e3) return;
    try {
      const r = await fetch("https://open.er-api.com/v6/latest/USD"); const j = await r.json(), v = j && j.rates && Number(j.rates[cur]);
      if (v > 0) { try { localStorage.setItem("sr_fx", JSON.stringify({ cur, rate: v, t: Date.now() })); } catch (e) {} const el = $("fxLine"); if (el) el.textContent = fxLine(); fxSync("fxL"); }
    } catch (e) {}
  }
  function fxCard() {
    const cur = fxCur(); if (cur === "USD") return "";
    setTimeout(fxRefresh, 0);
    return card(`<h2 class="font-serif text-xl text-forest mb-1">Currency converter</h2><p id="fxLine" class="text-[11px] text-muted mb-3">${esc(fxLine())}</p>
      <div class="grid grid-cols-2 gap-2"><div><label class="field-label" for="fxL">${esc(cur)}</label><input id="fxL" class="field" inputmode="decimal" placeholder="0" /></div><div><label class="field-label" for="fxU">USD</label><input id="fxU" class="field" inputmode="decimal" placeholder="0" /></div></div>
      <p class="text-[11px] text-muted mt-3 leading-relaxed">For reference only. Certificate fees and withdrawals use the StayReview rate shown at checkout.</p>`);
  }
  function fxSync(from) {
    const L = $("fxL"), U = $("fxU"); if (!L || !U) return; const r = fxRate(), num = (v) => Number(String(v).replace(/,/g, "."));
    if (from === "fxL") { const v = num(L.value); U.value = v > 0 ? (v / r).toFixed(2) : ""; }
    else { const v = num(U.value); L.value = v > 0 ? (v * r).toFixed(r < 20 ? 2 : 0) : ""; }
  }
  document.addEventListener("input", (e) => { if (e.target && (e.target.id === "fxL" || e.target.id === "fxU")) fxSync(e.target.id); });
  const balanceNow = () => state.bal ? Number(state.bal.available) : totals().balance;
  async function refreshBalance() { try { state.bal = await Api.getBalance(state.user.id); } catch (e) { state.bal = null; } }
  const stars = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
  const LIM = SR.Limits;

  /* ---------- shell ---------- */
  function renderNav() {
    const tab = ([id, label]) => `<a href="#${id}" class="${MOBILE_TABS.includes(id) ? "" : "m-hide"}" ${state.section === id ? 'aria-current="page"' : ""}>${svg(id)}<span>${id === "reservations" ? "Briefs" : id === "overview" ? "Home" : label}</span></a>`;
    const all = SECTIONS.map(tab);
    const fab = `<a href="/#opportunities" class="dash-fab" aria-label="Browse briefs"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></a>`;
    all.splice(2, 0, fab);
    $("dashNav").innerHTML = all.join("");
  }
  function go(section, fromHash) {
    state.section = SECTIONS.some(s => s[0] === section) ? section : "overview";
    /* keep the address in step with the screen, so tapping the same tab again (or Home after an in-page jump) always works */
    if (!fromHash && location.hash !== "#" + state.section) { try { history.pushState(null, "", "#" + state.section); } catch (e) {} }
    renderNav(); render();
    window.scrollTo({ top: 0 });
  }
  function render() {
    const main = $("dashMain");
    ({ overview: renderOverview, reservations: renderReservations, earnings: renderEarnings, payouts: renderPayouts, referrals: renderReferrals, certificate: renderCertificate, support: renderSupport, profile: renderProfile })[state.section](main);
  }
  const heading = (eyebrow, title, sub) => `<div><div class="text-[11px] font-bold uppercase tracking-[0.16em] text-brass-dark mb-1">${eyebrow}</div><h1 class="font-serif text-3xl text-forest">${title}</h1>${sub ? `<p class="text-sm text-muted mt-1.5 leading-relaxed">${sub}</p>` : ""}</div>`;
  const card = (inner, cls) => `<div class="bg-ivory border border-sand rounded-2xl p-5 sm:p-6 shadow-editorial ${cls || ""}">${inner}</div>`;

  /* ---------- overview ---------- */
  function certBanner() {
    const st = certStatus(), c = state.data.cert;
    const m = {
      none: ["Complete Reviewer Certification", "Certification unlocks reservations and reports. Pay the one-time " + priceText(true) + " certificate fee, which covers your personalized certificate.", "Start Certification", "/certification"],
      in_progress: ["Continue your certification", "Your progress is saved. Pick up where you left off.", "Continue", "/certification"],
      pending_review: ["Verifying your payment", "We are verifying your payment, usually in about 10 minutes. This updates by itself.", "View status", "/certification"],
      rejected: ["Your application needs changes", (c && c.decisionNote) || "Your application needs a few changes. You can start a new application whenever you are ready.", "View details", "/certification"],
      certified: ["You are a Certified Reviewer", "Certificate ID " + ((c && c.certificateId) || "—") + ". You can reserve briefs and submit reports.", "View certificate", "#certificate"]
    }[st];
    const dark = st === "certified";
    return `<div class="${dark ? "bg-forest text-white" : "bg-parchment border border-sand"} rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div><div class="font-serif text-xl ${dark ? "text-white" : "text-forest"}">${esc(m[0])}</div><p class="text-xs mt-1 leading-relaxed ${dark ? "text-parchment/80" : "text-muted"}">${esc(m[1])}</p></div>
      <a href="${m[3]}" class="${dark ? "bg-brass-dark hover:bg-brass text-white" : "btn-primary"} shrink-0 text-center px-5 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors">${m[2]}</a></div>`;
  }

  function capacityCard() {
    const c = window.SR.Opportunities.capacity(state.data);
    const bar = (label, used, max) => `<div><div class="flex items-center justify-between text-[11px] mb-1.5"><span class="text-muted">${label}</span><span class="font-semibold text-forest">${used} of ${max}</span></div><div class="h-1.5 rounded-full bg-sand overflow-hidden"><div class="h-full bg-brass" style="width:${Math.min(100, Math.round(used / max * 100))}%"></div></div></div>`;
    return card(`
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div><div class="text-[10px] font-bold uppercase tracking-wider text-muted">Your level</div><h2 class="font-serif text-xl text-forest">Level ${c.level.level} · ${esc(c.level.name)}</h2></div>
        <a href="/#opportunities" class="btn-ghost px-4 py-2 rounded-lg text-xs font-semibold">Browse opportunities</a>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${bar("Open reservations", c.open, c.maxOpen)}
        ${bar("Applications in the last 24 hours", c.usedToday, c.dailyLimit)}
      </div>
      <p class="text-[11px] text-muted leading-relaxed mt-4">Briefs up to ${money(c.maxReward)} are open to you. ${c.next ? `${c.nextNeeded} more approved ${c.nextNeeded === 1 ? "report unlocks" : "reports unlock"} Level ${c.next.level} (${esc(c.next.name)}): briefs up to ${money(c.next.maxReward)} and ${c.next.maxOpen} open reservations.` : "You are at the top level."}</p>
    `);
  }

  const usd = (n) => (window.SR && SR.localMode) ? SR.fmt(n) : "$" + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function renderOverview(main) {
    const t = totals(), first = esc(state.user.name.split(" ")[0]), balTxt = usd(balanceNow()), balI = balTxt.lastIndexOf("."), bal = balI > -1 ? [balTxt.slice(0, balI), balTxt.slice(balI + 1)] : [balTxt, ""];
    const st = certStatus(), cert = state.data.cert, certified = st === "certified";
    const list = reservations().slice(0, 6);
    const ref = state.ref;
    const refLink = ref && ref.username ? location.origin + "/register?ref=" + ref.username : "";
    const earnedRef = ref ? (ref.levels || []).reduce((a, l) => a + Number(l.earned || 0), 0) + (ref.bonus && ref.bonus.received ? Number(ref.bonus.received_usd || 0) : 0) : 0;
    const certCard = certified
      ? `<div class="dh-card lime"><div class="row"><h3>Certified Reviewer</h3><span class="dh-btn" style="background:rgba(15,26,6,.12);color:#0F1A06">Active</span></div><div class="big">${esc((cert && cert.certificateId) || "—")}</div><div class="row"><div><div class="sm">Level ${window.SR.Opportunities.capacity(state.data).level.level}</div><b>${esc(state.user.name)}</b></div><a class="dh-btn" href="#certificate">Certificate</a></div></div>`
      : `<div class="dh-card lime"><div class="row"><h3>Get started</h3></div><div class="big" style="font:700 20px/1.25 'DM Sans',sans-serif;letter-spacing:0;word-break:normal">Pay the one-time fee and your certificate is issued.</div><div class="row"><div><div class="sm">One-time fee</div><b>${priceText(true)}</b></div><a class="dh-btn" href="/certification">Pay &amp; start</a></div></div>`;
    const refCard = `<div class="dh-card lav"><div class="row"><h3>Invite &amp; earn</h3></div><div class="big" style="font:700 20px/1.25 'DM Sans',sans-serif;letter-spacing:0;word-break:normal">Earn from every reviewer you bring, 3 levels deep.</div><div class="row"><div><div class="sm">Referral earnings</div><b>${usd(earnedRef)}</b></div><a class="dh-btn" href="#referrals">Invite</a></div></div>`;
    const chip = (href, label, p) => `<a class="dh-chip" href="${href}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${p}"/></svg>${label}</a>`;
    const rows = list.length ? list.map(x => `<div class="dh-row" data-act="open-res" data-id="${esc(x.id)}"><div class="thumb">${x.image ? `<img src="${esc(x.image)}" alt="" loading="lazy" onerror="this.remove()">` : esc((x.title || "B")[0])}</div><div style="min-width:0"><div class="t">${esc(x.title)}</div><div class="s">${esc(x.code)} · ${esc(fmtDate(x.r.date))} · ${({reserved:"Reserved",submitted:"In review",approved:"Approved",rejected:"Needs changes"})[x.r.status] || ""}</div></div><div class="a ${x.r.status === "approved" ? "g" : ""}">${x.r.status === "approved" ? "+" : ""}${usd(x.reward)}</div></div>`).join("")
      : `<div class="dh-empty">${certified ? "No reservations yet." : "Reservations open once you have your certificate."}<br>${certified ? `<a href="/#opportunities">Browse briefs</a>` : `<a href="/certification">Pay &amp; start</a>`}</div>`;
    main.innerHTML = `
      <div class="dh-top"><div><div class="dh-hi">Welcome back</div><div class="dh-name">${first}</div></div><a href="#profile" class="dh-av" aria-label="Profile">${esc((state.user.name || "S")[0].toUpperCase())}</a></div>
      <div class="dh-lab">Total balance</div>
      <div class="dh-bal">${bal[0]}${bal[1] ? `<small>.${bal[1]}</small>` : ""}</div>
      <div class="dh-act">${chip("#payouts", "Withdraw", "M12 19V5M5 12l7-7 7 7")}${chip("#referrals", "Invite", "M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 21a8 8 0 0116 0")}${chip("/#opportunities", "Briefs", "M4 6h16M4 12h16M4 18h10")}${chip("#earnings", "Earnings", "M3 17l6-6 4 4 8-8")}</div>
      <div class="dh-cards">${certCard}${refCard}</div>
      <div class="dh-tiles">
        <div class="dh-tile"><div class="ic" style="background:rgba(183,241,91,.16);color:var(--d-lime)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12l5 5L20 7"/></svg></div><div class="v">${t.n.approved}</div><div class="l">Approved reports</div></div>
        <div class="dh-tile"><div class="ic" style="background:rgba(185,178,247,.18);color:var(--d-lav)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></div><div class="v">${t.n.submitted}</div><div class="l">In review · ${usd(t.pending)}</div></div>
      </div>
      ${savedBriefs().length ? `<div class="dh-sheet"><h2>Saved briefs <a href="#reservations" data-act="show-saved">${savedBriefs().length} saved</a></h2>${savedBriefs().slice(0, 3).map(x => `<div class="dh-row" data-act="show-saved"><div class="thumb">${x.b.image ? `<img src="${esc(x.b.image)}" alt="" loading="lazy" onerror="this.remove()">` : esc((x.b.title || "B")[0])}</div><div style="min-width:0"><div class="t">${esc(x.b.title || "Brief")}</div><div class="s">${esc(x.b.code || "")}</div></div><div class="amt">${money(x.b.reward || 0)}</div></div>`).join("")}</div>` : ""}
      <div class="dh-sheet"><h2>Latest activity <a href="#reservations">See all</a></h2>${rows}</div>`;
  }

  function renderReferrals(main) {
    const r = state.ref;
    if (!r) { main.innerHTML = `<div class="sk" style="height:160px"></div><div class="sk" style="height:120px;margin-top:12px"></div>`; loadRef(); return; }
    const link = r.username ? location.origin + "/register?ref=" + r.username : "";
    const lv = state.rfLevel || 1, tab = state.rfTab || "active", bn = r.bonus || {};
    const total = (r.levels || []).reduce((a, l) => a + Number(l.earned || 0), 0);
    const all = (r.recent || []).filter(x => x.level === lv);
    const act = all.filter(x => x.paid), dor = all.filter(x => !x.paid), shown = tab === "active" ? act : dor;
    const cnt = (n) => (r.levels || []).find(l => l.level === n) || { people: 0, earned: 0 };
    main.innerHTML = `
      <div><div class="dh-hi">Invite &amp; earn</div><div class="dh-name">Your referral link</div></div>
      ${r.by ? `<div class="dh-hi">Brought by <b style="color:var(--d-lime)">${esc(r.by)}</b></div>` : ""}
      <div class="rf-link"><code id="rfLink">${esc(link.replace(/^https?:\/\//, ""))}</code><button type="button" class="dh-btn" style="background:var(--d-lime);color:var(--d-ink)" data-act="copy-ref" data-v="${esc(link)}">Copy</button></div>
      <div class="dh-lab">Referral earnings</div><div class="dh-bal">${usd(total + (bn.received ? Number(bn.received_usd || 0) : 0))}</div>
      ${bn.target ? `<div class="dh-sheet" style="margin-top:12px"><h2>Welcome bonus <span style="font-weight:600;color:var(--d-lime)">${bn.received ? "Received" : usd(bn.amountUsd || 0)}</span></h2><div class="s" style="color:var(--d-mu);font-size:12px;margin-bottom:8px">${bn.received ? "You reached " + bn.target + " paid direct referrals. The bonus is in your balance." : "Reach " + bn.target + " direct referrals who pay and get certified to unlock it."}</div><div style="height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden"><div style="height:100%;width:${Math.min(100, Math.round((bn.count || 0) / bn.target * 100))}%;background:var(--d-lime);border-radius:99px"></div></div><div style="display:flex;justify-content:space-between;font-size:11px;color:var(--d-mu);margin-top:6px"><span>${Math.min(bn.count || 0, bn.target)} of ${bn.target}</span><span>${Math.max(0, bn.target - (bn.count || 0))} to go</span></div></div>` : ""}
      <div class="rf-seg">${[1, 2, 3].map(n => `<button type="button" data-rf-level="${n}" class="${n === lv ? "on" : ""}">Level ${n}<small>${cnt(n).people}</small></button>`).join("")}</div>
      <div class="dh-sheet">
        <h2>Level ${lv} <span style="font-weight:600;color:#1E8E5E">${usd(cnt(lv).earned)} earned</span></h2>
        <div class="rf-tog"><button type="button" data-rf-tab="active" class="${tab === "active" ? "on" : ""}">Active <b>${act.length}</b></button><button type="button" data-rf-tab="dormant" class="${tab === "dormant" ? "on" : ""}">Dormant <b>${dor.length}</b></button></div>
        ${shown.length ? shown.map(x => `<div class="dh-row"><div class="thumb">${esc(String(x.name || "?")[0].toUpperCase())}</div><div style="min-width:0"><div class="t">${esc(x.name || "New reviewer")}${x.username ? ` <span style="color:var(--d-mu);font-weight:500">@${esc(x.username)}</span>` : ""}</div><div class="s">${[x.paid ? "Active" : "Dormant", x.country ? esc(x.country) : "", x.joined ? "Joined " + esc(new Date(x.joined).toLocaleDateString("en-GB", { day: "numeric", month: "short" })) : ""].filter(Boolean).join(" · ")}</div></div><div class="a ${x.earned ? "g" : ""}">${x.earned ? "+" + usd(x.earned) : ""}</div></div>`).join("") : `<div class="dh-empty">${tab === "active" ? "No active members at this level yet." : "No dormant members at this level."}</div>`}
      </div>`;
  }
  async function loadRef() {
    try { const sb = window.SR.sb; try { await sb.rpc("ensure_username"); } catch (e) {} const { data } = await sb.rpc("my_referrals"); state.ref = data || { levels: [], recent: [] }; } catch (e) { state.ref = { levels: [], recent: [] }; }
    if (["referrals", "overview", "profile"].includes(state.section)) render();
  }

  /* ---------- reservations + reports ---------- */
  function renderReservations(main) {
    const t = totals();
    const sv = savedBriefs();
    const filters = [["all", "All"], ["saved", "Saved" + (sv.length ? " (" + sv.length + ")" : "")], ["reserved", "Reserved"], ["submitted", "In review"], ["approved", "Approved"]];
    const list = state.filter === "saved" ? [] : t.list.filter(x => state.filter === "all" || x.r.status === state.filter);
    main.innerHTML = `
      ${heading("Work", "Reservations & reports", "Reserve briefs on the main site, then submit your report here.")}
      <div class="flex gap-2 overflow-x-auto no-scrollbar">${filters.map(([id, label]) => `<button type="button" data-act="filter" data-id="${id}" class="shrink-0 px-3.5 py-1.5 rounded-full border text-[11px] font-semibold ${state.filter === id ? "bg-forest text-white border-forest" : "bg-ivory text-forest border-sand hover:border-brass"}">${label}</button>`).join("")}</div>
      ${state.filter === "saved" ? savedList(sv) : list.length ? list.map(resCard).join("") : card(`<div class="text-center py-8 space-y-2"><p class="font-serif text-lg text-forest">Nothing here yet</p><p class="text-xs text-muted max-w-sm mx-auto leading-relaxed">${isCertified() ? "Reserve a brief to see it here." : "You need to be a Certified Reviewer before you can reserve briefs."}</p>
        <a href="${isCertified() ? "/#opportunities" : "/certification"}" class="btn-primary inline-block px-5 py-2.5 rounded-lg text-xs font-semibold mt-2">${isCertified() ? "Browse opportunities" : "Get certified"}</a></div>`)}`;
  }

  function savedList(sv) {
    if (!sv.length) return card(`<div class="text-center py-8 space-y-2"><p class="font-serif text-lg text-forest">No saved briefs</p><p class="text-xs text-muted max-w-sm mx-auto leading-relaxed">Tap the bookmark on any brief to keep it here.</p><a href="/#opportunities" class="btn-primary inline-block px-5 py-2.5 rounded-lg text-xs font-semibold mt-2">Browse briefs</a></div>`);
    return sv.map(x => card(`<div class="flex items-center gap-3.5">
        ${x.b.image ? `<img src="${esc(x.b.image)}" alt="" class="w-14 h-14 rounded-lg object-cover shrink-0" onerror="this.style.display='none'" />` : ""}
        <div class="flex-1 min-w-0"><div class="text-[10px] font-mono text-muted">${esc(x.b.code || "")}</div><h3 class="font-serif text-base text-forest leading-snug truncate">${esc(x.b.title || "Brief " + x.id)}</h3><div class="text-[11px] text-muted mt-0.5">Reward ${money(x.b.reward || 0)}${x.reserved ? " · Reserved" : ""}</div></div>
        <div class="flex flex-col gap-1.5 shrink-0">${x.reserved ? "" : `<a href="/#opportunities" class="btn-primary px-3 py-2 rounded-lg text-[11px] font-semibold text-center">Reserve</a>`}<button type="button" data-act="unsave" data-id="${esc(x.id)}" class="btn-ghost px-3 py-2 rounded-lg text-[11px] font-semibold">Remove</button></div></div>`)).join("");
  }

  function resCard(x) {
    const open = String(state.open) === String(x.id), r = x.r;
    return card(`
      <div class="flex items-start gap-3.5">
        ${x.image ? `<img src="${esc(x.image)}" alt="" class="w-14 h-14 rounded-lg object-cover shrink-0" onerror="this.style.display='none'" />` : ""}
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">${pill(r.status)}<span class="text-[10px] font-mono text-muted">${esc(x.code)} · #${esc(r.ref)}</span></div>
          <h3 class="font-serif text-lg text-forest leading-snug mt-1">${esc(x.title)}</h3>
          <div class="text-[11px] text-muted mt-0.5">${esc(fmtDate(r.date))} · Reward ${money(x.reward)} ${esc(CERT_CONFIG.currency)}${x.mode ? " · " + esc(x.mode) : ""}</div>
        </div>
        <button type="button" data-act="toggle-res" data-id="${esc(x.id)}" class="shrink-0 px-3 py-2 rounded-lg border border-sand bg-alabaster text-[11px] font-semibold text-forest hover:bg-parchment" aria-expanded="${open}">${open ? "Close" : r.status === "reserved" || r.status === "rejected" ? "Open" : "View"}</button>
      </div>
      ${open ? `<div class="mt-5 pt-5 border-t border-sand space-y-4">
        ${x.brief && x.brief.summary ? `<p class="text-xs text-muted leading-relaxed">${esc(x.brief.summary)}</p>` : ""}
        ${x.brief && x.brief.requirements ? `<div><div class="text-[11px] font-bold uppercase tracking-wider text-forest mb-2">Rubric</div><ul class="space-y-1.5">${x.brief.requirements.map(q => `<li class="flex gap-2 text-xs text-muted leading-relaxed"><span class="text-brass-dark">✓</span><span>${esc(q)}</span></li>`).join("")}</ul></div>` : ""}
        ${r.note ? `<div class="text-xs text-muted"><strong class="text-forest">Your note:</strong> ${esc(r.note)}</div>` : ""}
        ${r.status === "reserved" || r.status === "rejected" ? (r.status === "rejected" ? `<div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed"><strong class="text-forest">Note from our team:</strong> ${esc(r.reviewNote || "Please update your report and submit it again.")}</div>` : "") + reportForm(x) : r.report ? `<div class="bg-alabaster border border-sand rounded-xl p-4"><div class="text-[11px] text-muted mb-1.5">Report submitted ${esc(fmtDate(r.report.submittedAt))}</div>${r.report.ratings ? `<div class="text-xs text-brass-dark mb-2" aria-label="Overall rating">${stars(r.report.ratings.overall)} <span class="text-muted">overall${r.report.words ? " · " + r.report.words + " words" : ""}</span></div>` : ""}<p class="text-xs text-forest whitespace-pre-line leading-relaxed">${esc(r.report.text)}</p></div>` : ""}
      </div>` : ""}`);
  }

  function reportForm(x) {
    const reqs = (x.brief && x.brief.requirements) || [];
    const row = (i, label, strong) => `<div data-rate-row data-i="${i}" data-value="0" class="flex items-center justify-between gap-3 ${strong ? "pt-3 border-t border-sand" : ""}"><span class="text-xs ${strong ? "font-bold text-forest" : "text-muted"} leading-snug min-w-0">${esc(label)}</span><span class="flex shrink-0" role="radiogroup" aria-label="${esc(label)}">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-act="star" data-v="${n}" aria-label="${n} star${n > 1 ? "s" : ""}" class="star w-8 h-9 text-2xl leading-none">★</button>`).join("")}</span></div>`;
    return `<form data-form="report" data-id="${esc(x.id)}" class="space-y-4" novalidate>
      <div class="text-[11px] font-bold uppercase tracking-wider text-forest">Rate each point</div>
      <div class="space-y-2.5">${reqs.map((q, i) => row(i, q)).join("")}${row("overall", "Overall rating", true)}</div>
      <div class="field-error" data-err3></div>
      <div class="text-[11px] font-bold uppercase tracking-wider text-forest">Write your review</div>
      <div><textarea name="text" rows="8" class="field" placeholder="Describe what you found: areas, timings, materials, service, anything a guest would want to know..."></textarea>
        <div class="flex justify-between gap-3 mt-1"><div class="field-error" data-err></div><div class="text-[11px] text-muted shrink-0" data-count>0 words · ${LIM.minWords}–${LIM.maxWords} required</div></div></div>
      <label class="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer"><input type="checkbox" name="own" class="mt-0.5" /><span>I confirm this review is my own firsthand work.</span></label>
      <div class="field-error" data-err2></div>
      <div class="flex flex-col sm:flex-row gap-2.5">
        <button type="button" data-act="cancel-res" data-id="${esc(x.id)}" class="btn-ghost px-4 py-3 rounded-xl text-xs font-semibold">Cancel reservation</button>
        <button type="submit" class="btn-primary flex-1 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Submit review</button>
      </div></form>`;
  }

  /* ---------- earnings ---------- */
  function renderEarnings(main) {
    const t = totals(), approved = t.list.filter(x => x.r.status === "approved");
    main.innerHTML = `
      ${heading("Money", "Earnings", "Rewards are credited after a report is reviewed and approved.")}
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div class="bg-forest text-white rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-brass-light">Balance</div><div class="font-serif text-4xl mt-1">${money(balanceNow())}</div><div class="text-[11px] text-parchment/70 mt-0.5">${wal("referral") && wal("reviews") ? "Referrals " + money(wal("referral").available) + " · Reviews " + money(wal("reviews").available) : esc(CERT_CONFIG.currency) + " · available to withdraw"}</div></div>
        <div class="bg-ivory border border-sand rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-muted">In review</div><div class="font-serif text-3xl text-forest mt-1">${money(t.pending)}</div><div class="text-[11px] text-muted mt-0.5">Pays only if approved</div></div>
        <div class="bg-ivory border border-sand rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-muted">Reserved</div><div class="font-serif text-3xl text-forest mt-1">${money(t.reservedValue)}</div><div class="text-[11px] text-muted mt-0.5">Reports not yet submitted</div></div>
      </div>
      ${card(`<h2 class="font-serif text-xl text-forest mb-3">Approved rewards</h2>
        ${approved.length ? `<div class="divide-y divide-sand">${approved.map(x => `<div class="py-3 flex items-center justify-between gap-3"><div class="min-w-0"><div class="text-sm font-semibold text-forest truncate">${esc(x.title)}</div><div class="text-[11px] text-muted">${esc(x.code)} · ${esc(fmtDate(x.r.reviewedAt || x.r.report && x.r.report.submittedAt))}</div></div><div class="font-serif text-lg text-forest shrink-0">+${money(x.reward)}</div></div>`).join("")}</div>`
        : `<p class="text-sm text-muted py-4">No approved rewards yet. Your balance grows when a submitted report is approved.</p>`}`)}
      ${state.bal && Number(state.bal.adjustments) ? card(`<div class="flex items-center justify-between gap-3"><div><h2 class="font-serif text-xl text-forest">Adjustments</h2><p class="text-xs text-muted mt-1 leading-relaxed">Credits or corrections added by the StayReview team. They are included in your balance.</p></div><div class="font-serif text-lg text-forest shrink-0">${Number(state.bal.adjustments) > 0 ? "+" : "−"}${money(Math.abs(Number(state.bal.adjustments)))}</div></div>`) : ""}
      ${fxCard()}
      ${card(`<h2 class="font-serif text-xl text-forest mb-1.5">Withdraw your earnings</h2><p class="text-xs text-muted leading-relaxed mb-3">Add a payout account and request a withdrawal from the Payouts section.</p><a href="#payouts" class="btn-primary inline-block px-5 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Go to Payouts</a>`)}`;
  }

  /* ---------- payouts ---------- */
  const METHODS = { mobile: "Mobile money", bank: "Bank transfer", paypal: "PayPal", crypto: "Crypto (USDT)" };
  const METHOD_HINT = { mobile: "Money is sent to a mobile wallet, for example M-Pesa, Airtel Money, MTN MoMo or Orange Money.", bank: "Money is sent to a bank account.", paypal: "Money is sent to your PayPal email.", crypto: "USDT is sent to your wallet address on the network you choose." };
  const COUNTRIES = ["Afghanistan","Albania","Algeria","Andorra","Angola","Argentina","Armenia","Australia","Austria","Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cambodia","Cameroon","Canada","Cape Verde","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo (Brazzaville)","Congo (DRC)","Costa Rica","Côte d’Ivoire","Croatia","Cuba","Cyprus","Czechia","Denmark","Djibouti","Dominican Republic","Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Finland","France","Gabon","Gambia","Georgia","Germany","Ghana","Greece","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Hong Kong","Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel","Italy","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kosovo","Kuwait","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Lithuania","Luxembourg","Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Mauritania","Mauritius","Mexico","Moldova","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Macedonia","Norway","Oman","Pakistan","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal","Qatar","Romania","Russia","Rwanda","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia","Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria","Taiwan","Tajikistan","Tanzania","Thailand","Togo","Trinidad and Tobago","Tunisia","Türkiye","Turkmenistan","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Venezuela","Vietnam","Yemen","Zambia","Zimbabwe","Other"];
  const PROVIDERS = ["M-Pesa","Airtel Money","MTN Mobile Money","Orange Money","Tigo Pesa","Vodacom M-Pesa","Telecel Cash","Ecocash","Wave","Moov Money","T-Money","bKash","Nagad","GCash","Maya","JazzCash","Easypaisa","Paytm","PhonePe","Other"];
  // [key, label, input type, placeholder, optional]
  const FIELDS = {
    mobile: [["country", "Country", "country"], ["provider", "Mobile money provider", "provider", "e.g. M-Pesa, Airtel Money, MTN"], ["phone", "Mobile number (with country code)", "tel", "+254712345678"], ["accountName", "Receiver’s full names (as registered)", "text", "Full name on the mobile money account"]],
    bank: [["country", "Country", "country"], ["bank", "Bank name", "text", ""], ["accountName", "Account holder’s full name", "text", ""], ["accountNumber", "Account number / IBAN", "text", ""], ["swift", "SWIFT / BIC or branch code (if your bank uses one)", "text", "Optional", true]],
    paypal: [["country", "Country", "country"], ["accountName", "Name on the PayPal account", "text", "Full name"], ["email", "PayPal email", "email", "you@example.com"]],
    crypto: [["country", "Your country", "country"], ["network", "Network", "select", ""], ["address", "Wallet address", "text", "Paste your wallet address"]]
  };
  const NETWORKS = ["USDT · TRON (TRC20)", "USDT · Ethereum (ERC20)", "USDT · BNB Chain (BEP20)"];
  const tail = (v, n) => { v = String(v || ""); return v.length > n ? "••••" + v.slice(-n) : v; };
  function accountLine(a) {
    const d = a.details || {}, c = d.country && d.country !== "Not set" ? " · " + esc(d.country) : "";
    if (a.method === "mobile") return `${esc(d.provider)} · ${esc(tail(d.phone, 4))} · ${esc(d.accountName)}${c}`;
    if (a.method === "paypal") return `${esc(d.email)}${c}`;
    if (a.method === "bank") return `${esc(d.bank)} · ${esc(tail(d.accountNumber, 4))}${c}`;
    return `${esc(d.network)} · ${esc(String(d.address || "").slice(0, 6))}…${esc(String(d.address || "").slice(-4))}${c}`;
  }
  function payFields(method) {
    const field = ([k, label, type, ph, optional]) => {
      let input;
      if (type === "country") input = `<select id="pa_${k}" class="field"><option value="">Choose your country</option>${COUNTRIES.map(c => `<option>${esc(c)}</option>`).join("")}</select>`;
      else if (type === "select") input = `<select id="pa_${k}" class="field">${NETWORKS.map(n => `<option>${esc(n)}</option>`).join("")}</select>`;
      else if (type === "provider") input = `<input id="pa_${k}" list="paProviders" type="text" class="field" placeholder="${esc(ph)}" autocomplete="off" maxlength="120" /><datalist id="paProviders">${PROVIDERS.filter(p => p !== "Other").map(p => `<option value="${esc(p)}"></option>`).join("")}</datalist>`;
      else input = `<input id="pa_${k}" type="${type}" class="field" placeholder="${esc(ph)}" autocomplete="off" maxlength="120" />`;
      return `<div><label class="field-label" for="pa_${k}">${label}</label>${input}</div>`;
    };
    return `<p class="text-[11px] text-muted leading-relaxed -mt-1">${esc(METHOD_HINT[method] || "")}</p>` + FIELDS[method].map(field).join("");
  }
  async function loadPay() {
    try {
      const [bal, accounts, withdrawals] = await Promise.all([Api.getBalance(state.user.id), Api.listPayoutAccounts(state.user.id), Api.listWithdrawals(state.user.id)]);
      state.bal = bal; state.pay = { accounts, withdrawals };
    } catch (e) { state.pay = { accounts: [], withdrawals: [], error: e.message }; }
    if (state.section === "payouts") render();
  }
  function renderPayouts(main) {
    if (!state.pay) { main.innerHTML = `${heading("Money", "Payouts", "Save a payout account and withdraw your approved earnings.")}<div class="flex items-center gap-3 text-sm text-muted py-10 justify-center"><span class="w-4 h-4 rounded-full border-2 border-sand border-t-brass animate-spin"></span>Loading payouts…</div>`; loadPay(); return; }
    const { accounts, withdrawals, error } = state.pay, b = state.bal || { available: 0, pending: 0, paid: 0, minimum: LIM.minPayout };
    const cw = curWal(), W = wal(cw) || b, isOpen = W.open !== false, min = Number(W.minimum || b.minimum || LIM.minPayout), can = isOpen && Number(W.maxWithdraw === undefined ? W.available : W.maxWithdraw) >= min;
    const rW = wal("referral"), vW = wal("reviews");
    const tiers = b.tiers || [], fr = Number(b.feeRate || 129);
    const feeNote = tiers.length ? "Withdrawal fee: " + tiers.map((t, i) => money(Number(t[1]) / fr) + (tiers[i + 1] ? " up to " + money(Number(tiers[i + 1][0]) / fr - 0.01) : " above")).join(", ") + ". The fee is charged on top of what you withdraw." : "";
    const WSTAT = { pending: ["Processing", "bg-brass/15 text-brass-dark"], paid: ["Paid", "bg-forest text-white"], rejected: ["Not paid", "bg-[#b4483c]/15 text-[#b4483c]"] };
    main.innerHTML = `
      ${heading("Money", "Payouts", "Save a payout account, then withdraw your approved earnings.")}
      ${error ? `<div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted">${esc(error)}</div>` : ""}
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div class="bg-forest text-white rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-brass-light">Available</div><div class="font-serif text-4xl mt-1">${money(b.available)}</div><div class="text-[11px] text-parchment/70 mt-0.5">${rW && vW ? "Referrals " + money(rW.available) + " · Reviews " + money(vW.available) : "Total balance"}</div></div>
        <div class="bg-ivory border border-sand rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-muted">Processing</div><div class="font-serif text-3xl text-forest mt-1">${money(b.pending)}</div></div>
        <div class="bg-ivory border border-sand rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-muted">Paid out</div><div class="font-serif text-3xl text-forest mt-1">${money(b.paid)}</div></div>
      </div>
      ${card(`<h2 class="font-serif text-xl text-forest mb-1.5">Withdraw</h2>
        ${!accounts.length ? `<p class="text-xs text-muted leading-relaxed">Add a payout account below to request your first withdrawal.</p>`
        : `<form data-form="withdraw" class="space-y-3" novalidate>
            ${rW && vW ? `<div><div class="field-label">Withdraw from</div><div class="rf-tog">${["referral", "reviews"].map(n => `<button type="button" data-act="wd-wallet" data-id="${n}" class="${cw === n ? "on" : ""}">${WN[n]}<b>${money(wal(n).available)}</b></button>`).join("")}</div></div>` : ""}
            <div><label class="field-label" for="wdAcc">Payout account</label><select id="wdAcc" class="field">${accounts.map(a => `<option value="${esc(a.id)}">${esc(METHODS[a.method])} · ${accountLine(a).replace(/<[^>]*>/g, "")}</option>`).join("")}</select></div>
            <div><label class="field-label" for="wdAmt">Amount (${wdCur()})</label><div class="flex gap-2"><input id="wdAmt" class="field" inputmode="decimal" placeholder="${(min * wdRate()).toFixed(wdRate() > 20 ? 0 : 2)}" /><button type="button" data-act="wd-all" class="btn-ghost px-4 rounded-xl text-xs font-semibold shrink-0">All</button></div></div>
            <div id="wdPrev" class="text-xs text-muted min-h-[1.25rem]"></div>
            <div class="field-error" id="wdErr"></div>
            <button type="submit" class="btn-primary w-full sm:w-auto px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider" ${can ? "" : "disabled"}>Request withdrawal</button>
            ${feeNote ? `<p class="text-[11px] text-muted leading-relaxed">${esc(feeNote)}</p>` : ""}
            ${can ? `<p class="text-[11px] text-muted">Minimum withdrawal ${money(min)}.</p>` : isOpen ? `<p class="text-[11px] text-muted">You can withdraw once this balance covers ${money(min)} plus the fee.</p>` : `<p class="text-[11px] text-muted leading-relaxed">Withdrawals from hotel review earnings open soon. Your balance keeps growing and nothing is lost.</p>`}
          </form>`}`)}
      ${card(`<div class="flex items-center justify-between gap-3 mb-3"><h2 class="font-serif text-xl text-forest">Payout accounts</h2><button type="button" data-act="acc-toggle" class="btn-ghost px-3.5 py-2 rounded-lg text-xs font-semibold">${state.addAcc ? "Close" : "Add account"}</button></div>
        ${accounts.length ? `<div class="divide-y divide-sand">${accounts.map(a => `<div class="py-3"><div class="flex items-center justify-between gap-3"><div class="min-w-0"><div class="text-sm font-semibold text-forest">${esc(METHODS[a.method])}</div><div class="text-[11px] text-muted truncate">${accountLine(a)}</div></div><button type="button" data-act="acc-remove" data-id="${esc(a.id)}" class="text-[11px] font-semibold text-[#b4483c] shrink-0">Remove</button></div>
          ${state.removing === a.id ? `<form data-form="remove-acc" data-id="${esc(a.id)}" class="mt-3 flex flex-col sm:flex-row gap-2" novalidate><input type="password" name="pw" class="field" placeholder="Enter your password to confirm" autocomplete="current-password" /><button type="submit" class="btn-primary px-5 py-3 rounded-xl text-xs font-semibold shrink-0">Remove</button></form><div class="field-error mt-1" data-err></div>` : ""}</div>`).join("")}</div>` : `<p class="text-xs text-muted">No payout accounts yet.</p>`}
        ${state.addAcc ? `<form data-form="add-acc" class="space-y-3 mt-4 pt-4 border-t border-sand" novalidate>
          <div><label class="field-label" for="paMethod">How do you want to be paid?</label><select id="paMethod" class="field">${Object.entries(METHODS).map(([k, v]) => `<option value="${k}" ${state.method === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
          <div class="space-y-3" id="paFields">${payFields(state.method)}</div>
          <div><label class="field-label" for="paPw">Your password</label><input id="paPw" type="password" class="field" autocomplete="current-password" placeholder="Confirm it is you" /></div>
          <div class="field-error" id="paErr"></div>
          <button type="submit" class="btn-primary w-full sm:w-auto px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Save account</button></form>` : ""}`)}
      ${fxCard()}
      ${card(`<h2 class="font-serif text-xl text-forest mb-3">Withdrawal history</h2>
        ${withdrawals.length ? `<div class="divide-y divide-sand">${withdrawals.map(w => { const st = WSTAT[w.status] || WSTAT.pending, a = w.account || {}; return `<div class="py-3 flex items-center justify-between gap-3"><div class="min-w-0"><div class="text-sm font-semibold text-forest">${money(w.amount)} · ${esc(METHODS[a.method] || "")}${Number(w.fee) > 0 ? ` <span class="text-muted font-normal">+ ${money(w.fee)} fee</span>` : ""}</div><div class="text-[11px] text-muted truncate">${esc(fmtDate(w.created_at))}${w.wallet ? " · " + esc(WN[w.wallet] || "") : ""}${w.reference ? " · Ref " + esc(w.reference) : ""}${w.status === "rejected" && w.note ? " · " + esc(w.note) : ""}</div></div><span class="badge ${st[1]} shrink-0">${st[0]}</span></div>`; }).join("")}</div>` : `<p class="text-xs text-muted">No withdrawals yet.</p>`}`)}`;
  }

  /* ---------- certificate ---------- */
  function renderCertificate(main) {
    const c = state.data.cert, certified = isCertified();
    main.innerHTML = `
      ${heading("Credential", "Certificate", certified ? "Your Certified Reviewer certificate. Print it or save it as a PDF." : "This is a sample. Your personalized certificate is issued once your payment is verified.")}
      <div id="certPrintArea" class="rounded-2xl border border-sand shadow-floating overflow-hidden bg-ivory"></div>
      ${certified ? `<div class="flex flex-col sm:flex-row gap-2.5">
        <button type="button" data-act="print-cert" class="btn-primary px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Print / Save as PDF</button>
        <button type="button" data-act="download-cert" class="btn-ghost px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Download image (SVG)</button>
      </div>` : card(`<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3"><p class="text-xs text-muted leading-relaxed">Status: <strong class="text-forest">${{ none: "Not started", in_progress: "In progress", pending_review: "Verifying", rejected: "Needs changes" }[certStatus()]}</strong></p><a href="/certification" class="btn-primary text-center px-5 py-2.5 rounded-lg text-xs font-semibold">${certStatus() === "none" ? "Start certification" : "Open certification"}</a></div>`)}`;
    const opts = certified ? { name: state.user.name, id: c.certificateId, date: fmtDate(c.issuedAt || c.decidedAt) } : { sample: true };
    const area = $("certPrintArea");
    const draw = () => { try { SRCertificate.mount(area, opts); } catch (e) { area.innerHTML = `<p class="p-5 text-xs text-muted leading-relaxed">The certificate could not be drawn on this page (${esc(e.message)}). Please reload, or contact support and we will send it to you.</p>`; } };
    if (window.SRCertificate) draw();
    else {
      // certificate.js did not load with the page; try once more before giving up, and say so if it is missing.
      area.innerHTML = `<p class="p-5 text-xs text-muted">Loading your certificate…</p>`;
      const sc = document.createElement("script"); sc.src = "certificate.js?v=" + Date.now();
      sc.onload = () => { if (state.section === "certificate") draw(); };
      sc.onerror = () => { area.innerHTML = `<p class="p-5 text-xs text-muted leading-relaxed">The certificate file could not be loaded. Please reload the page, or contact support.</p>`; };
      document.head.appendChild(sc);
    }
  }

  /* ---------- support ---------- */
  const TOPICS = ["Payment not confirmed", "I can’t log in", "Question about my report", "Change my details", "Problem with a brief", "Something else"];
  function renderSupport(main) {
    main.innerHTML = `
      ${heading("Help", "Support", "Tap a question for an instant answer, or send us a message.")}
      ${card(`<div id="helpMount"></div>`)}
      ${card(`<h2 class="font-serif text-xl text-forest mb-1">Send us a message</h2><p class="text-xs text-muted mb-4 leading-relaxed">Your request is saved to your account and our team replies here.</p>
        <form data-form="ticket" class="space-y-3" novalidate id="ticketForm">
          <div><label class="field-label" for="tTopic">Topic</label><select id="tTopic" class="field">${TOPICS.map(t => `<option ${t === state.prefillTopic ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div>
          <div><label class="field-label" for="tMsg">Message</label><textarea id="tMsg" rows="5" maxlength="2000" class="field" placeholder="Tell us what happened. Include brief codes or payment references if relevant."></textarea></div>
          <div class="field-error" id="tErr"></div>
          <button type="submit" class="btn-primary px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Send request</button>
        </form>`, "")}
      ${card(`<h2 class="font-serif text-xl text-forest mb-3">Your requests</h2>${state.tickets.length ? `<div class="space-y-3">${state.tickets.map(t => `<div class="border border-sand rounded-xl p-4"><div class="flex items-center justify-between gap-2 flex-wrap"><span class="text-sm font-semibold text-forest">${esc(t.topic)}</span><span class="badge ${t.replies && t.replies.length ? "bg-sage/20 text-forest" : "bg-brass/15 text-brass-dark"}">${t.replies && t.replies.length ? "Replied" : "Awaiting reply"}</span></div><div class="text-[10px] font-mono text-muted mt-0.5">${esc(t.id)} · ${esc(fmtDate(t.createdAt))}</div><p class="text-xs text-muted mt-2 whitespace-pre-line leading-relaxed">${esc(t.message)}</p>${(t.replies || []).map(r => `<div class="mt-3 bg-alabaster border border-sand rounded-lg p-3 text-xs text-forest">${esc(r.text)}</div>`).join("")}</div>`).join("")}</div>` : `<p class="text-sm text-muted">No requests yet.</p>`}`)}`;
    SRHelp.mount($("helpMount"), { tabs: ["faq", "support"], tab: "support", onContact: (topic) => { const sel = $("tTopic"); const hit = TOPICS.find(t => t.toLowerCase().indexOf((topic || "").toLowerCase().slice(0, 8)) === 0); if (sel && hit) sel.value = hit; $("tMsg").focus(); $("ticketForm").scrollIntoView({ behavior: "smooth", block: "center" }); } });
  }

  /* ---------- profile ---------- */
  const STRENGTHS = ["Interior Design & Aesthetics", "Guest Service & Hospitality", "Culinary & Dining Experience", "Digital Booking & UX Audit"];
  function renderProfile(main) {
    const u = state.user;
    main.innerHTML = `
      ${heading("Account", "Profile")}
      ${state.ref && state.ref.by ? `<div class="dh-tile" style="margin-bottom:14px;display:flex;align-items:center;gap:12px"><div class="ic" style="background:rgba(152,196,110,.16);color:var(--d-lime);margin:0"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 21a8 8 0 0116 0"/></svg></div><div><div class="l" style="margin:0">Brought by</div><div class="v" style="font-size:17px">${esc(state.ref.by)}</div></div></div>` : ""}
      ${card(`<form data-form="profile" class="space-y-3.5" novalidate>
        <div><label class="field-label" for="pName">Full name</label><input id="pName" class="field" value="${esc(u.name)}" autocomplete="name" /><div class="field-error" id="pErr"></div></div>
        <div><label class="field-label" for="pEmail">Email</label><input id="pEmail" class="field" value="${esc(u.email)}" disabled /></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label class="field-label" for="pStrength">Primary strength</label><select id="pStrength" class="field">${STRENGTHS.map(o => `<option ${o === u.strength ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>
          <div><label class="field-label" for="pLocation">City / country</label><input id="pLocation" class="field" value="${esc(u.location || "")}" /></div>
        </div>
        <div class="text-[11px] text-muted">Member since ${esc(fmtDate(u.createdAt))}</div>
        <button type="submit" class="btn-primary px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Save changes</button>
      </form>`)}
      ${card(`<h2 class="font-serif text-lg text-forest mb-3">Change password</h2><form data-form="password" class="space-y-3.5" novalidate>
        <div><label class="field-label" for="pwCur">Current password</label><input id="pwCur" type="password" class="field" autocomplete="current-password" /></div>
        <div><label class="field-label" for="pwNew">New password</label><input id="pwNew" type="password" class="field" autocomplete="new-password" placeholder="******" /></div>
        <div class="field-error" id="pwErr"></div>
        <button type="submit" class="btn-primary px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Update password</button>
      </form>`)}
    `;
  }

  /* ---------- events ---------- */
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const act = b.dataset.act, id = b.dataset.id;
    if (act === "filter") { state.filter = id; render(); }
    else if (act === "show-saved") { state.filter = "saved"; go("reservations"); }
    else if (act === "unsave") {
      const prev = state.data.saved || [];
      state.data.saved = prev.filter(x => String(x) !== String(id)); render();
      try { await Api.setSaved(state.user.id, state.data.saved); persist(); toast("Removed from saved"); }
      catch (err) { state.data.saved = prev; render(); toast("Could not update. Try again."); }
    }
    else if (act === "toggle-res") { state.open = String(state.open) === String(id) ? null : id; render(); }
    else if (act === "open-res") { state.open = id; state.filter = "all"; go("reservations"); }
    else if (act === "cancel-res") {
      if (!confirm("Cancel this reservation? You can reserve the brief again later if a slot is open.")) return;
      try { await Api.cancelReservation(state.user.id, Number(id)); state.data = await Api.getData(state.user.id); state.open = null; render(); toast("Reservation cancelled"); }
      catch (err) { toast(err.message); }
    }
    else if (act === "star") {
      const row = b.closest("[data-rate-row]"), v = Number(b.dataset.v); row.dataset.value = v;
      row.querySelectorAll(".star").forEach((el, i) => el.classList.toggle("on", i < v));
    }
    else if (act === "acc-toggle") { state.addAcc = !state.addAcc; render(); }
    else if (act === "acc-remove") { state.removing = state.removing === id ? null : id; render(); }
    else if (act === "wd-wallet") { state.wallet = id; render(); }
    else if (act === "wd-all") { const el = $("wdAmt"); if (el && state.bal) { const _w = wal(curWal()) || state.bal, m = Number(_w.maxWithdraw === undefined ? _w.available : _w.maxWithdraw); el.value = (m * wdRate()).toFixed(wdRate() > 20 ? 0 : 2); wdPreview(); } }
    else if (act === "print-cert") { if (!window.SRCertificate) return toast("The certificate is still loading. Try again in a moment."); window.print(); }
    else if (act === "download-cert") {
      if (!window.SRCertificate || !state.data.cert) return toast("The certificate is still loading. Try again in a moment.");
      const blob = new Blob([SRCertificate.svg({ name: state.user.name, id: state.data.cert.certificateId, date: fmtDate(state.data.cert.issuedAt || state.data.cert.decidedAt) })], { type: "image/svg+xml" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "StayReview-Certificate-" + state.data.cert.certificateId + ".svg"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    else if (act === "delete-account") {
      if (!confirm("Delete your account, certification, reservations and reports? This cannot be undone.")) return;
      await Api.deleteAccount(state.user.id); location.href = "/";
    }
  });

  function wdPreview() {
    const el = $("wdAmt"), p = $("wdPrev"); if (!el || !p || !state.bal) return;
    const v = Number(String(el.value).replace(",", ".")); if (!(v > 0)) { p.textContent = ""; return; }
    const usdAmt = Math.round(v / wdRate() * 100) / 100, fee = feeUsd(usdAmt, state.bal);
    p.innerHTML = "You receive <b>" + esc(money(usdAmt)) + "</b> · Fee <b>" + esc(money(fee)) + "</b> · Taken from your balance <b>" + esc(money(usdAmt + fee)) + "</b>";
  }
  document.addEventListener("input", (e) => { if (e.target && e.target.id === "wdAmt") wdPreview();
    if (e.target.name === "text" && e.target.closest('[data-form="report"]')) {
      const w = SR.wordCount(e.target.value), c = e.target.closest("form").querySelector("[data-count]");
      c.textContent = `${w} words · ${LIM.minWords}–${LIM.maxWords} required`;
      c.style.color = w === 0 || (w >= LIM.minWords && w <= LIM.maxWords) ? "" : "#b4483c";
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "paMethod") { state.method = e.target.value; $("paFields").innerHTML = payFields(state.method); }
  });

  document.addEventListener("submit", async (e) => {
    const f = e.target.closest("[data-form]"); if (!f) return;
    e.preventDefault();
    const kind = f.dataset.form;

    if (kind === "report") {
      const text = f.elements.text.value.trim(), err = f.querySelector("[data-err]"), err2 = f.querySelector("[data-err2]"), err3 = f.querySelector("[data-err3]"); let ok = true;
      err.textContent = ""; err2.textContent = ""; err3.textContent = "";
      const rows = [...f.querySelectorAll("[data-rate-row]")], val = (r) => Number(r.dataset.value);
      if (rows.some(r => val(r) < 1)) { err3.textContent = "Please rate every point from 1 to 5 stars."; ok = false; }
      const w = SR.wordCount(text);
      if (w < LIM.minWords) { err.textContent = `Your review has ${w} words. Please write at least ${LIM.minWords}.`; ok = false; }
      else if (w > LIM.maxWords) { err.textContent = `Your review has ${w} words. Please keep it to ${LIM.maxWords} or fewer.`; ok = false; }
      if (!f.elements.own.checked) { err2.textContent = "Please confirm the review is your own firsthand work."; ok = false; }
      if (!ok) return;
      const ratings = { items: rows.filter(r => r.dataset.i !== "overall").map(val), overall: val(rows.find(r => r.dataset.i === "overall")) };
      const btn = f.querySelector('button[type="submit"]'); btn.disabled = true; btn.textContent = "Submitting…";
      try { await Api.submitReport(state.user.id, Number(f.dataset.id), text, ratings); state.data = await Api.getData(state.user.id); await refreshBalance(); render(); toast("Review submitted"); }
      catch (error) { err.textContent = error.message; btn.disabled = false; btn.textContent = "Submit review"; }
    }

    else if (kind === "add-acc") {
      const err = $("paErr"); err.textContent = "";
      const details = {}; FIELDS[state.method].forEach(([k]) => { details[k] = $("pa_" + k).value.trim(); });
      if (FIELDS[state.method].some(([k, , , , optional]) => !optional && details[k].length < 2)) { err.textContent = "Please fill in every field."; return; }
      if (!$("paPw").value) { err.textContent = "Enter your password to confirm."; return; }
      const btn = f.querySelector('button[type="submit"]'); btn.disabled = true;
      try { await Api.addPayoutAccount(state.user.id, state.method, details, $("paPw").value); state.addAcc = false; state.pay = null; render(); toast("Payout account saved"); }
      catch (error) { err.textContent = error.message; btn.disabled = false; }
    }
    else if (kind === "remove-acc") {
      const err = f.parentElement.querySelector("[data-err]"); err.textContent = "";
      if (!f.elements.pw.value) { err.textContent = "Enter your password to confirm."; return; }
      try { await Api.removePayoutAccount(state.user.id, f.dataset.id, f.elements.pw.value); state.removing = null; state.pay = null; render(); toast("Payout account removed"); }
      catch (error) { err.textContent = error.message; }
    }
    else if (kind === "withdraw") {
      const err = $("wdErr"); err.textContent = "";
      const amt = Math.round(Number(String($("wdAmt").value).replace(",", ".")) / wdRate() * 100) / 100;
      if (!(amt > 0)) { err.textContent = "Enter an amount."; return; }
      const btn = f.querySelector('button[type="submit"]'); btn.disabled = true;
      try { await Api.requestWithdrawal(state.user.id, $("wdAcc").value, amt, curWal()); state.pay = null; render(); toast("Withdrawal requested"); }
      catch (error) { err.textContent = error.message; btn.disabled = false; }
    }

    else if (kind === "ticket") {
      const msg = $("tMsg").value.trim(); $("tErr").textContent = "";
      if (msg.length < 10) { $("tErr").textContent = "Please write a few words about the problem."; return; }
      try { await Api.createTicket(state.user.id, { topic: $("tTopic").value, message: msg }); state.tickets = await Api.listTickets(state.user.id); state.prefillTopic = ""; render(); toast("Request sent"); }
      catch (error) { $("tErr").textContent = error.message; }
    }

    else if (kind === "password") {
      $("pwErr").textContent = "";
      try { await Api.changePassword(state.user.id, $("pwCur").value, $("pwNew").value); $("pwCur").value = ""; $("pwNew").value = ""; toast("Password updated"); }
      catch (error) { $("pwErr").textContent = error.message; }
    }

    else if (kind === "profile") {
      const name = $("pName").value.trim(); $("pErr").textContent = "";
      if (name.length < 2) { $("pErr").textContent = "Please enter your full name."; return; }
      try { state.user = await Api.updateProfile(state.user.id, { name, strength: $("pStrength").value, location: $("pLocation").value }); $("whoami").textContent = state.user.name; toast("Profile updated"); }
      catch (error) { $("pErr").textContent = error.message; }
    }
  });

  document.addEventListener("click", (ev) => { const b = ev.target.closest("[data-act=copy-ref]"); if (!b) return; const v = b.dataset.v; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast("Link copied"), () => { toast(v); }); });
  document.addEventListener("click", (ev) => { const l = ev.target.closest("[data-rf-level]"), t = ev.target.closest("[data-rf-tab]"); if (!l && !t) return; if (l) state.rfLevel = +l.dataset.rfLevel; if (t) state.rfTab = t.dataset.rfTab; render(); });
    /* theme toggle */
  (function(){
    var b=$("themeBtn"); if(!b) return;
    function cur(){return document.documentElement.getAttribute("data-theme")==="light"?"light":"dark"}
    function paint(){var l=cur()==="light";b.setAttribute("aria-label",l?"Switch to dark theme":"Switch to light theme");b.title=l?"Dark theme":"Light theme";var m=document.querySelector('meta[name=theme-color]');if(m)m.content=l?"#DDE5D2":"#0A0C0B"}
    b.addEventListener("click",function(){
      var n=cur()==="light"?"dark":"light";
      if(n==="light")document.documentElement.setAttribute("data-theme","light");else document.documentElement.removeAttribute("data-theme");
      try{localStorage.setItem("sr_theme",n)}catch(e){}
      paint();
    });
    paint();
  })();
  $("logoutBtn").addEventListener("click", async () => { await Api.logout(); location.href = "/"; });
  window.addEventListener("hashchange", () => go(location.hash.replace("#", ""), true));
  window.addEventListener("popstate", () => go(location.hash.replace("#", "") || "overview", true));
  /* in-page tabs: handle the tap ourselves instead of relying on the hash changing */
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const id = a.getAttribute("href").slice(1); if (!SECTIONS.some(x => x[0] === id)) return;
    e.preventDefault(); go(id);
  });

  /* ---------- init ---------- */
  const CK = "sr_dash_v1";
  function persist() { try { localStorage.setItem(CK, JSON.stringify({ user: state.user, data: state.data, bal: state.bal, tickets: [] })); } catch (e) {} }
  /* pick up changes made on the main site (saves, reservations) when the tab is shown again */
  let lastSync = Date.now();
  async function resync() {
    if (!state.user || Date.now() - lastSync < 4000) return; lastSync = Date.now();
    const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    try { const d = await Api.getData(state.user.id); state.data = d; await refreshBalance(); persist(); render(); } catch (e) {} try { await loadRef(); } catch (e) {}
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) resync(); });
  window.addEventListener("focus", resync); window.addEventListener("pageshow", resync);
  function start() {
    $("whoami").textContent = state.user.name;
    const q = new URLSearchParams(location.search).get("support");
    if (q) state.prefillTopic = q;
    go(location.hash.replace("#", "") || "overview");
    $("dashMain").removeAttribute("data-loading");
  }
  (async function init() {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(CK) || "null"); } catch (e) {}
    if (cached && cached.user && cached.data) { state.user = cached.user; state.data = cached.data; state.bal = cached.bal || null; state.tickets = cached.tickets || []; try { start(); } catch (e) { cached = null; } }
    try {
      const me = await Api.me();
      if (!me) {
        try { localStorage.removeItem(CK); } catch (e) {}
        $("dashMain").removeAttribute("data-loading");
        $("dashMain").innerHTML = `<div class="dh-sheet" style="text-align:center;padding:28px"><h1 style="font:700 20px 'DM Sans'">Please log in</h1><p class="dh-empty">Your dashboard shows your own briefs and earnings.</p><a href="auth.html?next=/dashboard" class="dh-btn" style="padding:12px 22px;display:inline-block">Log in</a></div>`;
        return;
      }
      state.user = me;
      const [data, tickets, bal] = await Promise.all([Api.getData(me.id), Api.listTickets(me.id).catch(() => []), Api.getBalance(me.id).catch(() => null)]);
      state.data = data; state.tickets = tickets; state.bal = bal;
      persist();
      start();
      /* background: pick up a paid certificate, make sure the user has a referral link, attach a referrer */
      (async () => {
        const sb = window.SR.sb;
        try { const ref = localStorage.getItem("sr_ref"); if (ref) { await sb.rpc("set_referrer", { p_username: ref }); localStorage.removeItem("sr_ref"); } } catch (e) {}
        try { if (certStatus() !== "certified") { const r = await sb.rpc("claim_paid_certificate"); if (r && r.data) { state.data = await Api.getData(me.id); state.bal = await Api.getBalance(me.id).catch(() => state.bal); render(); } } } catch (e) {}
        loadRef();
      })();
    } catch (e) { if (!state.data) $("dashMain").innerHTML = '<div class="dh-sheet"><b>Something went wrong loading the dashboard.</b><br><span class="dh-empty">' + esc(e && e.message) + '</span></div>'; $("dashMain").removeAttribute("data-loading"); }
  })();
})();
