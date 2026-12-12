/* StayReview — neutral country sorter. A plain "Select your country" step shown once, before the homepage.
   It only stores the ISO code (localStorage + cookie "sr_country"); nothing on screen hints at what changes.
   The sign-up form's "City / Country" field is filled from it. Not shown to crawlers. */
(function () {
  "use strict";
  var K = "sr_country", ISO = /^[A-Z]{2}$/;
  var CODES = "AF AX AL DZ AS AD AO AI AQ AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BV BR IO BN BG BF BI CV KH CM CA KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF TF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HM VA HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA GS SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UM UY UZ VU VE VN VG VI WF EH YE ZM ZW".split(" ");
  var get = function () { var v = ""; try { v = localStorage.getItem(K) || ""; } catch (e) {} if (!v) { var m = document.cookie.match(/(?:^|; )sr_country=([A-Z]{2})/); v = m ? m[1] : ""; } return ISO.test(v) ? v : ""; };
  var set = function (v) { try { localStorage.setItem(K, v); } catch (e) {} document.cookie = K + "=" + v + "; path=/; max-age=31536000; SameSite=Lax"; };
  var dn = null; try { dn = new Intl.DisplayNames(["en"], { type: "region" }); } catch (e) {}
  var name = function (c) { try { return (dn && dn.of(c)) || c; } catch (e) { return c; } };
  var flag = function (c) { return String.fromCodePoint(c.charCodeAt(0) + 127397, c.charCodeAt(1) + 127397); };
  var LIST = CODES.map(function (c) { return { c: c, n: name(c) }; }).filter(function (x) { return x.n !== x.c; }).sort(function (a, b) { return a.n.localeCompare(b.n); });
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); };

  /* sign-up form: fill "City / Country" from the choice (the visitor can still edit it) */
  function fillSignup(code) {
    var go = function () { var f = document.getElementById("regLocation"); if (f && !f.value) f.value = name(code); return !!f; };
    if (!go()) document.addEventListener("DOMContentLoaded", go);
  }
  var cur = get();
  if (cur) { fillSignup(cur); return; }
  if (/bot|crawl|spider|slurp|bing|facebookexternalhit|preview|lighthouse/i.test(navigator.userAgent)) return;

  function show() {
    var sel = "", o = document.createElement("div"); o.id = "srSorter"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Select your country");
    o.style.cssText = "position:fixed;inset:0;z-index:200;background:linear-gradient(150deg,#13211A,#1D231E 55%,#2B3A2F);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'DM Sans',system-ui,sans-serif;color:#fff";
    o.innerHTML = '<div style="width:100%;max-width:440px;display:flex;flex-direction:column;max-height:100%"><div style="display:flex;align-items:center;gap:10px;margin-bottom:18px"><span style="width:34px;height:34px;border-radius:99px;background:#C7AE8B;color:#1D231E;display:grid;place-items:center;font:600 19px \'Playfair Display\',serif">S</span><span style="font:600 24px \'Playfair Display\',Georgia,serif">Stay<span style="color:#C7AE8B">Review</span></span></div>' +
      '<h1 style="font:500 30px/1.15 \'Playfair Display\',Georgia,serif;margin:0 0 14px">Select your country</h1>' +
      '<input id="srSq" type="search" autocomplete="off" placeholder="Search countries" aria-label="Search countries" style="width:100%;box-sizing:border-box;padding:14px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font:16px \'DM Sans\',sans-serif;outline:none"/>' +
      '<div id="srSl" role="listbox" aria-label="Countries" style="margin-top:10px;overflow:auto;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);flex:1 1 auto;min-height:160px;max-height:52vh"></div>' +
      '<button id="srSc" type="button" disabled style="margin-top:14px;width:100%;padding:15px;border:0;border-radius:14px;font:700 14px \'DM Sans\',sans-serif;letter-spacing:.04em;cursor:pointer;background:#C7AE8B;color:#1D231E;opacity:.45">Continue</button></div>';
    document.body.appendChild(o); document.documentElement.style.overflow = "hidden";
    var list = o.querySelector("#srSl"), q = o.querySelector("#srSq"), btn = o.querySelector("#srSc");
    function draw() {
      var t = q.value.trim().toLowerCase(), rows = LIST.filter(function (x) { return !t || x.n.toLowerCase().indexOf(t) > -1 || x.c.toLowerCase() === t; });
      list.innerHTML = rows.length ? rows.map(function (x) { return '<div role="option" tabindex="0" data-c="' + x.c + '" aria-selected="' + (x.c === sel) + '" style="display:flex;align-items:center;gap:12px;padding:12px 14px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,.07);font-size:15px;' + (x.c === sel ? "background:rgba(199,174,139,.22)" : "") + '"><span style="font-size:22px;width:28px">' + flag(x.c) + '</span><span style="flex:1">' + esc(x.n) + '</span>' + (x.c === sel ? '<span style="color:#C7AE8B">✓</span>' : "") + '</div>'; }).join("") : '<div style="padding:18px;color:#D9D4C6">No matching country</div>';
    }
    function pick(c) { sel = c; btn.disabled = false; btn.style.opacity = 1; draw(); }
    list.addEventListener("click", function (e) { var r = e.target.closest("[data-c]"); if (r) pick(r.dataset.c); });
    list.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { var r = e.target.closest("[data-c]"); if (r) { e.preventDefault(); pick(r.dataset.c); } } });
    q.addEventListener("input", draw);
    btn.addEventListener("click", function () { if (!sel) return; set(sel); document.documentElement.style.overflow = ""; location.reload(); });
    draw();
  }
  if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
})();
