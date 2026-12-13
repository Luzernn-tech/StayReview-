/* StayReview — pay and start. One clean payment card. Paying (Chariow) issues the certificate automatically. */
(function () {
  "use strict";
  var SR = window.SR, Api = SR.Api, $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var body = $("certBody"), user = null, timer = null, waiting = false;
  var toast = function (m) { var t = $("toastNotification"); $("toastMessage").textContent = m; t.classList.remove("opacity-0", "translate-y-3"); setTimeout(function () { t.classList.add("opacity-0", "translate-y-3"); }, 3000); };
var STEPS = function (n, a) { var l = a || ["Pay", "Confirm", "Certificate"]; return '<div class="pc-steps">' + l.map(function (t, i) { return (i ? '<span class="pc-bar"></span>' : '') + '<span class="pc-step ' + (i + 1 < n ? 'done' : i + 1 === n ? 'on' : '') + '"><i>' + (i + 1 < n ? '✓' : i + 1) + '</i>' + t + '</span>'; }).join('') + '</div>'; };
  var R = function () { return window.SR_REGION; };
  var badge = function () { var r = R(); return r ? '<div class="pc-badge">' + esc(r.cfg.name) + ' · ' + esc(r.cfg.currency === 'USD' ? 'USD' : (SR.localMode ? r.cfg.currency : 'USD')) + '</div>' : ''; };

  function auth() {
    var a = $("authArea");
    if (user) { a.innerHTML = '<button type="button" id="lo" class="text-xs font-semibold text-muted">Log out</button>'; $("lo").onclick = async function () { await Api.logout(); location.reload(); }; }
    else a.innerHTML = '<a href="auth.html?auth=login&next=certification.html" class="text-xs font-semibold text-forest">Log in</a>';
  }
  function loggedOut() {
    body.innerHTML = '<div class="pc">' + badge() + '<h1>Create your account to continue</h1><p class="pc-sub">Register, pay the one-time fee, and your certificate is issued as soon as payment is confirmed.</p>' + STEPS(0) +
      '<a class="pc-btn" href="auth.html?auth=register&next=certification.html">Create account</a><p class="pc-hint" style="text-align:center">Already have one? <a class="pc-link" href="auth.html?auth=login&next=certification.html">Log in</a></p></div>';
  }
  function card() {
    var live = !!SR.Payments.isLive, price = SR.priceText(true);
    body.innerHTML = '<div id="appForm" class="pc">' + badge() + '<h1>Get your certificate</h1><p class="pc-sub">One-time fee. It covers the production of your personalized certificate.</p>' + STEPS(1) +
      '<div class="pc-hero"><div class="l">Certificate fee</div><div class="a" data-cert-price="long">' + esc(price) + '<small>One time · no subscription</small></div></div>' +
      '<div class="pc-card"><h2><i>1</i>Pay securely</h2><p class="pc-hint" style="margin-top:0">Tap <b>Pay now</b> and complete payment on the secure checkout. Use the email you registered with: <b>' + esc(user.email) + '</b></p>' +
      '<button type="button" id="openCheckoutBtn" class="pc-btn" style="margin-top:14px" ' + (live ? '' : 'disabled') + '>' + (live ? 'Pay now' : 'Payment not available yet') + '</button></div>' +
      '<div class="pc-card"><h2><i>2</i>We confirm automatically</h2><p class="pc-hint" style="margin-top:0">Your certificate is issued the moment payment is confirmed, usually within a minute. Then you land on your dashboard and can start.</p>' +
      '<div id="waitBox" class="pc-wait hidden"><span class="pc-pulse"></span><span>Waiting for your payment. This unlocks by itself.</span></div></div>' +
      '<details><summary>Paid with a different email?</summary><div style="display:flex;gap:8px;margin-top:10px"><input id="refIn" style="flex:1;min-width:0" placeholder="Order ID from your receipt" /><button type="button" id="refGo" class="pc-btn ghost sm">Check</button></div><div id="refMsg" class="pc-note"></div></details></div>';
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
