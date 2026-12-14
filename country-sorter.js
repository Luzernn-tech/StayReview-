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

  var CUR = "sr_currency";
  var getCur = function () { var v = ""; try { v = localStorage.getItem(CUR) || ""; } catch (e) {} return v === "LOCAL" || v === "USD" ? v : ""; };
  var setCur = function (v, code) { try { localStorage.setItem(CUR, v); localStorage.setItem("sr_cur", v === "USD" ? "USD" : "MWK"); } catch (e) {} };
  var CFG = window.COUNTRY_CONFIG || {};

  /* sign-up form: fill "City / Country" from the choice (the visitor can still edit it) */
  function fillSignup(code) {
    var go = function () { var f = document.getElementById("regLocation"); if (f && !f.value) f.value = name(code); return !!f; };
    if (!go()) document.addEventListener("DOMContentLoaded", go);
  }
  var cur = get();
  if (cur) fillSignup(cur);

  /* Logged-in visitors, crawlers, the login link and anyone who already continued in this tab go straight to the site. */
  var loggedIn = false; try { for (var i = 0; i < localStorage.length; i++) { if (/^sb-.*-auth-token$/.test(localStorage.key(i))) loggedIn = true; } } catch (e) {}
  var done = false; try { done = sessionStorage.getItem("sr_gate_ok") === "1"; } catch (e) {}
  var wantsAuth = /[?&]auth=/.test(location.search);
  if (loggedIn || done || wantsAuth || /bot|crawl|spider|slurp|bing|facebookexternalhit|preview|lighthouse/i.test(navigator.userAgent)) return;

  /* The gate must be the first thing painted: hide everything but the sorter before the page body is parsed. */
  var hide = document.createElement("style"); hide.id = "srGateHide";
  hide.textContent = "html{background:#0A0C0B}body>*:not(#srSorter){display:none!important}";
  document.documentElement.appendChild(hide);
  function show() {
    var sel = cur, o = document.createElement("div"); o.id = "srSorter"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Select your country");
    o.style.cssText = "position:fixed;inset:0;z-index:200;background:radial-gradient(700px 420px at 85% -10%,rgba(152,196,110,.16),transparent 60%),#0A0C0B;display:flex;align-items:center;justify-content:center;padding:16px;font-family:'DM Sans',system-ui,sans-serif;color:#fff;overflow:auto";
    document.body.appendChild(o); document.documentElement.style.overflow = "hidden";
    var logo = '<div style="display:flex;align-items:center;gap:10px;margin-bottom:18px"><span style="width:34px;height:34px;border-radius:99px;background:#98C46E;color:#0F1A06;display:grid;place-items:center;font:600 19px \'Playfair Display\',serif">S</span><span style="font:600 24px \'Playfair Display\',Georgia,serif">Stay<span style="color:#98C46E">Review</span></span></div>';
    var btnCss = "margin-top:14px;width:100%;padding:15px;border:0;border-radius:14px;font:700 14px 'DM Sans',sans-serif;letter-spacing:.04em;cursor:pointer;background:#98C46E;color:#0F1A06";
    var login = '<div style="text-align:center;margin-top:16px;font-size:13px;color:#D9D4C6">Already have an account? <a href="auth.html?auth=login" style="color:#98C46E;font-weight:700;text-decoration:underline">Log in</a></div>';
    function finish() { try { sessionStorage.setItem("sr_gate_ok", "1"); } catch (e) {} document.documentElement.style.overflow = ""; location.reload(); }

    function stepCountry() {
      o.innerHTML = '<div style="width:100%;max-width:420px">' + logo +
        '<div style="background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:24px;padding:22px;box-shadow:0 30px 70px -30px rgba(0,0,0,.6);backdrop-filter:blur(8px)">' +
        '<div style="font-size:11px;font-weight:700;letter-spacing:.14em;color:#98C46E">WELCOME</div>' +
        '<h1 style="font:500 28px/1.15 \'Playfair Display\',Georgia,serif;margin:6px 0 16px">Select your country</h1>' +
        '<div style="position:relative"><button id="srField" type="button" aria-haspopup="listbox" aria-expanded="false" style="width:100%;display:flex;align-items:center;gap:12px;padding:15px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:#fff;font:16px \'DM Sans\',sans-serif;cursor:pointer;text-align:left"><span id="srFl" style="font-size:22px;width:28px;text-align:center">🌍</span><span id="srFn" style="flex:1;color:#D9D4C6">Choose a country</span><span id="srCh" style="color:#98C46E;transition:transform .2s">▾</span></button>' +
        '<div id="srPanel" style="display:none;position:absolute;left:0;right:0;top:calc(100% + 8px);z-index:5;background:#141816;border:1px solid rgba(255,255,255,.18);border-radius:16px;box-shadow:0 24px 50px -16px rgba(0,0,0,.7);overflow:hidden"><div style="padding:10px;border-bottom:1px solid rgba(255,255,255,.1)"><input id="srSq" type="search" autocomplete="off" placeholder="Search countries" aria-label="Search countries" style="width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff;font:16px \'DM Sans\',sans-serif;outline:none"/></div><div id="srSl" role="listbox" aria-label="Countries" style="max-height:min(40vh,280px);overflow:auto"></div></div></div>' +
        '<button id="srSc" type="button" style="' + btnCss + '">Continue</button></div>' + login + '</div>';
      var field = o.querySelector("#srField"), panel = o.querySelector("#srPanel"), list = o.querySelector("#srSl"), q = o.querySelector("#srSq"), btn = o.querySelector("#srSc"), isOpen = false;
      function sync() { btn.disabled = !sel; btn.style.opacity = sel ? 1 : .45; var fn = o.querySelector("#srFn"); if (sel) { o.querySelector("#srFl").textContent = flag(sel); fn.textContent = name(sel); fn.style.color = "#fff"; } }
      function toggle(v) { isOpen = v; panel.style.display = v ? "block" : "none"; field.setAttribute("aria-expanded", v); o.querySelector("#srCh").style.transform = v ? "rotate(180deg)" : ""; if (v) { q.value = ""; draw(); setTimeout(function () { q.focus(); var on = list.querySelector('[aria-selected="true"]'); if (on) on.scrollIntoView({ block: "center" }); }, 30); } }
      function draw() {
        var t = q.value.trim().toLowerCase(), rows = LIST.filter(function (x) { return !t || x.n.toLowerCase().indexOf(t) > -1 || x.c.toLowerCase() === t; });
        list.innerHTML = rows.length ? rows.map(function (x) { return '<div role="option" tabindex="0" data-c="' + x.c + '" aria-selected="' + (x.c === sel) + '" style="display:flex;align-items:center;gap:12px;padding:11px 14px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,.06);font-size:15px;' + (x.c === sel ? "background:rgba(199,174,139,.2)" : "") + '"><span style="font-size:20px;width:26px">' + flag(x.c) + '</span><span style="flex:1">' + esc(x.n) + '</span>' + (x.c === sel ? '<span style="color:#98C46E">✓</span>' : "") + '</div>'; }).join("") : '<div style="padding:16px;color:#D9D4C6">No matching country</div>';
      }
      function pick(c) { sel = c; sync(); toggle(false); }
      field.addEventListener("click", function () { toggle(!isOpen); });
      list.addEventListener("click", function (e) { var r = e.target.closest("[data-c]"); if (r) pick(r.dataset.c); });
      list.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { var r = e.target.closest("[data-c]"); if (r) { e.preventDefault(); pick(r.dataset.c); } } });
      q.addEventListener("input", draw);
      o.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen) toggle(false); });
      btn.addEventListener("click", function () {
        if (!sel) return; set(sel);
        var c = CFG[sel];
        if (c && c.currency && c.currency !== "USD") stepCurrency(c); else { setCur("USD"); finish(); }
      });
      sync();
    }

    function stepCurrency(c) {
      var pre = getCur() || "", pick = pre;
      var card = function (v, t, s) { return '<button type="button" data-v="' + v + '" aria-pressed="false" style="display:flex;align-items:center;gap:14px;text-align:left;width:100%;padding:16px;border-radius:16px;border:1.5px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;cursor:pointer;font:inherit"><span style="width:20px;height:20px;border-radius:99px;border:2px solid #98C46E;flex:none;display:grid;place-items:center"><i style="width:10px;height:10px;border-radius:99px;background:#98C46E;display:none"></i></span><span><b style="display:block;font-size:16px">' + t + '</b><span style="font-size:13px;color:#D9D4C6">' + s + '</span></span></button>'; };
      o.innerHTML = '<div style="width:100%;max-width:440px">' + logo + '<button id="srBack" type="button" style="background:none;border:0;color:#98C46E;font:600 13px \'DM Sans\',sans-serif;cursor:pointer;padding:0;margin-bottom:10px">← Change country</button>' +
        '<h1 style="font:500 30px/1.15 \'Playfair Display\',Georgia,serif;margin:0 0 6px">Choose your currency</h1><p style="margin:0 0 16px;color:#D9D4C6;font-size:14px">' + flag(get()) + ' ' + esc(name(get())) + '. You can see prices in either currency.</p>' +
        '<div style="display:grid;gap:10px">' + card("LOCAL", esc(c.currency) + " · " + esc(c.name ? c.name + " currency" : "Local currency"), "Show prices in " + esc(c.currency)) + card("USD", "USD · US Dollar", "Show prices in US dollars") + '</div>' +
        '<button id="srCc" type="button" style="' + btnCss + '">Continue</button>' + login + '</div>';
      var cc = o.querySelector("#srCc"), cards = o.querySelectorAll("[data-v]");
      function mark() { cards.forEach(function (b) { var on = b.dataset.v === pick; b.setAttribute("aria-pressed", on); b.style.borderColor = on ? "#98C46E" : "rgba(255,255,255,.16)"; b.style.background = on ? "rgba(199,174,139,.16)" : "rgba(255,255,255,.06)"; b.querySelector("i").style.display = on ? "block" : "none"; }); cc.disabled = !pick; cc.style.opacity = pick ? 1 : .45; }
      cards.forEach(function (b) { b.addEventListener("click", function () { pick = b.dataset.v; mark(); }); });
      o.querySelector("#srBack").addEventListener("click", stepCountry);
      cc.addEventListener("click", function () { if (!pick) return; setCur(pick); finish(); });
      mark();
    }
    stepCountry();
  }
  if (document.body) show();
  else { var mo = new MutationObserver(function () { if (document.body) { mo.disconnect(); show(); } }); mo.observe(document.documentElement, { childList: true }); document.addEventListener("DOMContentLoaded", function () { if (!document.getElementById("srSorter") && document.body) show(); }); }
})();
