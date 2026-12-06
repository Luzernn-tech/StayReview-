/* StayReview guide: "Bell", a small floating concierge-bell character that chats along as you browse.
   No replies needed. Click Bell to hear another tip, the x to send Bell away (remembered on this device). */
(function () {
  "use strict";
  var KEY = "sr_guide_off";
  try { if (localStorage.getItem(KEY) === "1") { addCall(); return; } } catch (e) {}
  var path = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- tips ---------- */
  function loggedIn() { var a = document.getElementById("headerAuthArea"); return !!(a && a.children.length && !a.querySelector("[data-open-auth]")); }
  var HOME = {
    home: function () { return loggedIn() ? ["Welcome back, reviewer! Your dashboard keeps your reservations and balance in one place.", "Pick a brief below, read it, and reserve your date."] : ["Hey there, reviewer! I'm Bell. I'll point out the good stuff as you scroll.", "Register is free to start. You can browse every brief before you pay anything."]; },
    "how-it-works": function () { return ["Three steps: apply, reserve, rate. That's the whole game.", "Certification is one short application and a one-time fee. No subscription."]; },
    opportunities: function () { return ["Each brief shows its reward up top. Tap View Opportunity to read the details.", "Tap the bookmark on a card to save it to your shortlist.", "Higher levels unlock bigger rewards. Approved reports move you up."]; },
    earnings: function () { return ["Slide it around! Remember, only approved reports are paid, so it's a range, not a promise.", "Try a different level to see how rewards grow."]; },
    standards: function () { return ["Specific, honest observations get approved fastest. Name the room, the light, the material.", "Write in your own words. Reviewers are checked by real people."]; },
    certification: function () { return ["Certification takes one short application. We verify it in about ten minutes.", "Your certificate arrives with your name and a unique ID."]; },
    faq: function () { return ["Stuck? Tap a question and the answer opens right there.", "Still stuck? Send support a message from the Contact page."]; },
    cta: function () { return ["Ready when you are! Start certification and you could be rating by lunch.", "Take your time. The briefs will be here."]; }
  };
  var PAGES = {
    "index.html": null,
    "": null,
    "dashboard.html": function () { return ["Hi! This is your home base. Reservations, reports and balance all live here.", "Submit your report before your reserved date so the brief stays fair for everyone.", "Your balance grows only when a report is approved. Details win approvals.", "Need help? The Support tab goes straight to our team."]; },
    "certification.html": function () { return ["You're close! One short application, one-time fee, and you're certified.", "Wondering why there's a fee? The Why do I pay link explains it plainly.", "After payment, this page updates by itself. You can close it and come back."]; },
    "about.html": function () { return ["Hello! Curious who we are? You're in the right place.", "Everything here is checked by people, not bots."]; },
    "contact.html": function () { return ["Got a question? Send it over. A real person reads every message.", "Tell us your account email so we can find you quickly."]; },
    "terms.html": function () { return ["Legal stuff! Take your time. It's here so everyone knows the rules."]; },
    "privacy.html": function () { return ["Your details are handled with care. Questions? Use the Contact page."]; },
    "cookies.html": function () { return ["Just a small note about cookies. Nothing scary in here."]; }
  };

  /* ---------- UI ---------- */
  var css = ".srg{position:fixed;z-index:45;left:max(14px,env(safe-area-inset-left,0px));bottom:max(14px,env(safe-area-inset-bottom,0px));display:flex;align-items:flex-end;gap:8px;font-family:'DM Sans',system-ui,sans-serif;pointer-events:none;max-width:calc(100vw - 28px)}" +
    ".srg *{box-sizing:border-box}" +
    ".srg-bell{pointer-events:auto;width:68px;height:76px;border:0;background:none;padding:0;cursor:pointer;flex-shrink:0;filter:drop-shadow(0 10px 14px rgba(20,32,26,.35));animation:srgBob 3.4s ease-in-out infinite;-webkit-tap-highlight-color:transparent}" +
    ".srg-bell:focus-visible{outline:2px solid #B08D57;outline-offset:3px;border-radius:16px}" +
    ".srg-bell .eye{transform-origin:center;transform-box:fill-box;animation:srgBlink 5s infinite}" +
    ".srg-bell .arm{transform-origin:6px 8px;transform-box:fill-box}" +
    ".srg.talk .srg-bell .arm{animation:srgWave .7s ease-in-out 3}" +
    ".srg-bubble{pointer-events:auto;position:relative;margin-bottom:26px;max-width:min(270px,calc(100vw - 112px));padding:12px 30px 12px 14px;border-radius:18px 18px 18px 4px;background:#fff;color:#14201A;border:1px solid #E2DAC8;box-shadow:0 18px 40px -18px rgba(20,32,26,.45);font-size:13px;line-height:1.45;opacity:0;transform:translateY(8px) scale(.96);transform-origin:0 100%;transition:opacity .3s,transform .35s cubic-bezier(.16,1,.3,1);visibility:hidden}" +
    ".srg.talk .srg-bubble{opacity:1;transform:none;visibility:visible}" +
    ".srg-name{display:block;font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#B08D57;margin-bottom:3px}" +
    ".srg-x{position:absolute;top:6px;right:6px;width:22px;height:22px;border:0;border-radius:99px;background:transparent;color:#5A645C;font-size:15px;line-height:1;cursor:pointer}" +
    ".srg-x:hover{background:#EFE9DA;color:#14201A}" +
    ".srg-off{display:block;margin-top:7px;padding:0;border:0;background:none;color:#7D6443;font-size:11px;text-decoration:underline;cursor:pointer}" +
    "@keyframes srgBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}" +
    "@keyframes srgBlink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}" +
    "@keyframes srgWave{0%,100%{transform:rotate(0)}50%{transform:rotate(-28deg)}}" +
    "@media (prefers-reduced-motion:reduce){.srg-bell,.srg-bell .eye,.srg.talk .srg-bell .arm{animation:none}.srg-bubble{transition:none}}" +
    "@media print{.srg{display:none}}";
  var svg = '<svg viewBox="0 0 68 76" width="68" height="76" aria-hidden="true">' +
    '<ellipse cx="34" cy="71" rx="20" ry="3.5" fill="rgba(20,32,26,.25)"/>' +
    '<rect x="12" y="60" width="44" height="8" rx="4" fill="#7D6443"/>' +
    '<path d="M10 60c0-17 10-30 24-30s24 13 24 30z" fill="url(#srgG)" stroke="#8A6B3B" stroke-width="1.5"/>' +
    '<path d="M18 52c1-9 6-16 13-19" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round" fill="none"/>' +
    '<rect x="29" y="22" width="10" height="9" rx="3" fill="#B08D57"/><circle cx="34" cy="20" r="4" fill="#E6CB98" stroke="#8A6B3B"/>' +
    '<path d="M22 31c1-7 6-11 12-11s11 4 12 11z" fill="#16281F"/><rect x="21" y="29" width="26" height="4" rx="2" fill="#1F4A3A"/><circle cx="34" cy="26" r="2" fill="#E6CB98"/>' +
    '<g class="eye"><ellipse cx="27" cy="46" rx="3.2" ry="4.2" fill="#14201A"/><circle cx="28" cy="44.5" r="1.1" fill="#fff"/></g>' +
    '<g class="eye"><ellipse cx="41" cy="46" rx="3.2" ry="4.2" fill="#14201A"/><circle cx="42" cy="44.5" r="1.1" fill="#fff"/></g>' +
    '<circle cx="22" cy="52" r="3" fill="#E9A58F" opacity=".6"/><circle cx="46" cy="52" r="3" fill="#E9A58F" opacity=".6"/>' +
    '<path d="M29 53c2 3 8 3 10 0" stroke="#14201A" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
    '<g class="arm"><path d="M57 50c5-2 8-7 7-12" stroke="#8A6B3B" stroke-width="3.2" stroke-linecap="round" fill="none"/><circle cx="64" cy="37" r="3.6" fill="#fff" stroke="#E2DAC8"/></g>' +
    '<defs><linearGradient id="srgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EBD3A2"/><stop offset="1" stop-color="#B08D57"/></linearGradient></defs></svg>';

  var root, bubble, msgEl, queue = [], idx = 0, hideT, nextT, started = false, section = "home", last = "";

  function build() {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    root = document.createElement("div"); root.className = "srg"; root.setAttribute("role", "complementary"); root.setAttribute("aria-label", "StayReview guide");
    root.innerHTML = '<button type="button" class="srg-bell" aria-label="Bell, your guide. Tap for another tip">' + svg + '</button>' +
      '<div class="srg-bubble" aria-live="polite"><span class="srg-name">Bell</span><span class="srg-msg"></span><button type="button" class="srg-off">Don\'t show Bell</button><button type="button" class="srg-x" aria-label="Close tip">×</button></div>';
    document.body.appendChild(root);
    bubble = root.querySelector(".srg-bubble"); msgEl = root.querySelector(".srg-msg");
    root.querySelector(".srg-bell").addEventListener("click", function () { say(true); });
    root.querySelector(".srg-x").addEventListener("click", hide);
    root.querySelector(".srg-off").addEventListener("click", function () { try { localStorage.setItem(KEY, "1"); } catch (e) {} root.remove(); clearTimeout(nextT); clearTimeout(hideT); });
  }
  function modalOpen() {
    return !!document.querySelector(".modal-backdrop.is-open, [role=dialog].is-open, #authModal.is-open") || document.body.style.overflow === "hidden";
  }
  function tipsFor() {
    if (path === "index.html" || path === "") { var f = HOME[section] || HOME.home; return f(); }
    var f2 = PAGES[path]; return f2 ? f2() : null;
  }
  function say(force) {
    if (!root || document.hidden) return;
    if (!force && modalOpen()) { schedule(6000); return; }
    var t = tipsFor(); if (!t || !t.length) return;
    queue = t; if (t[0] + t.length !== last) { idx = 0; }
    var m = queue[idx % queue.length]; idx++;
    last = queue[0] + queue.length;
    msgEl.textContent = m;
    root.classList.add("talk");
    clearTimeout(hideT); hideT = setTimeout(hide, Math.max(7000, m.length * 75));
    schedule(26000);
  }
  function hide() { if (root) root.classList.remove("talk"); }
  function schedule(ms) { clearTimeout(nextT); nextT = setTimeout(function () { say(false); }, ms); }

  function watchSections() {
    if (!("IntersectionObserver" in window) || (path !== "index.html" && path !== "")) return;
    var ids = ["home", "how-it-works", "opportunities", "earnings", "standards", "certification", "faq", "cta"], seen = {};
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && e.intersectionRatio > .35 && section !== e.target.id) {
          section = e.target.id;
          if (started && !seen[section]) { seen[section] = 1; clearTimeout(nextT); nextT = setTimeout(function () { say(false); }, 900); }
        }
      });
    }, { threshold: [.35, .6] });
    ids.forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }
  function addCall() {
    /* Bell was sent away: leave a tiny way back in the footer area is not needed; clearing site data brings Bell back. */
  }
  function start() {
    build(); watchSections();
    setTimeout(function () { started = true; say(false); }, 2500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
