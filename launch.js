/* StayReview launch banner. Counts down to 00:00 Kenya time (14 Dec 2026), then disappears. Dismiss lasts for the tab session. */
(function () {
  "use strict";
  var T = Date.parse("2026-12-14T00:00:00+03:00"), END = T;
  if (Date.now() > END) return;
  try { if (sessionStorage.getItem("sr_launch_x") === "1") return; } catch (e) {}
  var css = ".srl{position:relative;z-index:70;display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;padding:10px 44px 10px 16px;background:linear-gradient(90deg,#0B1F18,#12301F 50%,#0B1F18);color:#F1F4EE;font:600 13px/1.3 'DM Sans',system-ui,sans-serif;border-bottom:1px solid rgba(152,196,110,.35);text-align:center}" +
    ".srl b{color:#98C46E}.srl-dot{width:8px;height:8px;border-radius:99px;background:#98C46E;box-shadow:0 0 0 0 rgba(152,196,110,.6);animation:srlp 1.6s infinite;flex:none}@keyframes srlp{70%{box-shadow:0 0 0 9px rgba(152,196,110,0)}100%{box-shadow:0 0 0 0 rgba(152,196,110,0)}}" +
    ".srl-t{display:inline-flex;gap:6px}.srl-t span{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:3px 7px;min-width:34px;font:700 13px 'DM Sans',sans-serif;font-variant-numeric:tabular-nums}.srl-t small{font-weight:600;color:#8E9891;font-size:10px;margin-left:2px}" +
    ".srl a.srl-b{background:#98C46E;color:#0F1A06;border-radius:99px;padding:6px 14px;text-decoration:none;font-weight:700;font-size:12px}.srl-x{position:absolute;right:10px;top:50%;transform:translateY(-50%);width:28px;height:28px;border:0;border-radius:99px;background:rgba(255,255,255,.08);color:#B9C2BB;font-size:15px;cursor:pointer}";
  var st = document.createElement("style"); st.textContent = css + ".srf-strip{display:none!important}"; document.head.appendChild(st);
  var bar = document.createElement("div"); bar.className = "srl"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Launch announcement");
  function two(n) { return n < 10 ? "0" + n : "" + n; }
  function draw() {
    var d = T - Date.now();
    if (d <= 0) { bar.remove(); st.remove(); clearInterval(iv); return; }
    if (d > 0) {
      var s = Math.floor(d / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), c = s % 60;
      bar.innerHTML = '<span class="srl-dot"></span><span>🚀 <b>StayReview launches at midnight</b> · 00:00 Kenya time</span><span class="srl-t"><span>' + two(h) + '<small>h</small></span><span>' + two(m) + '<small>m</small></span><span>' + two(c) + '<small>s</small></span></span><button type="button" class="srl-x" aria-label="Dismiss">×</button>';
    } else {
      bar.innerHTML = '<span class="srl-dot"></span><span>🎉 <b>StayReview is live!</b> Create your account and start earning from 5-star hotel reviews.</span><a class="srl-b" href="auth.html?auth=register">Get started</a><button type="button" class="srl-x" aria-label="Dismiss">×</button>';
    }
    bar.querySelector(".srl-x").onclick = function () { bar.remove(); clearInterval(iv); try { sessionStorage.setItem("sr_launch_x", "1"); } catch (e) {} };
  }
  var iv = setInterval(draw, 1000); draw();
  function mount() { document.body.insertBefore(bar, document.body.firstChild); }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
