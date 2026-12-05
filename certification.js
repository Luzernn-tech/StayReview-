/* StayReview — Reviewer Certification flow (uses core.js). */
(function () {
  "use strict";
  const { Api, Payments, CERT_CONFIG, priceText } = window.SR;

  /* =====================================================================
     OPTIONS
  ====================================================================== */
  const BACKGROUNDS = ["Hospitality professional", "Interior design or architecture", "Travel and tourism", "Quality assurance, UX or research", "Frequent traveller / independent reviewer"];
  const YEARS = ["Under 1 year", "1–2 years", "3–5 years", "6–10 years", "10+ years"];

  /* =====================================================================
     HELPERS + STATE
  ====================================================================== */
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); } catch (e) { return iso; } };
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const state = { user: null, cert: null, whyOpen: false };

  let toastTimer = null;
  function toast(msg) {
    $("toastMessage").textContent = msg;
    const t = $("toastNotification");
    t.classList.remove("opacity-0", "translate-y-3"); t.classList.add("opacity-100", "translate-y-0");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.classList.add("opacity-0", "translate-y-3"); t.classList.remove("opacity-100", "translate-y-0"); }, 3200);
  }

  // 1 application + certificate fee (one page), "pending", "certified", "rejected"
  function currentStep() {
    const c = state.cert;
    if (!c) return 1;
    if (c.status === "certified") return "certified";
    if (c.status === "pending_review") return "pending";
    if (c.status === "rejected") return "rejected";
    return 1;
  }

  function renderStepper(step) {
    const labels = ["Apply & pay", "Verification", "Certified"];
    const idx = step === "certified" ? 4 : step === "pending" || step === "rejected" ? 2 : 1;
    $("certStepper").innerHTML = labels.map((label, i) => {
      const n = i + 1, done = n < idx, active = n === idx;
      const dot = done ? "bg-forest text-white" : active ? "bg-brass text-white" : "bg-parchment text-muted border border-sand";
      return `<div class="flex items-center gap-2 shrink-0"><span class="w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${dot}">${done ? "✓" : n}</span><span class="text-[11px] font-semibold ${active || done ? "text-forest" : "text-muted"}">${label}</span></div>${n < 3 ? '<span class="w-6 h-px bg-sand shrink-0"></span>' : ""}`;
    }).join("");
  }

  /* =====================================================================
     RENDER
  ====================================================================== */
  function render() {
    const body = $("certBody");
    if (!state.user) { renderStepper(1); return renderSignedOut(body); }
    const step = currentStep();
    renderStepper(step);
    if (step !== "pending") stopVerifyTimers();
    ({ 1: renderApplication, pending: renderPending, certified: renderCertified, rejected: renderRejected })[step](body);
  }

  function renderSignedOut(body) {
    body.innerHTML = `
      <div class="text-center space-y-3 py-4">
        <h3 class="font-serif text-2xl text-forest">Log in to begin</h3>
        <p class="text-sm text-muted max-w-md mx-auto leading-relaxed">Certification is tied to your StayReview account so your progress is saved. Register or log in, and you will come straight back here.</p>
        <div class="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
          <a href="index.html?auth=register&next=certification.html" class="btn-primary px-6 py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider">Register</a>
          <a href="index.html?auth=login&next=certification.html" class="btn-ghost px-6 py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider">Log In</a>
        </div>
      </div>`;
  }

  function renderApplication(body) {
    const a = (state.cert && state.cert.application) || {};
    const p = (state.cert && state.cert.payment) || {};
    const live = Payments.isLive, price = priceText(true);
    const opts = (arr, sel) => arr.map(o => `<option ${o === sel ? "selected" : ""}>${esc(o)}</option>`).join("");
    body.innerHTML = `
      <div><h3 class="font-serif text-xl text-forest">Apply for your certificate</h3>
      <p class="text-xs text-muted mt-1 leading-relaxed">One short form and one payment. No test, no sample to write.</p></div>
      ${state.cert && state.cert.paymentNote ? `<div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">${esc(state.cert.paymentNote)}</div>` : ""}
      <form id="appForm" class="space-y-3.5" novalidate>
        <div class="text-[11px] font-bold uppercase tracking-wider text-brass-dark">1 · About you</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label class="field-label" for="fBackground">Primary background *</label><select id="fBackground" class="field">${opts(BACKGROUNDS, a.background)}</select></div>
          <div><label class="field-label" for="fYears">Relevant experience *</label><select id="fYears" class="field">${opts(YEARS, a.years)}</select></div>
        </div>
        <div><label class="field-label" for="fLanguages">Languages you can write reports in *</label><input id="fLanguages" class="field" value="${esc(a.languages || "")}" placeholder="e.g. English, Swahili" /></div>
        <div><label class="field-label" for="fPortfolio">Portfolio or LinkedIn link (optional)</label><input id="fPortfolio" class="field" value="${esc(a.portfolio || "")}" placeholder="https://" inputmode="url" /></div>
        <div>
          <label class="field-label" for="fStatement">Why would you be a good reviewer? *</label>
          <textarea id="fStatement" rows="3" maxlength="1500" class="field" placeholder="A few lines on your travel, hospitality, design or writing experience...">${esc(a.statement || "")}</textarea>
          <div class="text-[11px] text-muted mt-1">At least 40 characters.</div>
        </div>

        <div class="text-[11px] font-bold uppercase tracking-wider text-brass-dark pt-1">2 · Certificate fee</div>
        <div class="bg-alabaster border border-sand rounded-xl p-5 space-y-3">
          <div class="flex items-baseline justify-between gap-3"><span class="text-xs text-muted">One-time certificate fee</span><span class="font-serif text-2xl text-forest">${esc(price)}</span></div>
          <ul class="text-xs text-muted space-y-1.5 leading-relaxed border-t border-sand pt-3">
            <li>• Covers the production of your personal certificate document</li>
            <li>• One-time payment, no subscription</li>
            <li>• Verified in about 10 minutes</li>
          </ul>
          <button type="button" data-act="why" class="text-xs font-semibold text-brass-dark underline underline-offset-2" aria-expanded="${state.whyOpen ? "true" : "false"}" aria-controls="whyBox">Why do I pay?</button>
          <div id="whyBox" class="${state.whyOpen ? "" : "hidden"} bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed space-y-2">
            <p>Your certificate is a personal document that is produced for you, with your name, date and a unique certificate ID.</p>
            <p>Every application is handled by a person, not automatically. The fee covers that work and reduces applications that are not serious, which keeps briefs available for genuine reviewers.</p>
            <p>You pay once. There is no subscription and no charge for anything else on StayReview.</p>
          </div>
          ${live ? "" : `<div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">Online payments are not available yet. Your details are saved. Come back once payments open.</div>`}
          <button type="button" id="openCheckoutBtn" class="btn-ghost px-4 py-2.5 rounded-xl text-xs font-semibold" ${live ? "" : "disabled"}>Pay certificate fee · ${esc(price)} ↗</button>
          <p class="text-[11px] text-muted leading-relaxed">Opens a secure checkout page in a new tab. When you have paid, come back here and send your application.</p>
        </div>
        <div><label class="field-label" for="fPayEmail">Email you used at checkout *</label><input id="fPayEmail" class="field" type="email" value="${esc(p.email || (state.user ? state.user.email : ""))}" autocomplete="email" ${live ? "" : "disabled"} /><div class="text-[11px] text-muted mt-1">We match your payment using this email.</div></div>
        <div><label class="field-label" for="fRef">Payment reference (optional)</label><input id="fRef" class="field" value="${esc(p.ref || "")}" placeholder="Order or receipt number" autocomplete="off" ${live ? "" : "disabled"} /></div>

        <label class="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer"><input type="checkbox" id="fConfirm" class="mt-0.5" /><span>The information above is accurate, and I have paid the certificate fee.</span></label>
        <div class="field-error" id="formErr"></div>
        <button type="submit" class="btn-primary w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-sm" ${live ? "" : "disabled"}>Send Application</button>
      </form>`;
  }

  const VERIFY_MS = 10 * 60 * 1000;
  let verifyTimer = null, pollTimer = null;
  function stopVerifyTimers() { clearInterval(verifyTimer); clearInterval(pollTimer); verifyTimer = pollTimer = null; }
  function verifyProgress() {
    const c = state.cert, started = new Date(c.submittedAt || Date.now()).getTime(), elapsed = Math.max(0, Date.now() - started);
    const pct = Math.min(96, Math.round(elapsed / VERIFY_MS * 100));
    const left = Math.max(1, Math.ceil((VERIFY_MS - elapsed) / 60000));
    return { pct, late: elapsed >= VERIFY_MS, label: elapsed >= VERIFY_MS ? "Taking a little longer than usual. This page updates the moment it’s done." : "About " + left + " minute" + (left === 1 ? "" : "s") + " left" };
  }
  function renderPending(body) {
    const c = state.cert, p = c.payment, v = verifyProgress();
    const dot = (state, n) => state === "done" ? `<span class="w-7 h-7 rounded-full bg-forest text-brass-light flex items-center justify-center shrink-0"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg></span>`
      : state === "active" ? `<span class="verify-dot w-7 h-7 rounded-full bg-brass text-white text-[11px] font-bold flex items-center justify-center shrink-0">${n}</span>`
      : `<span class="w-7 h-7 rounded-full bg-parchment border border-sand text-muted text-[11px] font-bold flex items-center justify-center shrink-0">${n}</span>`;
    body.innerHTML = `
      <div class="text-center space-y-3 py-2">
        <div class="verify-ring mx-auto"><span class="verify-core"><svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m6 2.25a9 9 0 11-18 0 9 9 0 0118 0z"/></svg></span></div>
        <h3 class="font-serif text-2xl text-forest">Verifying your payment</h3>
        <p class="text-sm text-muted max-w-md mx-auto leading-relaxed">This usually takes about <strong class="text-forest">10 minutes</strong>. Stay on this page and it updates by itself, or close it and come back. Your certificate will be waiting in your dashboard.</p>
      </div>
      <div class="bg-alabaster border border-sand rounded-xl p-4 space-y-2.5">
        <div class="h-2 rounded-full bg-sand overflow-hidden"><div id="verifyBar" class="verify-bar h-full rounded-full bg-brass" style="width:${v.pct}%"></div></div>
        <div id="verifyLabel" class="text-[11px] text-muted text-center">${esc(v.label)}</div>
      </div>
      <ol class="space-y-3.5">
        <li class="flex items-center gap-3">${dot("done", 1)}<div><div class="text-xs font-semibold text-forest">Application received</div><div class="text-[11px] text-muted">Submitted ${esc(fmtDate(c.submittedAt))}</div></div></li>
        <li class="flex items-center gap-3">${dot("active", 2)}<div><div class="text-xs font-semibold text-forest">Payment being verified</div><div class="text-[11px] text-muted">${p ? "Reference " + esc(p.ref) : "Checking your payment"}</div></div></li>
        <li class="flex items-center gap-3">${dot("todo", 3)}<div><div class="text-xs font-semibold text-muted">Certificate issued</div><div class="text-[11px] text-muted">Reserve briefs as soon as it appears</div></div></li>
      </ol>
      <a href="dashboard.html" class="btn-ghost block text-center w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider">Go to Dashboard</a>`;
    stopVerifyTimers();
    verifyTimer = setInterval(() => { const bar = $("verifyBar"); if (!bar) return stopVerifyTimers(); const q = verifyProgress(); bar.style.width = q.pct + "%"; $("verifyLabel").textContent = q.label; }, 1000);
    pollTimer = setInterval(async () => {
      try { const d = await Api.getData(state.user.id); if (d.cert && d.cert.status !== "pending_review") { state.cert = d.cert; stopVerifyTimers(); render(); } } catch (e) {}
    }, 5000);
  }

  function renderCertified(body) {
    body.innerHTML = `
      <div class="text-center space-y-3 py-3">
        <div class="w-12 h-12 rounded-full bg-forest text-brass-light flex items-center justify-center mx-auto"><svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg></div>
        <h3 class="font-serif text-2xl text-forest">You are a Certified Reviewer</h3>
        <p class="text-sm text-muted max-w-md mx-auto leading-relaxed">Your certificate is ready. You can now reserve briefs, submit reports and earn rewards for approved work.</p>
      </div>
      <div class="flex flex-col sm:flex-row gap-2.5">
        <a href="dashboard.html#certificate" class="btn-ghost text-center flex-1 py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider">View Certificate</a>
        <a href="dashboard.html" class="btn-primary text-center flex-1 py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider">Open My Dashboard →</a>
      </div>`;
  }

  function renderRejected(body) {
    const c = state.cert;
    body.innerHTML = `
      <h3 class="font-serif text-2xl text-forest">Your application needs a few changes</h3>
      <div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">${esc(c.decisionNote || "We could not approve this application yet. Review your answers, then apply again.")}</div>
      <p class="text-xs text-muted leading-relaxed">You can start a new application whenever you are ready. It is the same single page.</p>
      <button type="button" id="reapplyBtn" class="btn-primary w-full py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Start a New Application</button>`;
  }

  /* =====================================================================
     ACTIONS
  ====================================================================== */
  async function busy(btn, text, fn) {
    const label = btn ? btn.innerHTML : "";
    if (btn) { btn.disabled = true; btn.textContent = text; }
    try { return await fn(); }
    catch (err) { const el = $("formErr"); if (el) el.textContent = err.message; return undefined; }
    finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = label; } }
  }
  const setErr = (id, msg) => { const el = $(id); if (el) el.textContent = msg || ""; };

  $("certBody").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target, btn = form.querySelector('button[type="submit"]');
    setErr("formErr");
    if (form.id !== "appForm") return;
    const languages = $("fLanguages").value.trim(), statement = $("fStatement").value.trim(), portfolio = $("fPortfolio").value.trim();
    const email = $("fPayEmail").value.trim(), ref = $("fRef").value.trim();
    if (languages.length < 2) return setErr("formErr", "Please list the languages you can write reports in.");
    if (portfolio && !/^https?:\/\/\S+\.\S+/i.test(portfolio)) return setErr("formErr", "Enter a full link starting with http:// or https://, or leave it blank.");
    if (statement.length < 40) return setErr("formErr", "Please write at least 40 characters about your experience.");
    if (!window.SR.EMAIL_RE.test(email)) return setErr("formErr", "Enter the email you used at checkout.");
    if (ref && ref.length < 4) return setErr("formErr", "That payment reference looks too short. Check your receipt, or leave it blank.");
    if (!$("fConfirm").checked) return setErr("formErr", "Please confirm the details and that you have paid.");
    await busy(btn, "Sending…", async () => {
      await Api.saveApplication(state.user.id, { background: $("fBackground").value, years: $("fYears").value, languages, portfolio, statement, savedAt: new Date().toISOString() });
      await Api.recordPayment(state.user.id, { ref, email });
      state.cert = await Api.submitCertification(state.user.id);
      render(); scrollToFlow(); toast("Application sent");
    });
  });

  $("certBody").addEventListener("click", async (e) => {
    if (e.target.closest("#openCheckoutBtn")) { Payments.open(); return; }
    const why = e.target.closest("[data-act=why]");
    if (why) { state.whyOpen = !state.whyOpen; const box = $("whyBox"); if (box) box.classList.toggle("hidden", !state.whyOpen); why.setAttribute("aria-expanded", state.whyOpen ? "true" : "false"); return; }
    if (e.target.closest("#reapplyBtn")) {
      try { await Api.reapplyCertification(state.user.id); state.cert = null; render(); scrollToFlow(); }
      catch (err) { toast(err.message); }
    }
  });

  function scrollToFlow() { const el = $("start"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }

  /* =====================================================================
     HEADER + FAQ + INIT
  ====================================================================== */
  function renderAuth() {
    const area = $("authArea");
    if (state.user) {
      area.innerHTML = `<span class="hidden sm:inline text-xs text-muted max-w-[140px] truncate">${esc(state.user.name)}</span>
        <button type="button" id="logoutBtn" class="btn-ghost px-3.5 py-2.5 rounded-lg text-xs font-semibold">Log Out</button>`;
      $("logoutBtn").addEventListener("click", async () => { await Api.logout(); location.reload(); });
    } else {
      area.innerHTML = `<a href="index.html?auth=login&next=certification.html" class="btn-ghost px-4 py-2.5 rounded-lg text-xs font-semibold">Log In</a>
        <a href="index.html?auth=register&next=certification.html" class="btn-primary px-4 py-2.5 rounded-lg text-xs font-semibold">Register</a>`;
    }
  }

  (async function init() {
    $("currentYear").textContent = new Date().getFullYear();
    if (window.SRHelp) SRHelp.mount($("helpMount"), { tabs: ["faq", "support"], category: "certification", onContact: SR.contactSupport });
    if (window.SRCertificate) SRCertificate.mount($("certSample"), { sample: true });
    try { state.user = await Api.me(); if (state.user) { const d = await Api.getData(state.user.id); state.cert = d.cert; } } catch (e) {}
    renderAuth(); render();
  })();
})();
