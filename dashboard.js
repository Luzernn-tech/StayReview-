/* StayReview — Reviewer Dashboard (uses core.js, briefs.js, certificate.js, help.js). */
(function () {
  "use strict";
  const { Api, CERT_CONFIG, priceText } = window.SR;
  const BRIEFS = window.SR_BRIEFS || [];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "$" + Number(n || 0).toFixed(2);
  const fmtDate = (iso) => { try { return new Date(iso && iso.length === 10 ? iso + "T00:00:00" : iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); } catch (e) { return iso || "—"; } };
  const brief = (id) => BRIEFS.find(b => String(b.id) === String(id));

  const SECTIONS = [["overview", "Overview"], ["reservations", "Reservations"], ["earnings", "Earnings"], ["payouts", "Payouts"], ["certificate", "Certificate"], ["support", "Support"], ["profile", "Profile"]];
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
  function totals() {
    const list = reservations(), sum = (st) => list.filter(x => x.r.status === st).reduce((t, x) => t + x.reward, 0);
    return { balance: sum("approved"), pending: sum("submitted"), reservedValue: sum("reserved"), n: { reserved: list.filter(x => x.r.status === "reserved").length, submitted: list.filter(x => x.r.status === "submitted").length, approved: list.filter(x => x.r.status === "approved").length }, list };
  }

  const balanceNow = () => state.bal ? Number(state.bal.available) : totals().balance;
  async function refreshBalance() { try { state.bal = await Api.getBalance(state.user.id); } catch (e) { state.bal = null; } }
  const stars = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
  const LIM = SR.Limits;

  /* ---------- shell ---------- */
  function renderNav() {
    $("dashNav").innerHTML = SECTIONS.map(([id, label]) => `<a href="#${id}" ${state.section === id ? 'aria-current="page"' : ""}>${label}</a>`).join("");
  }
  function go(section) {
    state.section = SECTIONS.some(s => s[0] === section) ? section : "overview";
    renderNav(); render();
    window.scrollTo({ top: 0 });
  }
  function render() {
    const main = $("dashMain");
    ({ overview: renderOverview, reservations: renderReservations, earnings: renderEarnings, payouts: renderPayouts, certificate: renderCertificate, support: renderSupport, profile: renderProfile })[state.section](main);
  }
  const heading = (eyebrow, title, sub) => `<div><div class="text-[11px] font-bold uppercase tracking-[0.16em] text-brass-dark mb-1">${eyebrow}</div><h1 class="font-serif text-3xl text-forest">${title}</h1>${sub ? `<p class="text-sm text-muted mt-1.5 leading-relaxed">${sub}</p>` : ""}</div>`;
  const card = (inner, cls) => `<div class="bg-ivory border border-sand rounded-2xl p-5 sm:p-6 shadow-editorial ${cls || ""}">${inner}</div>`;

  /* ---------- overview ---------- */
  function certBanner() {
    const st = certStatus(), c = state.data.cert;
    const m = {
      none: ["Complete Reviewer Certification", "Certification unlocks reservations and reports. Apply, take a short test, write a sample review and pay the one-time " + priceText(true) + " review fee. Verified in about 10 minutes.", "Start Certification", "certification.html"],
      in_progress: ["Continue your certification", "Your progress is saved. Pick up where you left off.", "Continue", "certification.html"],
      pending_review: ["Verifying your payment", "We are verifying your payment and application, usually in about 10 minutes. This updates by itself.", "View status", "certification.html"],
      rejected: ["Your application needs changes", (c && c.decisionNote) || "Your application needs a few changes. You can start a new application whenever you are ready.", "View details", "certification.html"],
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
        <a href="index.html#opportunities" class="btn-ghost px-4 py-2 rounded-lg text-xs font-semibold">Browse opportunities</a>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${bar("Open reservations", c.open, c.maxOpen)}
        ${bar("Applications in the last 24 hours", c.usedToday, c.dailyLimit)}
      </div>
      <p class="text-[11px] text-muted leading-relaxed mt-4">Briefs up to ${money(c.maxReward)} are open to you. ${c.next ? `${c.nextNeeded} more approved ${c.nextNeeded === 1 ? "report unlocks" : "reports unlock"} Level ${c.next.level} (${esc(c.next.name)}): briefs up to ${money(c.next.maxReward)} and ${c.next.maxOpen} open reservations.` : "You are at the top level."}</p>
    `);
  }

  function renderOverview(main) {
    const t = totals();
    const upcoming = t.list.filter(x => x.r.status === "reserved").sort((a, b) => (a.r.date || "").localeCompare(b.r.date || "")).slice(0, 4);
    const stat = (label, value, sub) => `<div class="bg-ivory border border-sand rounded-2xl p-4 sm:p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-muted">${label}</div><div class="font-serif text-2xl sm:text-3xl text-forest mt-1">${value}</div><div class="text-[11px] text-muted mt-0.5">${sub}</div></div>`;
    main.innerHTML = `
      ${heading("Dashboard", "Welcome, " + esc(state.user.name.split(" ")[0]))}
      ${certBanner()}
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        ${stat("Balance", money(balanceNow()), "Available to withdraw")}
        ${stat("In review", t.n.submitted, money(t.pending) + " pending")}
        ${stat("Reserved", t.n.reserved, "Awaiting your report")}
        ${stat("Approved", t.n.approved, "Reports")}
      </div>
      ${capacityCard()}
      ${card(`
        <div class="flex items-center justify-between mb-4"><h2 class="font-serif text-xl text-forest">Next up</h2><a href="#reservations" class="text-xs font-semibold text-brass-dark hover:underline">All reservations →</a></div>
        ${upcoming.length ? `<div class="space-y-3">${upcoming.map(x => `
          <div class="flex items-center gap-3.5 border border-sand rounded-xl p-3">
            ${x.image ? `<img src="${esc(x.image)}" alt="" class="w-12 h-12 rounded-lg object-cover shrink-0" onerror="this.style.display='none'" />` : ""}
            <div class="flex-1 min-w-0"><div class="text-sm font-semibold text-forest truncate">${esc(x.title)}</div><div class="text-[11px] text-muted">${esc(x.code)} · ${esc(fmtDate(x.r.date))} · ${money(x.reward)}</div></div>
            <button type="button" data-act="open-res" data-id="${esc(x.id)}" class="btn-primary px-3.5 py-2 rounded-lg text-[11px] font-semibold shrink-0">Submit report</button>
          </div>`).join("")}</div>`
        : `<div class="text-center py-6 space-y-2"><p class="text-sm text-muted">${isCertified() ? "You have no open reservations." : "Reservations open once you are certified."}</p>${isCertified() ? `<a href="index.html#opportunities" class="btn-primary inline-block px-5 py-2.5 rounded-lg text-xs font-semibold">Browse opportunities</a>` : ""}</div>`}
      `)}`;
  }

  /* ---------- reservations + reports ---------- */
  function renderReservations(main) {
    const t = totals();
    const filters = [["all", "All"], ["reserved", "Reserved"], ["submitted", "In review"], ["approved", "Approved"]];
    const list = t.list.filter(x => state.filter === "all" || x.r.status === state.filter);
    main.innerHTML = `
      ${heading("Work", "Reservations & reports", "Reserve briefs on the main site, then submit your report here.")}
      <div class="flex gap-2 overflow-x-auto no-scrollbar">${filters.map(([id, label]) => `<button type="button" data-act="filter" data-id="${id}" class="shrink-0 px-3.5 py-1.5 rounded-full border text-[11px] font-semibold ${state.filter === id ? "bg-forest text-white border-forest" : "bg-ivory text-forest border-sand hover:border-brass"}">${label}</button>`).join("")}</div>
      ${list.length ? list.map(resCard).join("") : card(`<div class="text-center py-8 space-y-2"><p class="font-serif text-lg text-forest">Nothing here yet</p><p class="text-xs text-muted max-w-sm mx-auto leading-relaxed">${isCertified() ? "Reserve a brief to see it here." : "You need to be a Certified Reviewer before you can reserve briefs."}</p>
        <a href="${isCertified() ? "index.html#opportunities" : "certification.html"}" class="btn-primary inline-block px-5 py-2.5 rounded-lg text-xs font-semibold mt-2">${isCertified() ? "Browse opportunities" : "Get certified"}</a></div>`)}`;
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
        <div class="bg-forest text-white rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-brass-light">Balance</div><div class="font-serif text-4xl mt-1">${money(balanceNow())}</div><div class="text-[11px] text-parchment/70 mt-0.5">${esc(CERT_CONFIG.currency)} · available to withdraw</div></div>
        <div class="bg-ivory border border-sand rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-muted">In review</div><div class="font-serif text-3xl text-forest mt-1">${money(t.pending)}</div><div class="text-[11px] text-muted mt-0.5">Pays only if approved</div></div>
        <div class="bg-ivory border border-sand rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-muted">Reserved</div><div class="font-serif text-3xl text-forest mt-1">${money(t.reservedValue)}</div><div class="text-[11px] text-muted mt-0.5">Reports not yet submitted</div></div>
      </div>
      ${card(`<h2 class="font-serif text-xl text-forest mb-3">Approved rewards</h2>
        ${approved.length ? `<div class="divide-y divide-sand">${approved.map(x => `<div class="py-3 flex items-center justify-between gap-3"><div class="min-w-0"><div class="text-sm font-semibold text-forest truncate">${esc(x.title)}</div><div class="text-[11px] text-muted">${esc(x.code)} · ${esc(fmtDate(x.r.reviewedAt || x.r.report && x.r.report.submittedAt))}</div></div><div class="font-serif text-lg text-forest shrink-0">+${money(x.reward)}</div></div>`).join("")}</div>`
        : `<p class="text-sm text-muted py-4">No approved rewards yet. Your balance grows when a submitted report is approved.</p>`}`)}
      ${state.bal && Number(state.bal.adjustments) ? card(`<div class="flex items-center justify-between gap-3"><div><h2 class="font-serif text-xl text-forest">Adjustments</h2><p class="text-xs text-muted mt-1 leading-relaxed">Credits or corrections added by the StayReview team. They are included in your balance.</p></div><div class="font-serif text-lg text-forest shrink-0">${Number(state.bal.adjustments) > 0 ? "+" : "−"}${money(Math.abs(Number(state.bal.adjustments)))}</div></div>`) : ""}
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
    const min = Number(b.minimum || LIM.minPayout), can = Number(b.available) >= min;
    const WSTAT = { pending: ["Processing", "bg-brass/15 text-brass-dark"], paid: ["Paid", "bg-forest text-white"], rejected: ["Not paid", "bg-[#b4483c]/15 text-[#b4483c]"] };
    main.innerHTML = `
      ${heading("Money", "Payouts", "Save a payout account, then withdraw your approved earnings.")}
      ${error ? `<div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted">${esc(error)}</div>` : ""}
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div class="bg-forest text-white rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-brass-light">Available</div><div class="font-serif text-4xl mt-1">${money(b.available)}</div><div class="text-[11px] text-parchment/70 mt-0.5">Minimum withdrawal ${money(min)}</div></div>
        <div class="bg-ivory border border-sand rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-muted">Processing</div><div class="font-serif text-3xl text-forest mt-1">${money(b.pending)}</div></div>
        <div class="bg-ivory border border-sand rounded-2xl p-5"><div class="text-[10px] font-bold uppercase tracking-wider text-muted">Paid out</div><div class="font-serif text-3xl text-forest mt-1">${money(b.paid)}</div></div>
      </div>
      ${card(`<h2 class="font-serif text-xl text-forest mb-1.5">Withdraw</h2>
        ${!accounts.length ? `<p class="text-xs text-muted leading-relaxed">Add a payout account below to request your first withdrawal.</p>`
        : `<form data-form="withdraw" class="space-y-3" novalidate>
            <div><label class="field-label" for="wdAcc">Payout account</label><select id="wdAcc" class="field">${accounts.map(a => `<option value="${esc(a.id)}">${esc(METHODS[a.method])} · ${accountLine(a).replace(/<[^>]*>/g, "")}</option>`).join("")}</select></div>
            <div><label class="field-label" for="wdAmt">Amount (USD)</label><div class="flex gap-2"><input id="wdAmt" class="field" inputmode="decimal" placeholder="${min.toFixed(2)}" /><button type="button" data-act="wd-all" class="btn-ghost px-4 rounded-xl text-xs font-semibold shrink-0">All</button></div></div>
            <div class="field-error" id="wdErr"></div>
            <button type="submit" class="btn-primary w-full sm:w-auto px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider" ${can ? "" : "disabled"}>Request withdrawal</button>
            ${can ? "" : `<p class="text-[11px] text-muted">You can withdraw once your available balance reaches ${money(min)}.</p>`}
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
      ${card(`<h2 class="font-serif text-xl text-forest mb-3">Withdrawal history</h2>
        ${withdrawals.length ? `<div class="divide-y divide-sand">${withdrawals.map(w => { const st = WSTAT[w.status] || WSTAT.pending, a = w.account || {}; return `<div class="py-3 flex items-center justify-between gap-3"><div class="min-w-0"><div class="text-sm font-semibold text-forest">${money(w.amount)} · ${esc(METHODS[a.method] || "")}</div><div class="text-[11px] text-muted truncate">${esc(fmtDate(w.created_at))}${w.reference ? " · Ref " + esc(w.reference) : ""}${w.status === "rejected" && w.note ? " · " + esc(w.note) : ""}</div></div><span class="badge ${st[1]} shrink-0">${st[0]}</span></div>`; }).join("")}</div>` : `<p class="text-xs text-muted">No withdrawals yet.</p>`}`)}`;
  }

  /* ---------- certificate ---------- */
  function renderCertificate(main) {
    const c = state.data.cert, certified = isCertified();
    main.innerHTML = `
      ${heading("Credential", "Certificate", certified ? "Your Certified Reviewer certificate. Print it or save it as a PDF." : "This is a sample. Your certificate is issued once your application is approved.")}
      <div id="certPrintArea" class="rounded-2xl border border-sand shadow-floating overflow-hidden bg-ivory"></div>
      ${certified ? `<div class="flex flex-col sm:flex-row gap-2.5">
        <button type="button" data-act="print-cert" class="btn-primary px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Print / Save as PDF</button>
        <button type="button" data-act="download-cert" class="btn-ghost px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Download image (SVG)</button>
      </div>` : card(`<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3"><p class="text-xs text-muted leading-relaxed">Status: <strong class="text-forest">${{ none: "Not started", in_progress: "In progress", pending_review: "Verifying", rejected: "Needs changes" }[certStatus()]}</strong></p><a href="certification.html" class="btn-primary text-center px-5 py-2.5 rounded-lg text-xs font-semibold">${certStatus() === "none" ? "Start certification" : "Open certification"}</a></div>`)}`;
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
        <div><label class="field-label" for="pwNew">New password</label><input id="pwNew" type="password" class="field" autocomplete="new-password" placeholder="8+ characters, with a letter and a number" /></div>
        <div class="field-error" id="pwErr"></div>
        <button type="submit" class="btn-primary px-6 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Update password</button>
      </form>`)}
      ${card(`<h2 class="font-serif text-lg text-forest mb-1">Delete account</h2><p class="text-xs text-muted leading-relaxed mb-3">Deletes your account, certification record, reservations and reports. This cannot be undone.</p><button type="button" data-act="delete-account" class="text-xs font-semibold text-[#b4483c] hover:underline">Delete my account and data</button>`)}`;
  }

  /* ---------- events ---------- */
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const act = b.dataset.act, id = b.dataset.id;
    if (act === "filter") { state.filter = id; render(); }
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
    else if (act === "wd-all") { const el = $("wdAmt"); if (el && state.bal) el.value = Number(state.bal.available).toFixed(2); }
    else if (act === "print-cert") { if (!window.SRCertificate) return toast("The certificate is still loading. Try again in a moment."); window.print(); }
    else if (act === "download-cert") {
      if (!window.SRCertificate || !state.data.cert) return toast("The certificate is still loading. Try again in a moment.");
      const blob = new Blob([SRCertificate.svg({ name: state.user.name, id: state.data.cert.certificateId, date: fmtDate(state.data.cert.issuedAt || state.data.cert.decidedAt) })], { type: "image/svg+xml" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "StayReview-Certificate-" + state.data.cert.certificateId + ".svg"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    else if (act === "delete-account") {
      if (!confirm("Delete your account, certification, reservations and reports? This cannot be undone.")) return;
      await Api.deleteAccount(state.user.id); location.href = "index.html";
    }
  });

  document.addEventListener("input", (e) => {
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
      const amt = Number(String($("wdAmt").value).replace(",", "."));
      if (!(amt > 0)) { err.textContent = "Enter an amount."; return; }
      const btn = f.querySelector('button[type="submit"]'); btn.disabled = true;
      try { await Api.requestWithdrawal(state.user.id, $("wdAcc").value, amt); state.pay = null; render(); toast("Withdrawal requested"); }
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

  $("logoutBtn").addEventListener("click", async () => { await Api.logout(); location.href = "index.html"; });
  window.addEventListener("hashchange", () => go(location.hash.replace("#", "")));

  /* ---------- init ---------- */
  (async function init() { try {
    state.user = await Api.me();
    if (!state.user) {
      $("dashMain").innerHTML = `<div class="bg-ivory border border-sand rounded-2xl p-8 text-center space-y-4"><h1 class="font-serif text-2xl text-forest">Please log in to see your dashboard</h1><p class="text-sm text-muted">The dashboard shows your own reservations and certificate, so it needs a logged-in reviewer.</p><div class="flex flex-wrap gap-3 justify-center"><a href="index.html?auth=login&next=dashboard.html" class="btn-primary px-5 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Log in</a></div></div>`;
      return;
    }
    state.data = await Api.getData(state.user.id);
    state.tickets = await Api.listTickets(state.user.id);
    await refreshBalance();
    $("whoami").textContent = state.user.name;
    const q = new URLSearchParams(location.search).get("support");
    if (q) state.prefillTopic = q;
    go(location.hash.replace("#", "") || "overview");
  } catch (e) { $("dashMain").innerHTML = '<div class="bg-ivory border border-sand rounded-2xl p-6 text-sm"><b>Something went wrong loading the dashboard.</b><br><span class="text-muted">' + esc(e && e.message) + '</span></div>'; } finally { var dm = $("dashMain"); if (dm) dm.removeAttribute("data-loading"); }
})();
})();
