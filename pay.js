/* StayReview — pay and start. One clean payment card. Paying (Chariow) issues the certificate automatically. */
(function () {
  "use strict";
  var SR = window.SR, Api = SR.Api, $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var body = $("certBody"), user = null, timer = null, waiting = false;
  var toast = function (m) { var t = $("toastNotification"); $("toastMessage").textContent = m; t.classList.remove("opacity-0", "translate-y-3"); setTimeout(function () { t.classList.add("opacity-0", "translate-y-3"); }, 3000); };
  var R = function () { return window.SR_REGION; };
  var badge = function () { var r = R(); return r ? '<div class="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-parchment border border-sand rounded-full px-2.5 py-1 mb-3">' + esc(r.cfg.name) + ' • ' + esc(r.cfg.currency) + ' / USD</div>' : ""; };

  function auth() {
    var a = $("authArea");
    if (user) { a.innerHTML = '<button type="button" id="lo" class="text-xs font-semibold text-muted">Log out</button>'; $("lo").onclick = async function () { await Api.logout(); location.reload(); }; }
    else a.innerHTML = '<a href="index.html?auth=login&next=certification.html" class="text-xs font-semibold text-forest">Log in</a>';
  }
  function loggedOut() {
    body.innerHTML = '<div class="bg-ivory border border-sand rounded-2xl p-5">' + badge() + '<h1 class="text-xl font-semibold text-forest">Create your account to continue</h1><p class="text-[13px] text-muted mt-1.5 leading-relaxed">Register, then pay the one-time fee. Your certificate is issued as soon as payment is confirmed.</p><div class="flex gap-2 mt-4"><a class="btn-primary flex-1 text-center px-4 py-3 rounded-xl text-sm font-semibold" href="index.html?auth=register&next=certification.html">Create account</a><a class="flex-1 text-center px-4 py-3 rounded-xl text-sm font-semibold border border-sand" href="index.html?auth=login&next=certification.html">Log in</a></div></div>';
  }
  function card() {
    var live = !!SR.Payments.isLive, price = SR.priceText(true);
    body.innerHTML = '<div id="appForm" class="bg-ivory border border-sand rounded-2xl p-5">' + badge() +
      '<h1 class="text-xl font-semibold text-forest">Get your certificate</h1>' +
      '<div class="mt-4 text-[28px] leading-none font-bold tabular-nums text-forest" data-cert-price="long">' + esc(price) + '</div>' +
      '<p class="text-[13px] text-muted mt-2 leading-relaxed">One-time fee. It covers the production of your personalized certificate. Your certificate is issued as soon as payment is confirmed.</p>' +
      '<button type="button" id="openCheckoutBtn" class="btn-primary w-full mt-5 px-4 py-3.5 rounded-xl text-sm font-semibold" ' + (live ? "" : "disabled") + '>' + (live ? "Pay now" : "Payment not available yet") + '</button>' +
      '<p class="text-xs text-muted mt-3">Pay with the email you registered with: <b class="text-forest">' + esc(user.email) + '</b></p>' +
      '<div id="waitBox" class="hidden mt-4 flex items-center gap-3 bg-parchment rounded-xl p-3 text-[13px] text-forest"><span class="w-2.5 h-2.5 rounded-full bg-brass animate-pulse"></span><span>Waiting for your payment. This unlocks by itself.</span></div>' +
      '<details class="mt-4 text-xs text-muted"><summary class="cursor-pointer font-semibold text-forest">Paid with a different email?</summary><div class="flex gap-2 mt-2"><input id="refIn" class="field flex-1" placeholder="Order ID from your receipt" /><button type="button" id="refGo" class="px-3 rounded-lg border border-sand font-semibold text-forest">Check</button></div><div id="refMsg" class="mt-1"></div></details></div>';
    $("openCheckoutBtn").onclick = function () { if (!SR.Payments.isLive) return; SR.Payments.open(); $("waitBox").classList.remove("hidden"); start(); };
    $("refGo").onclick = async function () { var v = $("refIn").value.trim(); if (v.length < 4) { $("refMsg").textContent = "Enter the order ID from your receipt."; return; } $("refMsg").textContent = "Checking…"; var ok = await claim(v); $("refMsg").textContent = ok ? "" : "We could not find that payment yet."; };
  }
  async function claim(ref) {
    try { var r = await SR.sb.rpc("claim_paid_certificate", { p_ref: ref || null }); if (r.error) throw r.error; if (r.data && r.data.certified) { clearInterval(timer); location.href = "dashboard.html"; return true; } } catch (e) {}
    return false;
  }
  function start() { if (waiting) return; waiting = true; var n = 0; timer = setInterval(async function () { n++; if (await claim()) return; if (n > 180) { clearInterval(timer); waiting = false; } }, 4000); }
  (async function () {
    try { user = await Api.me(); } catch (e) {}
    auth();
    if (!user) return loggedOut();
    if (await claim()) return;
    card();
    if (location.hash === "#paid") { $("waitBox").classList.remove("hidden"); start(); }
  })();
})();
