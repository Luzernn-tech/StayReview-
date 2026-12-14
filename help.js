/* StayReview — tappable Help Center (FAQ + Support bubbles).
   SRHelp.mount(el, { tabs: ["faq","support"], tab: "faq", category: "all", onContact(topic) }) */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const price = () => (window.SR ? window.SR.priceText(true) : "$1 USD");
  const link = (href, text) => `<a href="${href}" class="text-brass-dark font-semibold underline">${text}</a>`;

  const CATS = [["all", "All"], ["account", "Account"], ["certification", "Certification"], ["payments", "Payments"], ["briefs", "Briefs & reports"], ["earnings", "Earnings"]];

  const faq = () => [
    { id: "need-account", cat: "account", q: "Do I need an account to browse?", a: "No. Anyone can browse every brief. You need an account to apply for certification, and a certified account to reserve briefs and submit reports.", rel: ["register", "what-cert"] },
    { id: "register", cat: "account", q: "How do I get started?", a: `Register with your name, email and a password. You then go straight to Reviewer Certification. Once you are certified, your dashboard opens up for reserving briefs and tracking earnings. ${link("/certification", "See the certification steps")}.`, rel: ["what-cert", "fee"] },
    { id: "forgot", cat: "account", q: "I forgot my password", a: "Password reset by email is not live yet. Open the Support tab and choose “I can’t log in” so our team can help.", rel: ["need-account"] },

    { id: "what-cert", cat: "certification", q: "What is Reviewer Certification?", a: `A short application and a one-time certificate fee, handled together on one page. Our team verifies it, usually in about 10 minutes, and you receive a Certified Reviewer certificate and can reserve briefs. ${link("/certification#certificate", "Preview the certificate")}.`, rel: ["why-cert", "why-fee", "fee"] },
    { id: "why-cert", cat: "certification", q: "Why is certification required?", a: "It keeps report quality high and confirms every reviewer has agreed to the standards before taking a brief.", rel: ["what-cert", "fee"] },
    { id: "why-fee", cat: "certification", q: "Why do I pay a certificate fee?", a: "The fee covers the production of your personal certificate document. Every application is handled manually, so the fee also reduces applications that are not serious. It is a one-time payment for the certificate, not a subscription.", rel: ["fee", "what-cert"] },
    { id: "cert-look", cat: "certification", q: "What does the certificate look like?", a: `You can see a sample on the ${link("/certification#certificate", "certification page")}. Your real certificate carries your name, issue date and a certificate ID, and you can print or save it from your dashboard.`, rel: ["what-cert"] },
    { id: "fee", cat: "payments", q: "How much is the certificate fee?", a: `The one-time certificate fee is ${price()}. It covers the production of your certificate document, and you pay it on the same page as your short application.`, rel: ["how-pay", "verify-time"] },
    { id: "verify-time", cat: "payments", q: "How long does verification take?", a: "Usually about 10 minutes after you submit your payment reference. Your dashboard updates by itself, and you can close the page and come back.", rel: ["not-showing", "how-pay"] },
    { id: "how-pay", cat: "payments", q: "How do I pay?", a: "On the certification page, fill in the short application, open the secure checkout link and pay, then come back and send your application. Use the same email at checkout as on the page.", rel: ["verify-time", "not-showing"] },
    { id: "not-showing", cat: "payments", q: "I paid but it isn’t showing", a: "Make sure the email on the certification page matches the one you used at checkout, then send your application. We verify it, usually within about 10 minutes. If it takes longer, send us the receipt through Support.", rel: ["how-pay"] },
    { id: "slots", cat: "briefs", q: "What are slots?", a: "Each brief has a set number of places. “Slots open” shows how many are left. When a brief fills up it moves off the page and a new one takes its place. Cancelling a reservation frees your slot.", rel: ["reserve", "levels"] },
    { id: "new-briefs", cat: "briefs", q: "When do new opportunities appear?", a: "Automatically. Whenever a brief fills up, the next one in line opens. New briefs are also added regularly.", rel: ["slots", "levels"] },
    { id: "levels", cat: "briefs", q: "How many briefs can I reserve?", a: "It depends on your level. Level 1 holds up to 2 open reservations and briefs up to $4. After 3 approved reports you move to Level 2 (3 open, up to $5), and after 8 to Level 3 (4 open, up to $6). There is also a limit of 5 applications per 24 hours.", rel: ["reserve", "new-briefs"] },
    { id: "reserve", cat: "briefs", q: "How do I reserve a brief?", a: "Open a brief and choose Reserve. You must be a Certified Reviewer. Confirmation is instant, and your reservation appears on your dashboard with a reference code.", rel: ["slots", "submit"] },
    { id: "submit", cat: "briefs", q: "How do I submit a report?", a: "On your dashboard, open Reservations, choose the brief and select “Submit Report”. Cover each point in the rubric with specifics, and confirm the report is your own work.", rel: ["rejected", "paid"] },
    { id: "remote", cat: "briefs", q: "Do I have to travel?", a: "Not always. Remote briefs are done online from published material. On-site briefs need you to visit the property. The mode is shown on every brief.", rel: ["reserve"] },
    { id: "rejected", cat: "briefs", q: "What happens after I submit a report?", a: "Our team reviews it against the brief’s rubric. Specific, original reports that cover every point are approved and the reward is added to your balance. You can follow the status of every report on your dashboard.", rel: ["submit", "paid"] },
    { id: "how-much", cat: "earnings", q: "How much can I earn?", a: "Each brief shows its own reward per approved report. Your level decides which briefs you can reserve, and higher levels unlock higher-paying briefs.", rel: ["paid", "levels"] },
    { id: "paid", cat: "earnings", q: "When is my reward credited?", a: "After your report has been reviewed and approved. Approved rewards show in your dashboard balance.", rel: ["withdraw"] },
    { id: "withdraw", cat: "earnings", q: "How do I withdraw?", a: "Open Payouts in your dashboard, add a payout account (mobile money, bank transfer, PayPal or USDT) and request a withdrawal once your approved balance reaches the minimum. Our team reviews each request and sends the payment to your account manually.", rel: ["paid", "how-much"] }
  ];

  const support = () => [
    { id: "s-pay", q: "Payment not confirmed", a: "Check the checkout email matches the one on your application, or add the reference from your receipt. If it still does not match, send us the receipt.", contact: true },
    { id: "s-login", q: "I can’t log in", a: "Check the email you registered with and try again. Password reset by email is not live yet, so send us a request and we will help you back in.", contact: true },
    { id: "s-report", q: "Question about my report", a: "Your report status is on your dashboard under Reservations. If you believe a report was not reviewed fairly, send us the brief code and reference.", contact: true },
    { id: "s-details", q: "Change my details", a: `You can edit your name, strength and location in ${link("/dashboard#profile", "Dashboard › Profile")}. To change your email, contact us.`, contact: true },
    { id: "s-delete", q: "Delete my account", a: `You can delete your account and data from ${link("/dashboard#profile", "Dashboard › Profile")}. This cannot be undone.`, contact: false },
    { id: "s-brief", q: "Problem with a brief", a: "Tell us the brief code (for example SR-104) and what looks wrong, such as a mismatch in the details or a broken link.", contact: true },
    { id: "s-other", q: "Something else", a: "Send us a message and we will get back to you.", contact: true }
  ];

  function mount(el, opts) {
    if (!el) return;
    opts = Object.assign({ tabs: ["faq", "support"], tab: "faq", category: "all", onContact: null }, opts || {});
    const F = faq(), S = support();
    const st = { tab: opts.tabs.includes(opts.tab) ? opts.tab : opts.tabs[0], cat: opts.category, sel: null, typing: false };
    let timer = null;

    const pill = (active) => active ? "bg-forest text-white border-forest" : "bg-ivory text-forest border-sand hover:border-brass";

    function chat() {
      if (!st.sel) return `<div class="flex items-center gap-2 text-xs text-muted py-6 justify-center"><span class="w-2 h-2 rounded-full bg-brass"></span>Tap a bubble above to see the answer.</div>`;
      const list = st.tab === "faq" ? F : S;
      const item = list.find(x => x.id === st.sel); if (!item) return "";
      const bubbleAnswer = st.typing
        ? `<div class="srh-in inline-flex items-center gap-1.5 bg-ivory border border-sand rounded-2xl rounded-bl-sm px-4 py-3" aria-label="Typing"><span class="srh-dot"></span><span class="srh-dot"></span><span class="srh-dot"></span></div>`
        : `<div class="srh-in max-w-[92%] bg-ivory border border-sand rounded-2xl rounded-bl-sm px-4 py-3 text-xs sm:text-[13px] text-muted leading-relaxed">${item.a}
            ${item.contact ? `<div class="mt-3"><button type="button" data-srh-contact="${esc(item.q)}" class="btn-primary px-4 py-2 rounded-full text-[11px] font-semibold">Contact support →</button></div>` : ""}</div>`;
      const related = !st.typing && item.rel ? `<div class="srh-in pt-1"><div class="text-[10px] font-bold uppercase tracking-wider text-muted mb-2">Related</div><div class="flex flex-wrap gap-2">${item.rel.map(id => { const r = F.find(x => x.id === id); return r ? `<button type="button" data-srh-q="${r.id}" class="px-3 py-1.5 rounded-full border border-sand bg-alabaster text-[11px] font-medium text-forest hover:border-brass text-left">${esc(r.q)}</button>` : ""; }).join("")}</div></div>` : "";
      return `<div class="space-y-3" aria-live="polite">
        <div class="flex justify-end"><div class="srh-in max-w-[88%] bg-forest text-white rounded-2xl rounded-br-sm px-4 py-2.5 text-xs sm:text-[13px] leading-snug">${esc(item.q)}</div></div>
        <div class="flex justify-start">${bubbleAnswer}</div>${related}</div>`;
    }

    function render() {
      const showTabs = opts.tabs.length > 1;
      const items = st.tab === "faq" ? F.filter(x => st.cat === "all" || x.cat === st.cat) : S;
      el.innerHTML = `
        <style>
          @keyframes srhIn { from { opacity: 0; transform: translateY(8px) scale(.98); } to { opacity: 1; transform: none; } }
          .srh-in { animation: srhIn .28s cubic-bezier(.16,1,.3,1) both; }
          .srh-dot { width: 6px; height: 6px; border-radius: 9999px; background: #9E825C; display: inline-block; animation: srhDot 1s infinite ease-in-out; }
          .srh-dot:nth-child(2) { animation-delay: .15s; } .srh-dot:nth-child(3) { animation-delay: .3s; }
          @keyframes srhDot { 0%, 80%, 100% { opacity: .25; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-3px); } }
          @media (prefers-reduced-motion: reduce) { .srh-in, .srh-dot { animation: none; } }
        </style>
        ${showTabs ? `<div class="inline-flex p-1 bg-parchment rounded-full mb-5 text-xs font-semibold" role="tablist">
          ${opts.tabs.map(t => `<button type="button" role="tab" aria-selected="${st.tab === t}" data-srh-tab="${t}" class="px-5 py-2 rounded-full transition-colors ${st.tab === t ? "bg-ivory text-forest shadow-sm" : "text-muted hover:text-forest"}">${t === "faq" ? "Questions" : "Support"}</button>`).join("")}</div>` : ""}
        ${st.tab === "faq" ? `<div class="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-3" role="group" aria-label="Question categories">
          ${CATS.map(([id, label]) => `<button type="button" data-srh-cat="${id}" aria-pressed="${st.cat === id}" class="shrink-0 px-3.5 py-1.5 rounded-full border text-[11px] font-semibold transition-colors ${pill(st.cat === id)}">${label}</button>`).join("")}</div>`
          : `<p class="text-xs text-muted mb-3">What do you need help with? Tap a topic.</p>`}
        <div class="flex flex-wrap gap-2 mb-5" role="group" aria-label="${st.tab === "faq" ? "Questions" : "Support topics"}">
          ${items.map(x => `<button type="button" data-srh-q="${x.id}" aria-pressed="${st.sel === x.id}" class="px-3.5 py-2 rounded-2xl border text-left text-xs font-medium leading-snug transition-colors ${pill(st.sel === x.id)}">${esc(x.q)}</button>`).join("")}
        </div>
        <div class="bg-alabaster border border-sand rounded-2xl p-4 sm:p-5 min-h-[150px]" id="srhChat">${chat()}</div>`;
    }

    el.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-srh-tab]");
      if (tab) { st.tab = tab.dataset.srhTab; st.sel = null; render(); return; }
      const cat = e.target.closest("[data-srh-cat]");
      if (cat) { st.cat = cat.dataset.srhCat; st.sel = null; render(); return; }
      const q = e.target.closest("[data-srh-q]");
      if (q) {
        const id = q.dataset.srhQ;
        // a "related" bubble may point at a question outside the current category: switch to it
        if (st.tab === "faq") { const it = F.find(x => x.id === id); if (it && st.cat !== "all" && it.cat !== st.cat) st.cat = it.cat; }
        st.sel = id; st.typing = true; render(); clearTimeout(timer);
        timer = setTimeout(() => { st.typing = false; render(); }, 260);
        return;
      }
      const c = e.target.closest("[data-srh-contact]");
      if (c && typeof opts.onContact === "function") opts.onContact(c.dataset.srhContact);
    });

    render();
  }

  window.SRHelp = { mount };
})();
