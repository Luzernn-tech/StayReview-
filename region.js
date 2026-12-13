/* StayReview — regional fee layer. Reads the visitor's country (country page) and currency choice and, for configured
   countries, shows the local fee + USD and uses that country's Chariow link. Config = country-config.js defaults,
   overridden by Admin → Countries (database, cached locally for instant paint). Everyone else: unchanged. */
(function () {
  "use strict";
  var SR = window.SR, CFG = window.COUNTRY_CONFIG, LINKS = window.CHARIOW_LINKS || {};
  if (!SR || !CFG) return;
  var code = "", usdFirst = false;
  try { code = localStorage.getItem("sr_country") || ""; usdFirst = localStorage.getItem("sr_currency") === "USD"; } catch (e) {}
  var dn = null; try { dn = new Intl.DisplayNames(["en"], { type: "region" }); } catch (e) {}
  function merge(db) {
    if (!db) return;
    Object.keys(db).forEach(function (k) {
      var v = db[k] || {}, c = CFG[k] || (CFG[k] = { name: (dn && dn.of(k)) || k, method: "chariow" });
      if (v.currency) c.currency = String(v.currency).toUpperCase();
      if (+v.fee > 0) c.fee = +v.fee;
      if (+v.rate > 0) c.usdRate = +v.rate;
      if (k !== "MW") c.method = "chariow";
      if (v.link) LINKS[k] = String(v.link);
    });
  }
  try { merge(JSON.parse(localStorage.getItem("sr_cc") || "null")); } catch (e) {}
  var c = CFG[code], active = !!c;
  var linkNow = function () { return LINKS[code] || ""; };
  var def = function () { return LINKS.DEFAULT || ""; };

  if (!active) {
    if (def()) { try { Object.defineProperty(SR.CERT_CONFIG, "checkoutUrl", { get: def, set: function () {}, configurable: true, enumerable: true }); Object.defineProperty(SR.Payments, "checkoutUrl", { get: def, set: function () {}, configurable: true, enumerable: true }); } catch (e) {} }
    return;
  }
  var usd = function () { return Math.round(c.fee / c.usdRate * 100) / 100; };
  var local = function () { return Math.round(c.fee).toLocaleString("en-US") + " " + c.currency; };
  var usdTxt = function () { return "$" + usd().toFixed(2); };
  var both = function () { return usdFirst ? usdTxt() + " USD (" + local() + ")" : local() + " (≈ " + usdTxt() + ")"; };
  window.SR_REGION = { code: code, cfg: c, local: local, usd: usd, both: both, active: true };
  try {
    Object.defineProperty(SR.CERT_CONFIG, "price", { get: usd, set: function () {}, configurable: true, enumerable: true });
    if (c.method === "chariow") {
      Object.defineProperty(SR.Payments, "isLive", { get: function () { return !!linkNow(); }, set: function () {}, configurable: true, enumerable: true });
      Object.defineProperty(SR.CERT_CONFIG, "checkoutUrl", { get: linkNow, set: function () {}, configurable: true, enumerable: true });
      Object.defineProperty(SR.Payments, "checkoutUrl", { get: linkNow, set: function () {}, configurable: true, enumerable: true });
    }
  } catch (e) {}
  SR.priceText = function (withCurrency) { return withCurrency === false ? (usdFirst ? usdTxt() : local()) : both(); };
  SR.fillPrices = function () {
    document.querySelectorAll("[data-cert-price]").forEach(function (el) {
      var short = el.getAttribute("data-cert-price") === "short";
      el.textContent = short ? (usdFirst ? usdTxt() : local()) : both();
      var sib = short && el.nextElementSibling; if (sib) sib.textContent = usdFirst ? "USD, one time (≈ " + local() + ")" : "≈ " + usdTxt() + " USD, one time";
    });
  };
  var fill = function () { try { SR.fillPrices(); } catch (e) {} };
  fill(); document.addEventListener("DOMContentLoaded", fill);
  (async function () {
    try {
      var r = await SR.sb.from("settings").select("key,value").in("key", ["countries", "mw"]), rows = r.data || [], n = 0;
      rows.forEach(function (x) {
        if (x.key === "countries") { try { localStorage.setItem("sr_cc", JSON.stringify(x.value)); } catch (e) {} merge(x.value); n++; }
        if (x.key === "mw" && c.method === "agent" && x.value) { if (+x.value.feeMwk > 0) c.fee = +x.value.feeMwk; if (+x.value.mwkPerUsd > 0) c.usdRate = +x.value.mwkPerUsd; }
      });
      fill(); var b = document.getElementById("openCheckoutBtn"); if (b && c.method === "chariow") { var live = !!linkNow(); b.disabled = !live; b.textContent = live ? "Pay now" : "Payment not available yet"; }
    } catch (e) {}
  })();
})();
