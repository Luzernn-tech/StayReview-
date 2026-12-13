/* StayReview — Malawi payment panel on the certification page (additive).
   For visitors who chose Malawi it replaces the application + Chariow checkout with a direct Airtel Money step. */
(function () {
  "use strict";
  var c = ""; try { c = localStorage.getItem("sr_country") || ""; } catch (e) {}
  if (c !== "MW" || !window.SR || !window.MW) return;
  var SR = window.SR, MW = window.MW, body = document.getElementById("certBody"); if (!body) return;
var STEPS = function (n, a) { var l = a || ["Pay", "Confirm", "Certificate"]; return '<div class="pc-steps">' + l.map(function (t, i) { return (i ? '<span class="pc-bar"></span>' : '') + '<span class="pc-step ' + (i + 1 < n ? 'done' : i + 1 === n ? 'on' : '') + '"><i>' + (i + 1 < n ? '✓' : i + 1) + '</i>' + t + '</span>'; }).join('') + '</div>'; };
  var T = null, busy = false, note = "";
  var $ = function (id) { return document.getElementById(id); };
  function waiting(mins) { return '<div class="pc"><div class="pc-badge">Malawi · MWK</div><h1>Verifying your payment</h1><p class="pc-sub">Moses is confirming your Airtel Money payment. This page updates by itself.</p>' + STEPS(2) + '<div class="pc-wait"><span class="pc-pulse"></span><span>' + (mins >= 1 ? 'Submitted ' + mins + ' min ago. ' : '') + 'Usually confirmed within a few minutes.</span></div><div class="pc-card"><button type="button" class="pc-btn" id="mwRt">Check now</button><button type="button" class="pc-btn ghost" id="mwChg" style="margin-top:10px">Entered something wrong? Start again</button></div></div>'; }
  function form() {
    var C = MW.cfg;
    return '<div class="pc"><div class="pc-badge">Malawi · ' + (MW.mode === "USD" ? "USD" : "MWK") + '</div><h1>Get your certificate</h1><p class="pc-sub">One-time fee. It covers the production of your personalized certificate.</p>' + STEPS(1, ["Send", "Confirm", "Certificate"]) +
      '<div class="pc-hero"><div class="l">Certificate fee</div><div class="a" id="mwAmt"></div></div>' +
      '<div class="pc-card"><h2><i>1</i>Send the money</h2><dl class="pc-kv"><dt>Method</dt><dd>Airtel Money</dd><dt>Send to</dt><dd class="pc-copy"><span class="pc-phone" id="mwPh">' + MW.esc(C.airtel) + '</span><button type="button" class="pc-btn ghost sm" id="mwCp">Copy</button></dd><dt>Recipient</dt><dd>' + MW.esc(C.officer) + '</dd></dl>' +
      '<p class="pc-hint">Dial <b>*211#</b> or open the Airtel Money app, send the <b>exact amount</b>, and keep the confirmation SMS.</p></div>' +
      '<form id="mwF" novalidate class="pc-card"><h2><i>2</i>Confirm your payment</h2>' +
      '<label class="pc-field" style="margin-top:0"><span>Phone number you paid from</span><input id="mwPhone" inputmode="tel" autocomplete="tel" placeholder="0991 234 567"/></label>' +
      '<label class="pc-field"><span>Transaction ID (from the Airtel SMS)</span><input id="mwTx" autocapitalize="characters" autocomplete="off" placeholder="e.g. CI241212.1234.A56789"/></label>' +
      '<div class="pc-note">Each Transaction ID can be used once.</div>' + (note ? '<div class="pc-err">' + MW.esc(note) + '</div>' : '') + '<div id="mwMsg"></div>' +
      '<button class="pc-btn" id="mwSub" style="margin-top:16px">Verify my payment</button></form>' +
      '<div class="pc-card" style="display:flex;gap:12px;align-items:center"><span class="pc-step on" style="flex:none"><i>3</i></span><div style="font-size:14px;color:#B9C2BB">Once verified, your certificate is issued and you go straight to your dashboard.</div></div></div>';
  }
  function money() { var e = $("mwAmt"); if (e) e.innerHTML = MW.price(MW.cfg.feeMwk) + "<small>One time · no subscription</small>"; }
  async function check(manual) {
    var t = MW.token.get(); if (!t || busy) return false;
    var r = await SR.sb.rpc("mw_check", { p_token: t }), s = r.data && r.data.status;
    if (s === "verified" || s === "used") {
      busy = true; clearInterval(T);
      body.innerHTML = '<div class="pc"><div class="pc-badge">Malawi</div><h1>Payment verified</h1><p class="pc-sub">Issuing your certificate…</p>' + STEPS(3) + '</div>';
      var cl = await SR.sb.rpc("mw_claim", { p_token: t });
      if (cl.error) { busy = false; body.innerHTML = '<div class="pc"><div class="pc-err">' + MW.esc(cl.error.message) + '</div></div>'; return true; }
      MW.token.clear(); location.href = "dashboard.html"; return true;
    }
    if (s === "rejected") { clearInterval(T); note = (r.data && r.data.note) || "We could not confirm this payment."; MW.token.clear(); draw(); return true; }
    if (s === "pending") {
      var mins = Math.floor((Date.now() - (+localStorage.getItem("sr_mw_at") || Date.now())) / 60000);
      body.innerHTML = waiting(mins);
      $("mwRt").onclick = function () { check(true); }; $("mwChg").onclick = function () { MW.token.clear(); clearInterval(T); note = ""; draw(); };
      clearInterval(T); T = setInterval(check, 8000); return true;
    }
    MW.token.clear(); return false;
  }
  function draw() {
    body.dataset.mw = "1"; body.innerHTML = form(); money(); 
    $("mwCp").onclick = function () { MW.copy(MW.cfg.airtel); };
    $("mwF").onsubmit = async function (e) {
      e.preventDefault(); var m = $("mwMsg"), b = $("mwSub"); m.innerHTML = ""; b.disabled = true; b.textContent = "Submitting…";
      try { var r = await SR.sb.rpc("mw_submit_payment", { p_phone: $("mwPhone").value, p_txid: $("mwTx").value }); if (r.error) throw new Error(r.error.message); note = ""; MW.token.set(r.data.token); try { localStorage.setItem("sr_mw_at", String(Date.now())); } catch (x) {} await check(); }
      catch (x) { m.innerHTML = '<div class="mw-err">' + MW.esc(x.message) + '</div>'; b.disabled = false; b.textContent = "Verify my payment"; }
    };
  }
  document.addEventListener("mwmode", money);
  /* take over only when the normal application form is showing (not pending / certified) */
  var obs = new MutationObserver(function () { if (body.querySelector("#appForm") && !busy) { obs.disconnect(); start(); } });
  async function start() { await MW.loadCfg(); if (!(await check())) draw(); obs.observe(body, { childList: true }); }
  obs.observe(body, { childList: true }); if (body.querySelector("#appForm")) { obs.disconnect(); start(); }
})();
