/* StayReview — Malawi payment panel on the certification page (additive).
   For visitors who chose Malawi it replaces the application + Chariow checkout with a direct Airtel Money step. */
(function () {
  "use strict";
  var c = ""; try { c = localStorage.getItem("sr_country") || ""; } catch (e) {}
  if (c !== "MW" || !window.SR || !window.MW) return;
  var SR = window.SR, MW = window.MW, body = document.getElementById("certBody"); if (!body) return;
  var T = null, busy = false, note = "";
  var $ = function (id) { return document.getElementById(id); };
  function waiting(mins) { return '<div class="mw"><div class="mw-badge">Malawi • MWK / USD</div><div class="mw-card" style="box-shadow:none"><div style="display:flex;gap:10px;align-items:center"><span class="mw-pulse"></span><h3>Verifying your payment…</h3></div><p class="mw-sub" style="margin-top:8px">Submitted ' + (mins < 1 ? "just now" : mins + " min ago") + '. This page updates by itself and your certificate is issued as soon as the payment is confirmed.</p><div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button type="button" class="mw-btn ghost sm" id="mwRt">Check again</button><button type="button" class="mw-btn ghost sm" id="mwChg">Wrong details? Start over</button></div></div></div>'; }
  function form() {
    var C = MW.cfg;
    return '<div class="mw"><div class="mw-badge">Malawi • MWK / USD</div><h3>Get your certificate</h3><p class="mw-sub">Pay once with Airtel Money. Your certificate is issued as soon as the payment is confirmed.</p>' +
      '<div class="mw-card" style="margin-top:14px;box-shadow:none"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div class="mw-amt" id="mwAmt"></div><span id="mwTg"></span></div>' +
      '<dl class="mw-kv"><dt>Method</dt><dd>Airtel Money (Malawi)</dd><dt>Send to</dt><dd class="mw-copy"><span class="mw-phone" id="mwPh">' + MW.esc(C.airtel) + '</span><button type="button" class="mw-btn ghost sm" id="mwCp">Copy</button></dd><dt>Recipient</dt><dd>' + MW.esc(C.officer) + '</dd><dt>Role</dt><dd>' + MW.esc(C.role) + '</dd></dl></div>' +
      '<div class="mw-card" style="margin-top:12px;box-shadow:none"><div class="mw-sec">How to pay</div><ol class="mw-ol"><li>Dial <b>*211#</b> or open the <b>Airtel Money app</b>.</li><li>Choose <b>Send Money</b> and enter <b>' + MW.esc(C.airtel) + '</b>.</li><li>Enter the exact amount and your PIN. The name should show <b>' + MW.esc(C.officer) + '</b>.</li><li>Keep the confirmation SMS and enter its details below.</li></ol></div>' +
      '<form id="mwF" novalidate class="mw-card" style="margin-top:12px;box-shadow:none"><div class="mw-sec">Confirm your payment</div>' +
      '<label class="mw-field" style="margin-top:8px"><span>Phone number you paid from</span><input id="mwPhone" inputmode="tel" autocomplete="tel" placeholder="0991 234 567 or +265 99…"/></label>' +
      '<label class="mw-field"><span>Transaction ID (from the Airtel SMS)</span><input id="mwTx" autocapitalize="characters" autocomplete="off" placeholder="e.g. CI241212.1234.A56789"/></label>' +
      '<div class="mw-note">Each Transaction ID can be used once.</div>' + (note ? '<div class="mw-err">' + MW.esc(note) + '</div>' : '') + '<div id="mwMsg"></div>' +
      '<button class="mw-btn" id="mwSub" style="width:100%;margin-top:14px">Verify my payment</button></form></div>';
  }
  function money() { var e = $("mwAmt"); if (e) e.innerHTML = MW.price(MW.cfg.feeMwk) + "<small>" + (MW.mode === "MWK" ? "≈ " + MW.fmtUsd(MW.usd(MW.cfg.feeMwk)) : MW.fmtMwk(MW.cfg.feeMwk)) + "</small>"; }
  async function check(manual) {
    var t = MW.token.get(); if (!t || busy) return false;
    var r = await SR.sb.rpc("mw_check", { p_token: t }), s = r.data && r.data.status;
    if (s === "verified" || s === "used") {
      busy = true; clearInterval(T);
      body.innerHTML = '<div class="mw"><div class="mw-card" style="box-shadow:none"><h3>✅ Payment verified</h3><p style="color:#5C6259">Issuing your certificate…</p></div></div>';
      var cl = await SR.sb.rpc("mw_claim", { p_token: t });
      if (cl.error) { busy = false; body.innerHTML = '<div class="mw"><div class="mw-err">' + MW.esc(cl.error.message) + '</div></div>'; return true; }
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
    body.dataset.mw = "1"; body.innerHTML = form(); money(); MW.toggle($("mwTg"));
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
