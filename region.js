/* StayReview — regional fee layer. Reads the visitor's country (set by the country sorter) and, for configured
   countries, shows the local fee + USD equivalent and switches the checkout link. Everyone else: no change.
   Load after core.js / backend.js and country-config.js, before page scripts. */
(function () {
  "use strict";
  var SR = window.SR, CFG = window.COUNTRY_CONFIG, LINKS = window.CHARIOW_LINKS || {};
  if (!SR || !CFG) return;
  var code = ""; try { code = localStorage.getItem("sr_country") || ""; } catch (e) {}
  var c = CFG[code], link = LINKS[code] || "";
  var active = !!c;   // configured countries always show their local fee; payment opens only when a link (or agent) exists

  /* global link override only if you paste one in DEFAULT */
  if (!active) {
    if (LINKS.DEFAULT) { try { Object.defineProperty(SR.CERT_CONFIG, "checkoutUrl", { get: function () { return LINKS.DEFAULT; }, set: function () {}, configurable: true, enumerable: true }); Object.defineProperty(SR.Payments, "checkoutUrl", { get: function () { return LINKS.DEFAULT; }, set: function () {}, configurable: true, enumerable: true }); } catch (e) {} }
    return;
  }
  var st = { fee: c.fee, rate: c.usdRate };
  var usd = function () { return Math.round(st.fee / st.rate * 100) / 100; };
  var local = function () { return Math.round(st.fee).toLocaleString("en-US") + " " + c.currency; };
  var usdFirst = false; try { usdFirst = localStorage.getItem("sr_currency") === "USD"; } catch (e) {}
  var usdTxt = function () { return "$" + usd().toFixed(2); };
  var both = function () { return usdFirst ? usdTxt() + " USD (" + local() + ")" : local() + " (≈ " + usdTxt() + ")"; };
  window.SR_REGION = { code: code, cfg: c, local: local, usd: usd, both: both, active: true };

  try {
    Object.defineProperty(SR.CERT_CONFIG, "price", { get: usd, set: function () {}, configurable: true, enumerable: true });
    if (c.method === "chariow") {
      Object.defineProperty(SR.Payments, "isLive", { get: function () { return !!link; }, set: function () {}, configurable: true, enumerable: true });
      Object.defineProperty(SR.CERT_CONFIG, "checkoutUrl", { get: function () { return link; }, set: function () {}, configurable: true, enumerable: true });
      Object.defineProperty(SR.Payments, "checkoutUrl", { get: function () { return link; }, set: function () {}, configurable: true, enumerable: true });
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
  if (c.method === "agent") (async function () {
    try { var r = await SR.sb.from("settings").select("value").eq("key", "mw").maybeSingle(), v = r.data && r.data.value; if (v) { if (+v.feeMwk > 0) st.fee = +v.feeMwk; if (+v.mwkPerUsd > 0) st.rate = +v.mwkPerUsd; fill(); } } catch (e) {}
  })();
})();
