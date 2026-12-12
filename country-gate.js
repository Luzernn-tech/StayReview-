/* StayReview — country gate (additive overlay). Global visitors keep the normal site exactly as it is.
   Choice is saved in localStorage ("sr_country": "GLOBAL" | "MW") and a cookie. Skipped for crawlers, logged-in users and internal navigation. */
(function () {
  "use strict";
  var K = "sr_country", get = function () { try { return localStorage.getItem(K) || (document.cookie.match(/(?:^|; )sr_country=(\w+)/) || [])[1] || ""; } catch (e) { return ""; } };
  var set = function (v) { try { localStorage.setItem(K, v); } catch (e) {} document.cookie = K + "=" + v + "; path=/; max-age=31536000; SameSite=Lax"; };
  var clear = function () { try { localStorage.removeItem(K); } catch (e) {} document.cookie = K + "=; path=/; max-age=0"; };
  if (/bot|crawl|spider|slurp|bing|facebookexternalhit|preview|lighthouse/i.test(navigator.userAgent)) return;
  var loggedIn = false; try { for (var i = 0; i < localStorage.length; i++) { if (/^sb-.*-auth-token$/.test(localStorage.key(i))) loggedIn = true; } } catch (e) {}
  var internal = false; try { internal = document.referrer && new URL(document.referrer).host === location.host; } catch (e) {}
  var cur = get();

  function chip() {
    var el = document.createElement("button"); el.type = "button"; el.id = "srCountryChip"; el.setAttribute("aria-label", "Switch country");
    el.textContent = "🌍 " + (cur === "MW" ? "Malawi" : "Global") + " · Switch";
    el.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:60;background:#fff;color:#1D231E;border:1px solid #E4DFD3;border-radius:99px;padding:6px 12px;font:600 11px 'DM Sans',system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 20px -10px rgba(20,26,21,.4)";
    el.onclick = function () { clear(); cur = ""; el.remove(); gate(); };
    document.body.appendChild(el);
  }
  function gate() {
    var o = document.createElement("div"); o.id = "srGate"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Choose your country");
    o.style.cssText = "position:fixed;inset:0;z-index:200;background:linear-gradient(150deg,#13211A,#1D231E 55%,#2B3A2F);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto;font-family:'DM Sans',system-ui,sans-serif";
    var card = function (id, flag, t, s) { return '<button type="button" data-c="' + id + '" style="display:flex;gap:14px;align-items:center;text-align:left;width:100%;padding:18px;border-radius:18px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#fff;cursor:pointer;font:inherit"><span style="font-size:34px">' + flag + '</span><span><b style="display:block;font:500 20px \'Playfair Display\',Georgia,serif">' + t + '</b><span style="font-size:13px;color:#D9D4C6">' + s + '</span></span></button>'; };
    o.innerHTML = '<div style="width:100%;max-width:460px;color:#fff"><div style="display:flex;align-items:center;gap:10px;margin-bottom:22px"><span style="width:34px;height:34px;border-radius:99px;background:#C7AE8B;color:#1D231E;display:grid;place-items:center;font:600 19px \'Playfair Display\',serif">S</span><span style="font:600 24px \'Playfair Display\',Georgia,serif">Stay<span style="color:#C7AE8B">Review</span></span></div><div style="font-size:11px;font-weight:700;letter-spacing:.14em;color:#C7AE8B">WELCOME</div><h1 style="font:500 34px/1.15 \'Playfair Display\',Georgia,serif;margin:6px 0 8px">Where are you reviewing from?</h1><p style="color:#D9D4C6;margin:0 0 20px;font-size:15px">We will show you the right way to pay and get certified.</p><div style="display:grid;gap:12px">' +
      card("MW", "🇲🇼", "Malawi", "Pay locally with Airtel Money (MWK)") + card("GLOBAL", "🌍", "Global / other countries", "Pay by card or wallet in USD") + '</div></div>';
    document.body.appendChild(o); document.documentElement.style.overflow = "hidden";
    o.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-c]"); if (!b) return;
      cur = b.dataset.c; set(cur); document.documentElement.style.overflow = "";
      if (cur === "MW") { location.href = "mw.html"; return; }
      o.remove(); chip();
    });
    var f = o.querySelector("button"); if (f) f.focus();
  }
  function run() {
    if (loggedIn) { if (cur) chip(); return; }
    if (cur === "MW" && !internal) { location.replace("mw.html"); return; }
    if (cur) { chip(); return; }
    if (internal) return;
    gate();
  }
  if (document.body) run(); else document.addEventListener("DOMContentLoaded", run);
})();
