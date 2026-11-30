/* StayReview — Reviewer Certification flow (uses core.js). */
(function () {
  "use strict";
  const { Api, Payments, CERT_CONFIG, DEV, priceText } = window.SR;

  /* =====================================================================
     TEST CONTENT
     BACKEND: grade the test on the server and never ship answers to the browser.
  ====================================================================== */
  const BACKGROUNDS = ["Hospitality professional", "Interior design or architecture", "Travel and tourism", "Quality assurance, UX or research", "Frequent traveller / independent reviewer"];
  const YEARS = ["Under 1 year", "1–2 years", "3–5 years", "6–10 years", "10+ years"];
  const QUESTIONS = [
    { q: "Which lobby-lighting observation is most useful in a StayReview report?",
      options: ["The lobby looks lovely and welcoming.", "Warm downlights over the seating area, but glare on the marble near the reception desk at about 4 pm.", "I liked the lighting a lot.", "Other hotels in the city have better lighting."], answer: 1 },
    { q: "A brief requires an on-site visit and you cannot attend on your date. What should you do?",
      options: ["Write the report from the hotel’s online photos.", "Ask a friend to describe it and write it up.", "Cancel the reservation and choose a brief you can complete.", "Submit the report anyway and explain later."], answer: 2 },
    { q: "Which of these is NOT acceptable in a submitted report?",
      options: ["Timestamped observations from your visit.", "Screenshots of a public booking page for a digital audit.", "Describing a stay you did not take, based on other people’s reviews.", "Noting a rubric point you could not assess, and why."], answer: 2 },
    { q: "Staff were curt at check-in but very helpful later. How should you report it?",
      options: ["Mention only the curt moment.", "Mention only the helpful moment.", "Record both, with time, context and outcome, without personal attacks.", "Leave staff out of the report."], answer: 2 },
    { q: "You are a close friend of the hotel’s owner and you are offered that hotel’s brief. What is correct?",
      options: ["Take it and keep the friendship quiet.", "Take it and give a balanced review.", "Decline the brief and disclose the relationship.", "Take it and ask the owner what to write."], answer: 2 },
    { q: "In a rate audit, a resort fee only appears at the final checkout step. How do you record it?",
      options: ["Say the pricing is generally clear.", "Note the step where the fee appeared, screenshot it, and compare it to the total shown earlier.", "Ignore it, since no purchase was made.", "Guess how much the fee is."], answer: 1 },
    { q: "The rubric asks you to time the concierge’s acknowledgement. Which entry is correct?",
      options: ["The concierge was quick.", "Acknowledged me about 20 seconds after I reached the desk (14:05).", "Service was fine overall.", "I think it took a while."], answer: 1 },
    { q: "You photograph a lounge on an on-site visit. What is the right approach?",
      options: ["Photograph guests and staff clearly to show how busy it was.", "Capture the space and details only, and avoid identifiable guests or staff.", "Film the entire stay continuously.", "Take no notes, since photos are enough."], answer: 1 },
    { q: "When does a reviewer’s reward get credited on StayReview?",
      options: ["As soon as the reservation is made.", "When the report is submitted.", "After the report is reviewed and approved.", "After the reviewer has been certified for a year."], answer: 2 },
    { q: "In a remote audit, the listed room size and the floor plan disagree. How should you record it?",
      options: ["Pick the larger figure and move on.", "Record both figures with their sources and screenshots, and flag the discrepancy for clarification.", "Assume the hotel is lying.", "Leave it out so the report stays positive."], answer: 1 }
  ];
  const SCENARIO = "<strong>Fictional property: Harbour House Hotel.</strong> The published listing for the “Lakeview Deluxe Room” says: 38 m², blackout curtains, work desk, soaking tub, “quiet floor”. The photo gallery shows a bed and a window view, a shower-only bathroom, and no desk. The floor plan labels the room 31 m². The listing calls the cancellation policy “flexible”, but the rate page says non-refundable within 7 days of arrival. Write a short assessment: list the discrepancies you found, explain how you would record the evidence, and say what you would ask the hotel to clarify.";

  /* =====================================================================
     HELPERS + STATE
  ====================================================================== */
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); } catch (e) { return iso; } };
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const state = { user: null, cert: null, order: null };

  let toastTimer = null;
  function toast(msg) {
    $("toastMessage").textContent = msg;
    const t = $("toastNotification");
    t.classList.remove("opacity-0", "translate-y-3"); t.classList.add("opacity-100", "translate-y-0");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.classList.add("opacity-0", "translate-y-3"); t.classList.remove("opacity-100", "translate-y-0"); }, 3200);
  }

  // 1 application, 2 test, 3 sample, 4 fee & submit, "pending", "certified", "rejected"
  function currentStep() {
    const c = state.cert;
    if (!c) return 1;
    if (c.status === "certified") return "certified";
    if (c.status === "pending_review") return "pending";
    if (c.status === "rejected") return "rejected";
    if (!c.application) return 1;
    if (!c.test.passed) return 2;
    if (!c.sample) return 3;
    return 4;
  }

  function renderStepper(step) {
    const labels = ["Application", "Test", "Sample", "Pay & Submit", "Verification"];
    const idx = step === "certified" || step === "rejected" || step === "pending" ? 5 : step;
    $("certStepper").innerHTML = labels.map((label, i) => {
      const n = i + 1, done = step === "certified" ? true : n < idx, active = n === idx && step !== "certified";
      const dot = done ? "bg-forest text-white" : active ? "bg-brass text-white" : "bg-parchment text-muted border border-sand";
      return `<div class="flex items-center gap-2 shrink-0"><span class="w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${dot}">${done ? "✓" : n}</span><span class="text-[11px] font-semibold ${active ? "" : "hidden sm:inline"} ${active || done ? "text-forest" : "text-muted"}">${label}</span></div>${n < 5 ? '<span class="w-4 h-px bg-sand shrink-0"></span>' : ""}`;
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
    ({ 1: renderApplication, 2: renderTest, 3: renderSample, 4: renderFee, pending: renderPending, certified: renderCertified, rejected: renderRejected })[step](body);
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
    const opts = (arr, sel) => arr.map(o => `<option ${o === sel ? "selected" : ""}>${esc(o)}</option>`).join("");
    body.innerHTML = `
      <div><h3 class="font-serif text-xl text-forest">Step 1 · Application</h3>
      <p class="text-xs text-muted mt-1 leading-relaxed">Tell us about your background. You only pay at the final step.</p></div>
      <form id="appForm" class="space-y-3.5" novalidate>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label class="field-label" for="fBackground">Primary background *</label><select id="fBackground" class="field">${opts(BACKGROUNDS, a.background)}</select></div>
          <div><label class="field-label" for="fYears">Relevant experience *</label><select id="fYears" class="field">${opts(YEARS, a.years)}</select></div>
        </div>
        <div><label class="field-label" for="fLanguages">Languages you can write reports in *</label><input id="fLanguages" class="field" value="${esc(a.languages || "")}" placeholder="e.g. English, Swahili" /></div>
        <div><label class="field-label" for="fPortfolio">Portfolio or LinkedIn link (optional)</label><input id="fPortfolio" class="field" value="${esc(a.portfolio || "")}" placeholder="https://" inputmode="url" /></div>
        <div>
          <label class="field-label" for="fStatement">Relevant experience and why you would be a good reviewer *</label>
          <textarea id="fStatement" rows="5" maxlength="1500" class="field" placeholder="Hospitality, design, travel or quality-review experience, and the kinds of properties you have assessed...">${esc(a.statement || "")}</textarea>
          <div class="text-[11px] text-muted mt-1">At least 80 characters.</div>
        </div>
        <label class="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer"><input type="checkbox" id="fConfirm" class="mt-0.5" /><span>I confirm the information above is accurate.</span></label>
        <div class="field-error" id="formErr"></div>
        <button type="submit" class="btn-primary w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-sm">Save &amp; Continue to Test</button>
      </form>`;
  }

  function renderTest(body) {
    const t = state.cert.test, total = QUESTIONS.length;
    const wait = !t.passed && t.lastFailedAt ? new Date(t.lastFailedAt).getTime() + CERT_CONFIG.cooldownHours * 3600000 - Date.now() : 0;
    if (wait > 0) {
      const hrs = Math.max(1, Math.ceil(wait / 3600000));
      body.innerHTML = `
        <h3 class="font-serif text-xl text-forest">Step 2 · Knowledge Test</h3>
        <div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">Your last score was <strong class="text-forest">${t.score}/${t.total}</strong>. The pass mark is <strong class="text-forest">${CERT_CONFIG.passMark}/${total}</strong>. You can retake the test in about <strong class="text-forest">${hrs} ${hrs === 1 ? "hour" : "hours"}</strong>. Nothing has been charged.</div>`;
      return;
    }
    if (!state.order) state.order = shuffle(QUESTIONS.map((_, i) => i));
    body.innerHTML = `
      <div><h3 class="font-serif text-xl text-forest">Step 2 · Knowledge Test</h3>
      <p class="text-xs text-muted mt-1 leading-relaxed">${total} questions. You need ${CERT_CONFIG.passMark} correct answers to pass.${t.attempts ? ` Attempts so far: ${t.attempts}.` : ""}</p></div>
      <form id="testForm" class="space-y-3" novalidate>
        ${state.order.map((qi, n) => { const q = QUESTIONS[qi]; return `
          <fieldset class="bg-alabaster border border-sand rounded-xl p-4 space-y-2.5">
            <legend class="px-1 text-sm font-semibold text-forest leading-snug">${n + 1}. ${esc(q.q)}</legend>
            ${q.options.map((o, oi) => `<label class="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer"><input type="radio" name="q${qi}" value="${oi}" class="mt-0.5" /><span>${esc(o)}</span></label>`).join("")}
          </fieldset>`; }).join("")}
        <div class="field-error" id="formErr"></div>
        <button type="submit" class="btn-primary w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-sm">Submit Test</button>
      </form>`;
  }

  function renderSample(body) {
    const t = state.cert.test;
    body.innerHTML = `
      <div><h3 class="font-serif text-xl text-forest">Step 3 · Sample Review</h3>
      <p class="text-xs text-muted mt-1 leading-relaxed">You passed the test (${t.score}/${t.total}). Now show us how you write a report. Read the fictional listing and assess it.</p></div>
      <div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">${SCENARIO}</div>
      <form id="sampleForm" class="space-y-3.5" novalidate>
        <div>
          <label class="field-label" for="fSample">Your assessment *</label>
          <textarea id="fSample" rows="9" maxlength="4000" class="field" placeholder="Discrepancies found, evidence you would record, and questions for the hotel..."></textarea>
          <div class="flex justify-between mt-1"><div class="field-error" id="formErr"></div><div id="sampleCounter" class="text-[11px] text-muted">0 of 300 characters minimum</div></div>
        </div>
        <label class="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer"><input type="checkbox" id="fOriginal" class="mt-0.5" /><span>I confirm this is my own work.</span></label>
        <div class="field-error" id="formErr2"></div>
        <button type="submit" class="btn-primary w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-sm">Save &amp; Continue</button>
      </form>`;
  }

  function renderFee(body) {
    const live = Payments.isLive, canPay = live || DEV;
    const price = priceText(true);
    const p = state.cert.payment || {};
    body.innerHTML = `
      <div><h3 class="font-serif text-xl text-forest">Step 4 · Pay &amp; submit</h3>
      <p class="text-xs text-muted mt-1 leading-relaxed">Everything is ready. Pay the one-time review fee, add your payment reference, and we verify it in about 10 minutes.</p></div>
      <div class="bg-alabaster border border-sand rounded-xl p-5 space-y-3">
        <div class="flex items-baseline justify-between"><span class="text-xs text-muted">Reviewer Certification review fee</span><span class="font-serif text-2xl text-forest">${esc(price)}</span></div>
        <ul class="text-xs text-muted space-y-1.5 leading-relaxed border-t border-sand pt-3">
          <li>• Covers the review of your application and sample</li>
          <li>• One-time payment, no subscription</li>
          <li>• Verified in about 10 minutes</li>
        </ul>
      </div>
      ${canPay ? "" : `<div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">Online payments are not available yet. Your progress is saved. Come back to this step once payments open.</div>`}
      <div class="space-y-3.5 ${canPay ? "" : "opacity-60 pointer-events-none"}">
        <div class="flex items-start gap-3"><span class="w-6 h-6 rounded-full bg-forest text-white text-[11px] font-bold flex items-center justify-center shrink-0">1</span>
          <div class="flex-1"><div class="text-xs font-semibold text-forest mb-1.5">Pay on the secure checkout page</div>
          <button type="button" id="openCheckoutBtn" class="btn-ghost px-4 py-2.5 rounded-xl text-xs font-semibold" ${canPay ? "" : "disabled"}>Open checkout · ${esc(price)} ↗</button>
          <p class="text-[11px] text-muted mt-1.5 leading-relaxed">Opens in a new tab. Keep your receipt: you will need the payment reference from it.</p></div></div>
        <div class="flex items-start gap-3"><span class="w-6 h-6 rounded-full bg-forest text-white text-[11px] font-bold flex items-center justify-center shrink-0">2</span>
          <div class="flex-1 space-y-2.5"><div class="text-xs font-semibold text-forest">Enter your payment details</div>
            <div><label class="field-label" for="fRef">Payment reference *</label><input id="fRef" class="field" value="${esc(p.ref || "")}" placeholder="Order or receipt number" autocomplete="off" ${canPay ? "" : "disabled"} /></div>
            <div><label class="field-label" for="fPayEmail">Email used at checkout (optional)</label><input id="fPayEmail" class="field" type="email" value="${esc(p.email || (state.user ? state.user.email : ""))}" ${canPay ? "" : "disabled"} /></div></div></div>
        <div class="flex items-start gap-3"><span class="w-6 h-6 rounded-full bg-forest text-white text-[11px] font-bold flex items-center justify-center shrink-0">3</span>
          <div class="flex-1 space-y-2.5"><div class="text-xs font-semibold text-forest">Submit for verification</div>
            <label class="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer"><input type="checkbox" id="fAgree" class="mt-0.5" /><span>The payment reference above is from my checkout receipt.</span></label>
            <div class="field-error" id="formErr"></div>
            <button type="button" id="submitCertBtn" class="btn-primary w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-sm" ${canPay ? "" : "disabled"}>Submit for Verification</button>
            ${DEV ? `<button type="button" id="devPayBtn" class="w-full text-[11px] text-muted underline">Dev mode: fill a simulated payment reference</button>` : ""}</div></div>
      </div>`;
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
      <div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">${esc(c.decisionNote || "We could not approve this application yet. Review your answers and sample, then apply again.")}</div>
      <p class="text-xs text-muted leading-relaxed">You can start a new application whenever you are ready. It follows the same steps.</p>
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

  $("certBody").addEventListener("input", (e) => {
    if (e.target.id === "fSample") $("sampleCounter").textContent = `${e.target.value.trim().length} of 300 characters minimum`;
  });

  $("certBody").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target, btn = form.querySelector('button[type="submit"]');
    setErr("formErr"); setErr("formErr2");

    if (form.id === "appForm") {
      const languages = $("fLanguages").value.trim(), statement = $("fStatement").value.trim(), portfolio = $("fPortfolio").value.trim();
      if (languages.length < 2) return setErr("formErr", "Please list the languages you can write reports in.");
      if (portfolio && !/^https?:\/\/\S+\.\S+/i.test(portfolio)) return setErr("formErr", "Enter a full link starting with http:// or https://, or leave it blank.");
      if (statement.length < 80) return setErr("formErr", "Please write at least 80 characters about your experience.");
      if (!$("fConfirm").checked) return setErr("formErr", "Please confirm the information is accurate.");
      const cert = await busy(btn, "Saving…", () => Api.saveApplication(state.user.id, { background: $("fBackground").value, years: $("fYears").value, languages, portfolio, statement, savedAt: new Date().toISOString() }));
      if (cert) { state.cert = cert; render(); scrollToFlow(); }
    }

    else if (form.id === "testForm") {
      const order = state.order || []; let score = 0, left = 0;
      order.forEach(qi => { const c = form.querySelector(`input[name="q${qi}"]:checked`); if (!c) left++; else if (Number(c.value) === QUESTIONS[qi].answer) score++; });
      if (left) return setErr("formErr", `Please answer all ${order.length} questions (${left} left).`);
      const cert = await busy(btn, "Submitting…", () => Api.recordTestResult(state.user.id, score, order.length));
      if (cert) {
        state.order = null; state.cert = cert; render(); scrollToFlow();
        toast(cert.test.passed ? `Test passed · ${score}/${order.length}` : `Score ${score}/${order.length}. Pass mark is ${CERT_CONFIG.passMark}.`);
      }
    }

    else if (form.id === "sampleForm") {
      const text = $("fSample").value.trim(); let ok = true;
      if (text.length < 300) { setErr("formErr", "Please write at least 300 characters."); ok = false; }
      if (!$("fOriginal").checked) { setErr("formErr2", "Please confirm this is your own work."); ok = false; }
      if (!ok) return;
      const cert = await busy(btn, "Saving…", () => Api.saveSampleDraft(state.user.id, text));
      if (cert) { state.cert = cert; render(); scrollToFlow(); }
    }
  });

  $("certBody").addEventListener("click", async (e) => {
    if (e.target.closest("#openCheckoutBtn")) { Payments.open(); return; }
    if (e.target.closest("#devPayBtn")) { $("fRef").value = "DEV-" + Math.random().toString(16).slice(2, 8).toUpperCase(); $("fRef").dataset.sim = "1"; return; }
    const submit = e.target.closest("#submitCertBtn");
    if (submit) {
      setErr("formErr");
      const ref = $("fRef").value.trim();
      if (ref.length < 4) return setErr("formErr", "Enter the payment reference from your receipt.");
      if (!$("fAgree").checked) return setErr("formErr", "Please confirm the payment reference is from your receipt.");
      await busy(submit, "Submitting…", async () => {
        await Api.recordPayment(state.user.id, { ref, email: $("fPayEmail").value, simulated: $("fRef").dataset.sim === "1" });
        state.cert = await Api.submitCertification(state.user.id);
        render(); scrollToFlow(); toast("Submitted for verification");
      });
      return;
    }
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
    $("testFacts").textContent = `${QUESTIONS.length} questions (pass mark ${CERT_CONFIG.passMark})`;
    if (DEV) { const b = $("devBanner"); b.classList.remove("hidden"); b.textContent = "Dev mode on. Console: StayReviewDev.approve(), StayReviewDev.reject(), StayReviewDev.clearCooldown()."; }
    if (window.SRHelp) SRHelp.mount($("helpMount"), { tabs: ["faq", "support"], category: "certification", onContact: SR.contactSupport });
    if (window.SRCertificate) SRCertificate.mount($("certSample"), { sample: true });
    try { state.user = await Api.me(); if (state.user) { const d = await Api.getData(state.user.id); state.cert = d.cert; } } catch (e) {}
    renderAuth(); render();
  })();
})();
