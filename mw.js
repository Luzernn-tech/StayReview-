/* StayReview — Malawi helpers (additive; used only by the mw-* pages and the dashboard card). */
(function () {
  "use strict";
  const DEF = { feeMwk: 7000, mwkPerUsd: 1663, officer: "Moses Msiska", role: "Certificate Issuance Officer", airtel: "0994047502" };
  const MW = window.MW = { cfg: Object.assign({}, DEF), mode: "MWK" };
  try { MW.mode = localStorage.getItem("sr_cur") === "USD" ? "USD" : "MWK"; } catch (e) {}
  const esc = MW.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  MW.loadCfg = async function () {
    try { const r = await window.SR.sb.from("settings").select("value").eq("key", "mw").maybeSingle(); if (r.data && r.data.value) Object.assign(MW.cfg, r.data.value); } catch (e) {}
    return MW.cfg;
  };
  MW.usd = (mwk) => Math.round(mwk / MW.cfg.mwkPerUsd * 100) / 100;
  MW.fmtMwk = (n) => "MWK " + Math.round(n).toLocaleString("en-US");
  MW.fmtUsd = (n) => "$" + Number(n).toFixed(2);
  MW.price = (mwk) => MW.mode === "USD" ? MW.fmtUsd(MW.usd(mwk)) : MW.fmtMwk(mwk);
  MW.priceBoth = (mwk) => MW.fmtMwk(mwk) + " (≈ " + MW.fmtUsd(MW.usd(mwk)) + ")";
  MW.setMode = (m) => { MW.mode = m; try { localStorage.setItem("sr_cur", m); } catch (e) {} document.dispatchEvent(new Event("mwmode")); };
  MW.toggle = (el) => { if (!el) return; el.innerHTML = '<div class="mw-toggle" role="group" aria-label="Currency"><button type="button" data-m="MWK">MWK</button><button type="button" data-m="USD">USD</button></div>'; const sync = () => el.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.m === MW.mode)); el.addEventListener("click", e => { const b = e.target.closest("button[data-m]"); if (b) { MW.setMode(b.dataset.m); sync(); } }); sync(); };
  MW.toast = (m) => { let t = document.getElementById("mwToast"); if (!t) { t = document.createElement("div"); t.id = "mwToast"; t.className = "mw-toast"; document.body.appendChild(t); } t.textContent = m; t.classList.add("on"); clearTimeout(MW._t); MW._t = setTimeout(() => t.classList.remove("on"), 2200); };
  MW.copy = async (txt) => { try { await navigator.clipboard.writeText(txt); MW.toast("Copied ✓"); } catch (e) { const i = document.createElement("input"); i.value = txt; document.body.appendChild(i); i.select(); try { document.execCommand("copy"); MW.toast("Copied ✓"); } catch (x) { MW.toast(txt); } i.remove(); } };
  MW.token = { get() { try { return localStorage.getItem("sr_mw_token") || ""; } catch (e) { return ""; } }, set(t) { try { localStorage.setItem("sr_mw_token", t); } catch (e) {} }, clear() { try { localStorage.removeItem("sr_mw_token"); } catch (e) {} } };
  MW.header = (right) => '<header class="mw-top"><div class="mw-top-in"><a class="mw-logo" href="index.html"><b>S</b>Stay<em>Review</em> <span class="mw-flag">🇲🇼 Malawi</span></a><div class="mw-right">' + (right || "") + '<a class="mw-btn ghost sm" href="index.html" data-switch>Switch country</a></div></div></header>';
  document.addEventListener("click", e => { const a = e.target.closest("[data-switch]"); if (a) { try { localStorage.removeItem("sr_country"); } catch (x) {} } });
  /* Moses's official signature: drawn as a clean script mark + line (swap for a scanned image later in Settings if wanted) */
  MW.certSvg = function (o) {
    let s = window.SRCertificate.svg({ name: o.name, id: o.id, date: o.date });
    s = s.replace(/<tspan x="500" y="440">[^<]*<\/tspan>/, '<tspan x="500" y="440">has been verified and activated as a StayReview Reviewer through the Malawi</tspan>')
         .replace(/<tspan x="500" y="464">[^<]*<\/tspan>/, '<tspan x="500" y="464">certificate programme, and is recognised as a Certified Reviewer on the</tspan>')
         .replace(/<tspan x="500" y="488">[^<]*<\/tspan>/, '<tspan x="500" y="488">StayReview platform.</tspan>');
    const off = esc(o.officer || MW.cfg.officer), role = esc((o.role || MW.cfg.role).toUpperCase());
    const sig = '<g><text x="830" y="530" text-anchor="middle" font-family="\'Playfair Display\',Georgia,serif" font-style="italic" font-size="30" fill="#1D231E">' + off + '</text><line x1="740" y1="538" x2="920" y2="538" stroke="#9E825C" stroke-width="1"/><text x="830" y="552" text-anchor="middle" font-family="\'DM Sans\',sans-serif" font-size="8.5" letter-spacing="1.6" font-weight="700" fill="#696E66">' + role + '</text></g>';
    return s.replace("</svg>", sig + "</svg>");
  };
})();
