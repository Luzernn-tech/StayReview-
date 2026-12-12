/* StayReview — region layer. If the visitor chose Malawi, the certificate fee shows the Malawi price (USD) everywhere.
   Does nothing for anyone else. Load after core.js / backend.js. */
(function () {
  "use strict";
  var c = ""; try { c = localStorage.getItem("sr_country") || ""; } catch (e) {}
  if (c !== "MW" || !window.SR) return;
  var SR = window.SR, fee = 7000, rate = 1663, usd = function () { return Math.round(fee / rate * 100) / 100; };
  try { Object.defineProperty(SR.CERT_CONFIG, "price", { get: usd, set: function () {}, configurable: true, enumerable: true }); } catch (e) {}
  var refill = function () { try { SR.fillPrices(); } catch (e) {} };
  refill(); document.addEventListener("DOMContentLoaded", refill);
  (async function () {
    try { var r = await SR.sb.from("settings").select("value").eq("key", "mw").maybeSingle(); var v = r.data && r.data.value; if (v) { if (v.feeMwk > 0) fee = +v.feeMwk; if (v.mwkPerUsd > 0) rate = +v.mwkPerUsd; refill(); } } catch (e) {}
  })();
})();
