/* StayReview festive layer: a greeting strip on every page, plus string lights, light snow and baubles on the homepage.
   Active 1 December to 6 January (or add ?noel=1 to any page to preview).
   OFFER: fill these in to show a real seasonal offer in the strip. Leave text empty to show only the greeting.
   until: "2026-12-31" (last day shown, optional). href: where the button goes. */
(function () {
  "use strict";
  var OFFER = { text: "", cta: "", href: "", until: "" };

  var d = new Date(), m = d.getMonth();
  var on = m === 11 || (m === 0 && d.getDate() <= 6) || /[?&]noel=1/.test(location.search);
  if (!on) return;
  var path = (location.pathname.split("/").pop() || "index").toLowerCase(); if (!/\.html$/.test(path)) path += ".html";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var css = ".srf-strip{position:relative;z-index:46;background:linear-gradient(90deg,#7C1722 0%,#13261D 38%,#13261D 62%,#7C1722 100%);color:#F7EFD9;font-family:'DM Sans',system-ui,sans-serif;font-size:12.5px;line-height:1.4;text-align:center;padding:8px 40px;border-bottom:1px solid rgba(217,185,130,.55)}" +
    ".srf-strip b{font-weight:700;color:#E6CB98}.srf-strip a{display:inline-block;margin-left:8px;padding:2px 11px;border-radius:99px;background:linear-gradient(180deg,#E3C78F,#B08D57);color:#14201A;font-weight:700;text-decoration:none}" +
    ".srf-star{color:#E6CB98;margin:0 6px}.srf-x{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:26px;height:26px;border:0;border-radius:99px;background:transparent;color:#F7EFD9;font-size:16px;cursor:pointer}.srf-x:hover{background:rgba(255,255,255,.12)}" +
    ".srf-lights{position:absolute;left:0;right:0;top:0;height:34px;pointer-events:none;z-index:3;overflow:hidden}.srf-lights svg{display:block;width:100%;height:34px}" +
    ".srf-bulb{animation:srfTw 2.8s ease-in-out infinite}" +
    ".srf-snow{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1}" +
    ".srf-flake{position:absolute;top:-10px;border-radius:99px;background:#fff;opacity:.7;animation:srfFall linear infinite}" +
    ".srf-ornaments{position:absolute;left:0;right:0;top:0;height:0;pointer-events:none}" +
    ".srf-orn{position:absolute;top:0;width:2px;background:rgba(217,185,130,.8);transform-origin:top center;animation:srfSway 5s ease-in-out infinite}" +
    ".srf-orn i{position:absolute;left:50%;bottom:-17px;width:22px;height:22px;margin-left:-11px;border-radius:99px;box-shadow:inset -3px -4px 6px rgba(0,0,0,.25),0 6px 10px -4px rgba(0,0,0,.4)}" +
    ".srf-orn i:before{content:'';position:absolute;left:4px;top:3px;width:6px;height:4px;border-radius:99px;background:rgba(255,255,255,.7);transform:rotate(-30deg)}" +
    ".srf-orn i:after{content:'';position:absolute;left:50%;top:-5px;width:8px;height:6px;margin-left:-4px;border-radius:2px;background:#D9B982}" +
    ".srf-foot{width:100%;text-align:center;font-family:'Playfair Display',Georgia,serif;font-style:italic;font-size:14px;color:#7C1722;padding-top:6px}" +
    "@keyframes srfTw{0%,100%{opacity:1}50%{opacity:.35}}@keyframes srfFall{0%{transform:translate(0,0)}50%{transform:translate(14px,50%)}100%{transform:translate(-6px,110vh)}}@keyframes srfSway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}" +
    "@media (prefers-reduced-motion:reduce){.srf-bulb,.srf-flake,.srf-orn{animation:none}.srf-snow{display:none}}@media print{.srf-strip,.srf-lights,.srf-snow,.srf-ornaments{display:none}}";

  function offerLive() { if (!OFFER.text) return false; if (!OFFER.until) return true; var u = new Date(OFFER.until + "T23:59:59"); return !isNaN(u) && Date.now() <= u.getTime(); }
  function esc(t) { var e = document.createElement("div"); e.textContent = t; return e.innerHTML; }

  function strip() {
    var dismissed = false; try { dismissed = sessionStorage.getItem("sr_strip_x") === "1"; } catch (e) {}
    if (dismissed) return;
    var s = document.createElement("div"); s.className = "srf-strip"; s.setAttribute("role", "region"); s.setAttribute("aria-label", "Seasonal greeting");
    var html = '<span class="srf-star" aria-hidden="true">✦</span><b>Happy holidays</b> from the StayReview team 🎄';
    if (offerLive()) html += ' <span class="srf-star" aria-hidden="true">✦</span>' + esc(OFFER.text) + (OFFER.cta && OFFER.href ? ' <a href="' + esc(OFFER.href) + '">' + esc(OFFER.cta) + "</a>" : "");
    s.innerHTML = html + '<button type="button" class="srf-x" aria-label="Dismiss greeting">×</button>';
    s.querySelector(".srf-x").addEventListener("click", function () { s.remove(); try { sessionStorage.setItem("sr_strip_x", "1"); } catch (e) {} });
    document.body.insertBefore(s, document.body.firstChild);
  }

  function lights(hero) {
    var box = document.createElement("div"); box.className = "srf-lights"; box.setAttribute("aria-hidden", "true"); hero.insertBefore(box, hero.firstChild);
    var cols = ["#E6CB98", "#E25A64", "#6FBF8E", "#FFF4D6"];
    function draw() {
      var w = box.clientWidth || hero.clientWidth, n = Math.max(6, Math.floor(w / 46)), step = w / n, p = "M0 4", c = "";
      for (var i = 0; i < n; i++) { var x0 = i * step, x1 = (i + 1) * step; p += " Q" + (x0 + step / 2) + " 22 " + x1 + " 4"; var bx = x0 + step / 2, by = 14.5; c += '<g class="srf-bulb" style="animation-delay:' + ((i % 5) * .5) + 's"><rect x="' + (bx - 2) + '" y="' + (by - 3) + '" width="4" height="4" rx="1" fill="#6b5a3a"/><ellipse cx="' + bx + '" cy="' + (by + 4) + '" rx="3.6" ry="5" fill="' + cols[i % 4] + '"/><ellipse cx="' + bx + '" cy="' + (by + 4) + '" rx="7" ry="8.5" fill="' + cols[i % 4] + '" opacity=".18"/></g>'; }
      box.innerHTML = '<svg viewBox="0 0 ' + w + ' 34" preserveAspectRatio="none"><path d="' + p + '" fill="none" stroke="#6b5a3a" stroke-width="1.4"/>' + c + "</svg>";
    }
    draw(); var t; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(draw, 200); });
  }
  function snow(hero) {
    if (reduce) return;
    var box = document.createElement("div"); box.className = "srf-snow"; box.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 16; i++) { var f = document.createElement("span"), z = 2 + Math.random() * 3.5; f.className = "srf-flake"; f.style.cssText = "left:" + (Math.random() * 100) + "%;width:" + z + "px;height:" + z + "px;opacity:" + (.35 + Math.random() * .5) + ";animation-duration:" + (11 + Math.random() * 12) + "s;animation-delay:-" + (Math.random() * 20) + "s"; box.appendChild(f); }
    hero.insertBefore(box, hero.firstChild);
  }
  function ornaments(cta) {
    cta.style.position = "relative";
    var box = document.createElement("div"); box.className = "srf-ornaments"; box.setAttribute("aria-hidden", "true");
    [[12, 30, "#C4202C"], [50, 44, "#D9B982"], [86, 34, "#2E7A55"]].forEach(function (o, i) { var s = document.createElement("span"); s.className = "srf-orn"; s.style.cssText = "left:" + o[0] + "%;height:" + o[1] + "px;animation-delay:-" + (i * 1.7) + "s"; s.innerHTML = '<i style="background:radial-gradient(circle at 35% 30%,' + o[2] + ',' + o[2] + ' 55%,rgba(0,0,0,.35))"></i>'; box.appendChild(s); });
    cta.insertBefore(box, cta.firstChild);
  }
  function foot() {
    var f = document.querySelector(".sr-footer > div"); if (!f) return;
    var l = document.createElement("div"); l.className = "srf-foot"; l.textContent = "Merry Christmas and a bright new year 🎄"; f.appendChild(l);
  }
  function go() {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    strip();
    if (path === "/" || path === "") {
      var hero = document.getElementById("home"), cta = document.querySelector("#cta .sr-cta");
      if (hero) { hero.style.position = hero.style.position || "relative"; lights(hero); snow(hero); }
      if (cta) ornaments(cta);
    }
    foot();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
