/* StayReview — Malawi card for the dashboard (additive). Does nothing for non-Malawi accounts. */
(function () {
  "use strict";
  if (!window.SR || !window.MW) return;
  var SR = window.SR, MW = window.MW, main = document.getElementById("dashMain"); if (!main) return;
  var me = null, cert = null, busy = false;
  function card() {
    var c = cert, mw = c.mw, d = new Date(c.issuedAt || c.decidedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    var el = document.createElement("section"); el.id = "mwCard"; el.className = "mw";
    el.innerHTML = '<div class="mw-card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><div class="mw-eyebrow">🇲🇼 Malawi member</div><h3 style="margin-top:2px">Your official certificate is active</h3></div><span id="mwTg"></span></div><div class="mwd" style="margin-top:14px"><div class="thumb">' + MW.certSvg({ name: me.name, id: c.certificateId, date: d, officer: mw.officer, role: mw.role }) + '</div><div><dl class="mw-kv" style="margin-top:0"><dt>Status</dt><dd style="color:#14653F">Verified ✓</dd><dt>Certificate ID</dt><dd style="font-family:DM Mono,monospace">' + MW.esc(c.certificateId) + '</dd><dt>Issued</dt><dd>' + d + '</dd><dt>Officer</dt><dd>' + MW.esc(mw.officer) + '</dd><dt>Receipt</dt><dd>' + MW.priceBoth(mw.amountMwk) + '<br><span class="mw-note" style="font-family:DM Mono,monospace">' + MW.esc(mw.txid) + '</span></dd></dl><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><a class="mw-btn sm" href="mw-certificate.html">Open / Print PDF</a></div></div></div></div>';
    return el;
  }
  var RE = /\$(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?![\d.]*\s*(?:·|\(|MWK))/g;
  function dual(root) { return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { var p = n.parentNode; if (!p || /SCRIPT|STYLE|INPUT|TEXTAREA|OPTION|SVG|TEXT|TSPAN/i.test(p.nodeName) || p.closest("#mwCard,[data-mwd]")) return NodeFilter.FILTER_REJECT; return n.nodeValue.indexOf("$") > -1 && n.nodeValue.indexOf("MWK") < 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } }), nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (t) { t.nodeValue = t.nodeValue.replace(RE, function (m, a) { var v = parseFloat(a.replace(/,/g, "")); return m + " (≈ " + MW.fmtMwk(v * MW.cfg.mwkPerUsd) + ")"; }); });
  }
  function apply() {
    if (busy || !cert) return; busy = true;
    try {
      if (!document.getElementById("mwCard") && main.firstElementChild) { main.insertBefore(card(), main.firstChild); MW.toggle(document.getElementById("mwTg")); }
      dual(main);
    } finally { busy = false; }
  }
  (async function () {
    try {
      me = await SR.Api.me(); if (!me || me.country !== "MW") return;
      var d = await SR.Api.getData(me.id); cert = d.cert; if (!cert || cert.status !== "certified" || !cert.mw) return;
      await MW.loadCfg();
      new MutationObserver(function () { apply(); }).observe(main, { childList: true, subtree: true, characterData: true });
      apply();
      try { if (sessionStorage.getItem("sr_mw_new")) { sessionStorage.removeItem("sr_mw_new"); } } catch (e) {}
    } catch (e) {}
  })();
})();
