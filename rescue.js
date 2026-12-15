/* StayReview "Sentry", the security bell. It only appears on sign up, log in and password change screens, and only
   when someone is struggling (repeated errors, or stuck for a while). It reads the form, explains in plain words what is
   wrong and offers the next step. Nothing is sent anywhere; it only looks at what is on the page. */
(function () {
  "use strict";
  var lang = "en"; try { lang = localStorage.getItem("sr_guide_lang") || "en"; } catch (e) {}
  if (lang !== "sw" && lang !== "fr") lang = "en";
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { var e = $(id); return e ? String(e.value || "") : ""; };

  /* ---------- words ---------- */
  var UI = {
    en: { name: "Sentry", role: "Security bell", close: "Close", hi: "Hi, I'm Sentry. Let's sort this out together.", check: "What I can see", ok: "Looks good", fix: "Needs fixing",
      reset: "Reset my password", login: "Log in instead", signup: "Create an account", show: "Show my password", support: "Contact support", again: "Try again", stuck: "Need a hand? Tell me what's confusing and I'll walk you through it.",
      dym: "Did you mean", use: "Use this", reopen: "Security bell: help" },
    sw: { name: "Sentry", role: "Kengele ya usalama", close: "Funga", hi: "Habari, mimi ni Sentry. Tutatatua hili pamoja.", check: "Ninachoona", ok: "Sawa", fix: "Inahitaji marekebisho",
      reset: "Weka nenosiri jipya", login: "Ingia badala yake", signup: "Fungua akaunti", show: "Onyesha nenosiri", support: "Wasiliana nasi", again: "Jaribu tena", stuck: "Unahitaji msaada? Niambie kinachokutatiza nikuongoze.",
      dym: "Je, ulimaanisha", use: "Tumia hii", reopen: "Kengele ya usalama: msaada" },
    fr: { name: "Sentry", role: "Cloche de sécurité", close: "Fermer", hi: "Bonjour, je suis Sentry. Réglons ça ensemble.", check: "Ce que je vois", ok: "Bon", fix: "À corriger",
      reset: "Réinitialiser mon mot de passe", login: "Me connecter", signup: "Créer un compte", show: "Afficher mon mot de passe", support: "Contacter le support", again: "Réessayer", stuck: "Besoin d'aide ? Dites-moi ce qui bloque et je vous guide.",
      dym: "Vouliez-vous dire", use: "Utiliser", reopen: "Cloche de sécurité : aide" }
  };
  var U = UI[lang];

  /* each rule: test on the error text, then a plain explanation. [title, [steps], [actions]] */
  var R = {
    en: {
      badlogin: ["Those details don't match an account", ["Check the email for typos. It must be the exact email you signed up with.", "Passwords are case sensitive. Switch off Caps Lock, then tap the eye icon to see what you typed.", "If you can't remember it, reset it. It takes a minute."], ["reset", "signup"]],
      exists: ["You already have an account", ["This email is already registered, so there's no need to sign up again.", "Log in with it. If you forgot the password, reset it and you'll be back in."], ["login", "reset"]],
      unconfirmed: ["Please confirm your email first", ["We sent you a message. Open your inbox and tap the confirm link.", "Can't see it? Check Spam or Promotions, and make sure the email address is spelled correctly."], ["again"]],
      rate: ["Too many tries too quickly", ["For your security the system pauses for a short while after several attempts.", "Wait about a minute, then try once more. Tapping repeatedly makes the wait longer."], []],
      network: ["The connection dropped", ["Check that your data or Wi-Fi is on and working.", "Try loading another website. If that works, reload this page and try again."], ["again"]],
      short: ["Password is too short", ["Use at least 6 characters. Letters and numbers together work well.", "Pick something you'll remember and nobody could guess."], ["show"]],
      mismatch: ["The two passwords don't match", ["Type the same password in both boxes.", "Tap the eye icon to see what you typed, so you can spot the difference."], ["show"]],
      country: ["Please choose your country", ["Open the Country box and pick yours. If it isn't listed, choose Other countries."], []],
      terms: ["One tick is missing", ["Tick the box under the password to accept the Terms and Privacy Policy, then create your account."], []],
      email: ["That email doesn't look right", ["It should look like name@gmail.com, with no spaces and with the @ sign.", "Check for typos in the part after the @."], []],
      expired: ["This link has expired", ["Reset links only work for a short time and only once.", "Go to Log in, tap Forgot password, and ask for a fresh link. Use the newest email."], ["login"]],
      same: ["Choose a different password", ["The new password must be different from the old one."], ["show"]],
      current: ["Your current password isn't right", ["Type the password you use now to log in. Tap the eye icon to check it.", "If you've forgotten it, log out and use Forgot password."], ["show"]],
      other: ["Something went wrong", ["Check each field once more, then try again.", "If it keeps happening, message us. A real person will help and will never ask for your password."], ["support"]]
    },
    sw: {
      badlogin: ["Taarifa hizo hazilingani na akaunti", ["Angalia barua pepe kama ina makosa ya tahajia. Lazima iwe ile uliyotumia kujisajili.", "Nenosiri hutofautisha herufi kubwa na ndogo. Zima Caps Lock, kisha gusa ikoni ya jicho uone ulichoandika.", "Kama umesahau, liweke upya. Inachukua dakika moja."], ["reset", "signup"]],
      exists: ["Tayari una akaunti", ["Barua pepe hii imeshasajiliwa, hakuna haja ya kujisajili tena.", "Ingia nayo. Ukisahau nenosiri, liweke upya."], ["login", "reset"]],
      short: ["Nenosiri ni fupi mno", ["Tumia angalau herufi 6. Herufi na namba pamoja ni nzuri."], ["show"]],
      mismatch: ["Manenosiri mawili hayalingani", ["Andika nenosiri lilelile kwenye masanduku yote mawili.", "Gusa ikoni ya jicho uone ulichoandika."], ["show"]],
      network: ["Mtandao umekatika", ["Hakikisha data au Wi-Fi inafanya kazi.", "Pakia ukurasa upya kisha jaribu tena."], ["again"]],
      rate: ["Majaribio mengi mno kwa haraka", ["Kwa usalama wako mfumo husubiri kidogo.", "Subiri takribani dakika moja kisha jaribu mara moja."], []],
      other: ["Kuna tatizo", ["Angalia kila sehemu tena kisha jaribu.", "Likiendelea, tuandikie. Mtu halisi atakusaidia na hatakuomba nenosiri lako."], ["support"]]
    },
    fr: {
      badlogin: ["Ces informations ne correspondent à aucun compte", ["Vérifiez l'e-mail : c'est exactement celui de l'inscription.", "Le mot de passe distingue majuscules et minuscules. Désactivez Verr. Maj et touchez l'œil pour voir ce que vous avez saisi.", "Si vous l'avez oublié, réinitialisez-le, cela prend une minute."], ["reset", "signup"]],
      exists: ["Vous avez déjà un compte", ["Cet e-mail est déjà inscrit, inutile de recommencer.", "Connectez-vous. Mot de passe oublié ? Réinitialisez-le."], ["login", "reset"]],
      short: ["Mot de passe trop court", ["Utilisez au moins 6 caractères. Lettres et chiffres ensemble, c'est bien."], ["show"]],
      mismatch: ["Les deux mots de passe diffèrent", ["Saisissez le même mot de passe dans les deux cases.", "Touchez l'œil pour voir ce que vous avez écrit."], ["show"]],
      network: ["La connexion a été coupée", ["Vérifiez vos données mobiles ou le Wi-Fi.", "Rechargez la page puis réessayez."], ["again"]],
      rate: ["Trop d'essais trop vite", ["Par sécurité, le système fait une courte pause.", "Attendez environ une minute puis réessayez une seule fois."], []],
      other: ["Un problème est survenu", ["Revérifiez chaque champ puis réessayez.", "Si cela continue, écrivez-nous. Une vraie personne vous aidera et ne demandera jamais votre mot de passe."], ["support"]]
    }
  };
  function rule(key) { return (R[lang] && R[lang][key]) || R.en[key] || R.en.other; }

  function classify(t) {
    t = String(t || "").toLowerCase();
    if (/invalid login|invalid credentials|incorrect (email|password)|wrong (email|password)|email or password/.test(t)) return "badlogin";
    if (/already (registered|exists|been|in use)|already have an account/.test(t)) return "exists";
    if (/not confirmed|confirm your email|verify your email/.test(t)) return "unconfirmed";
    if (/rate limit|security purposes|too many|after \d+ seconds|try again later/.test(t)) return "rate";
    if (/failed to fetch|network|timeout|timed out|offline|load failed/.test(t)) return "network";
    if (/do not match|don.t match|not match/.test(t)) return "mismatch";
    if (/different from the old|same as the old|should be different/.test(t)) return "same";
    if (/current password|old password/.test(t)) return "current";
    if (/at least \d|too short|weak|minimum|characters/.test(t)) return "short";
    if (/country/.test(t)) return "country";
    if (/terms|privacy/.test(t)) return "terms";
    if (/invalid.*(link|token)|expired/.test(t)) return "expired";
    if (/email/.test(t)) return "email";
    return "other";
  }

  /* ---------- which screen are we on ---------- */
  function context() {
    var login = $("loginForm"), reg = $("regForm");
    if (login && reg) { return !login.classList.contains("hide") ? "login" : "register"; }
    if ($("form") && $("pw1")) return "reset";
    if ($("pwNew") && $("pwErr")) return "change";
    return "";
  }
  var SRC = { login: "lErr", register: "rErr", reset: "err", change: "pwErr" };
  var validEmail = function (s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s).trim()); };

  /* what to check on each screen: [label, ok?] */
  function checks(ctx) {
    var C = {
      en: { name: "Your name", email: "A valid email", pw: "Password (6+ characters)", pw2: "Both passwords match", country: "Country chosen", terms: "Terms ticked", cur: "Current password", nw: "New password (6+ characters)", diff: "New password is different", pass: "Your password" },
      sw: { name: "Jina lako", email: "Barua pepe sahihi", pw: "Nenosiri (herufi 6+)", pw2: "Manenosiri yanalingana", country: "Nchi imechaguliwa", terms: "Masharti yamekubaliwa", cur: "Nenosiri la sasa", nw: "Nenosiri jipya (herufi 6+)", diff: "Jipya ni tofauti", pass: "Nenosiri lako" },
      fr: { name: "Votre nom", email: "Un e-mail valide", pw: "Mot de passe (6+ caractères)", pw2: "Les deux mots de passe concordent", country: "Pays choisi", terms: "Conditions acceptées", cur: "Mot de passe actuel", nw: "Nouveau mot de passe (6+)", diff: "Nouveau différent", pass: "Votre mot de passe" }
    }[lang];
    if (ctx === "register") return [[C.name, val("rName").trim().length >= 2], [C.email, validEmail(val("rEmail"))], [C.country, !!val("rCountry")], [C.pw, val("rPw").length >= 6], [C.pw2, !!val("rPw") && val("rPw") === val("rPw2")], [C.terms, !!($("rTerms") && $("rTerms").checked)]];
    if (ctx === "login") return [[C.email, validEmail(val("lEmail"))], [C.pass, val("lPw").length > 0]];
    if (ctx === "reset") return [[C.nw, val("pw1").length >= 6], [C.pw2, !!val("pw1") && val("pw1") === val("pw2")]];
    if (ctx === "change") return [[C.cur, val("pwCur").length > 0], [C.nw, val("pwNew").length >= 6], [C.diff, !!val("pwNew") && val("pwNew") !== val("pwCur")]];
    return [];
  }
  var TYPOS = { "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com", "gmail.con": "gmail.com", "gmail.co": "gmail.com", "gmil.com": "gmail.com", "gmali.com": "gmail.com", "yaho.com": "yahoo.com", "yahooo.com": "yahoo.com", "yahoo.con": "yahoo.com", "hotmial.com": "hotmail.com", "hotmail.con": "hotmail.com", "outlok.com": "outlook.com", "outlook.con": "outlook.com" };
  function emailFix(id) { var v = val(id).trim(), i = v.lastIndexOf("@"); if (i < 1) return ""; var d = v.slice(i + 1).toLowerCase(); return TYPOS[d] ? v.slice(0, i + 1) + TYPOS[d] : ""; }

  /* ---------- look ---------- */
  var css = "#srs{position:fixed;z-index:2147483000;right:14px;bottom:14px;max-width:calc(100vw - 28px);font-family:'DM Sans',system-ui,sans-serif;color:#F1F4EE}" +
    "#srs *{box-sizing:border-box}" +
    "#srs .card{width:340px;max-width:100%;background:#141816;border:1px solid rgba(152,196,110,.35);border-radius:20px;box-shadow:0 24px 60px -18px rgba(0,0,0,.8);padding:14px 14px 12px;display:none;max-height:min(78vh,560px);overflow:auto}" +
    "#srs.open .card{display:block;animation:srsIn .3s ease-out}" +
    "#srs .head{display:flex;align-items:center;gap:10px;margin-bottom:8px}" +
    "#srs .nm{font-weight:700;font-size:14px}#srs .rl{font-size:11px;color:#8E9891}" +
    "#srs .x{margin-left:auto;background:transparent;border:0;color:#8E9891;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px}" +
    "#srs h4{font-size:15px;margin:6px 0 6px;color:#F1F4EE}" +
    "#srs ul.st{margin:0 0 10px;padding:0 0 0 18px;font-size:13px;line-height:1.5;color:#C3CCC4}#srs ul.st li{margin-bottom:4px}" +
    "#srs .lbl{font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#8E9891;margin:10px 0 6px}" +
    "#srs .ck{display:flex;align-items:center;gap:8px;font-size:12.5px;padding:3px 0;color:#C3CCC4}" +
    "#srs .ck i{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:700;flex:none}" +
    "#srs .ck.sok i{background:rgba(152,196,110,.2);color:#98C46E}#srs .ck.sno i{background:rgba(232,133,122,.18);color:#E8857A}" +
    "#srs .acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}" +
    "#srs .b{border:1px solid rgba(255,255,255,.18);background:transparent;color:#F1F4EE;border-radius:999px;padding:8px 13px;font:600 12px 'DM Sans',system-ui,sans-serif;cursor:pointer;text-decoration:none}" +
    "#srs .b.p{background:#98C46E;color:#0F1A06;border-color:#98C46E}" +
    "#srs .hint{font-size:12.5px;color:#C3CCC4;margin:8px 0}#srs .hint b{color:#98C46E}" +
    "#srs .bell{display:none;width:60px;height:60px;border:0;background:transparent;padding:0;cursor:pointer;margin-left:auto}" +
    "#srs.min .bell,#srs.open .bell{display:block}#srs.open .bell{display:none}" +
    "#srs .bell svg{display:block;filter:drop-shadow(0 8px 14px rgba(0,0,0,.6))}" +
    "#srs.hop .bell svg{animation:srsHop .7s ease-out 2}" +
    "@keyframes srsIn{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}" +
    "@keyframes srsHop{0%,100%{transform:translateY(0)}35%{transform:translateY(-12px) rotate(-6deg)}65%{transform:translateY(0) rotate(5deg)}}" +
    "@media (prefers-reduced-motion:reduce){#srs.open .card,#srs.hop .bell svg{animation:none}}";
  var BELL = function (s) { return '<svg viewBox="0 0 68 76" width="' + s + '" height="' + Math.round(s * 76 / 68) + '" aria-hidden="true"><ellipse cx="34" cy="71" rx="20" ry="3.5" fill="rgba(0,0,0,.35)"/><rect x="8" y="58" width="52" height="9" rx="4.5" fill="#6E9A4A"/><path d="M12 58c0-19 9-34 22-34s22 15 22 34z" fill="#98C46E"/><path d="M19 56c0-14 6-25 15-28" stroke="rgba(255,255,255,.45)" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="31" y="15" width="6" height="9" rx="3" fill="#6E9A4A"/><circle cx="34" cy="13" r="4.5" fill="#B7DB8C"/>' +
    '<path d="M34 33l9 3.5v7c0 5-3.8 8.6-9 10.5-5.2-1.9-9-5.5-9-10.5v-7z" fill="#0F1A06"/><path d="M30 44l3 3 5.5-6" stroke="#98C46E" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="26" cy="60.5" r="1.6" fill="#0F1A06"/><circle cx="42" cy="60.5" r="1.6" fill="#0F1A06"/></svg>'; };

  /* ---------- behaviour ---------- */
  var root, ctx = "", errCount = 0, seen = {}, last = { key: "", n: 0 }, submits = 0, touched = false, stuckTimer = 0, shownFor = "", dismissed = false;

  function build() {
    if (root) return;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    root = document.createElement("div"); root.id = "srs"; root.setAttribute("role", "region"); root.setAttribute("aria-label", U.role);
    root.innerHTML = '<div class="card" aria-live="polite"><div class="head">' + BELL(34) + '<div><div class="nm">' + U.name + '</div><div class="rl">' + U.role + '</div></div><button type="button" class="x" aria-label="' + U.close + '">&times;</button></div><div class="body"></div></div><button type="button" class="bell" aria-label="' + U.reopen + '" title="' + U.reopen + '">' + BELL(54) + '</button>';
    document.body.appendChild(root);
    root.querySelector(".x").addEventListener("click", function () { dismissed = true; root.classList.remove("open"); root.classList.add("min"); });
    root.querySelector(".bell").addEventListener("click", function () { open(shownFor || "", ""); });
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-a]"); if (!b) return; var a = b.getAttribute("data-a");
      if (a === "reset") { var f = $("forgot"); if (f) { root.classList.remove("open"); root.classList.add("min"); if (ctx === "register") { var lg = document.querySelector('[data-go="login"]'); if (lg) lg.click(); } setTimeout(function () { var f2 = $("forgot"); if (f2) f2.click(); }, 50); } else location.href = "/login"; }
      else if (a === "login") { var l = document.querySelector('[data-go="login"]'); if (l) { l.click(); root.classList.remove("open"); root.classList.add("min"); } else location.href = "/login"; }
      else if (a === "signup") { var s = document.querySelector('[data-go="register"]'); if (s) { s.click(); root.classList.remove("open"); root.classList.add("min"); } else location.href = "/register"; }
      else if (a === "show") { document.querySelectorAll('input[type="password"]').forEach(function (i) { i.type = "text"; }); b.style.display = "none"; }
      else if (a === "support") location.href = "/contact";
      else if (a === "again") { root.classList.remove("open"); root.classList.add("min"); var f3 = document.querySelector("form button[type=submit], #lBtn, #rBtn"); if (f3) f3.focus(); }
      else if (a === "fix") { var id = b.getAttribute("data-id"), v = b.getAttribute("data-v"); if ($(id)) { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); } renderBody(shownFor); }
    });
    ["input", "change"].forEach(function (ev) { document.addEventListener(ev, function (e) { var f = e.target && e.target.closest && e.target.closest("#loginForm,#regForm,#form,[data-form=password]"); if (!f) return; touched = true; if (root.classList.contains("open")) refreshChecks(); armStuck(); }, true); });
  }

  function acts(list) {
    var map = { reset: [U.reset, "p"], login: [U.login, ""], signup: [U.signup, ""], show: [U.show, ""], support: [U.support, ""], again: [U.again, ""] };
    return list.map(function (a) { var m = map[a]; if (!m) return ""; return '<button type="button" class="b ' + m[1] + '" data-a="' + a + '">' + m[0] + '</button>'; }).join("");
  }
  function checksHtml() {
    var c = checks(ctx); if (!c.length) return "";
    return '<div class="lbl">' + U.check + '</div><div class="ckwrap">' + c.map(function (x) { return '<div class="ck ' + (x[1] ? "sok" : "sno") + '"><i>' + (x[1] ? "✓" : "!") + '</i><span>' + x[0] + '</span></div>'; }).join("") + '</div>';
  }
  function refreshChecks() { var w = root.querySelector(".ckwrap"); if (w) { var d = document.createElement("div"); d.innerHTML = checksHtml(); var n = d.querySelector(".ckwrap"); if (n) w.innerHTML = n.innerHTML; } }

  function renderBody(key, text) {
    shownFor = key;
    var body = root.querySelector(".body");
    if (key === "stuck") { body.innerHTML = '<div class="hint">' + U.stuck + '</div>' + checksHtml() + '<div class="acts">' + acts(ctx === "login" ? ["reset", "signup"] : ctx === "register" ? ["show", "login"] : ["show"]) + '<button type="button" class="b" data-a="support">' + U.support + '</button></div>'; return; }
    var r = rule(key), fix = "", ids = ctx === "register" ? "rEmail" : ctx === "login" ? "lEmail" : "";
    if (ids) { var f = emailFix(ids); if (f) fix = '<div class="hint">' + U.dym + ' <b>' + f.replace(/</g, "&lt;") + '</b>? <button type="button" class="b p" data-a="fix" data-id="' + ids + '" data-v="' + f.replace(/"/g, "&quot;") + '">' + U.use + '</button></div>'; }
    var actions = r[2].slice(); if (ctx === "login" || ctx === "register") { actions = actions.filter(function (a) { return !(a === "login" && ctx === "login") && !(a === "signup" && ctx === "register"); }); }
    body.innerHTML = '<div class="hint" style="margin-top:0">' + U.hi + '</div><h4>' + r[0] + '</h4><ul class="st">' + r[1].map(function (s) { return "<li>" + s + "</li>"; }).join("") + '</ul>' + fix + checksHtml() + '<div class="acts">' + acts(actions) + (actions.indexOf("support") < 0 ? '<button type="button" class="b" data-a="support">' + U.support + '</button>' : "") + '</div>';
  }
  function open(key, text) {
    build(); ctx = context() || ctx; if (!ctx) return;
    renderBody(key || "other", text); root.classList.remove("min"); root.classList.add("open"); dismissed = false;
    root.classList.add("hop"); setTimeout(function () { root.classList.remove("hop"); }, 1600);
  }

  /* ---------- watching ---------- */
  function armStuck() {
    clearTimeout(stuckTimer);
    if (!touched || dismissed) return;
    stuckTimer = setTimeout(function () { if (!root || !root.classList.contains("open")) { build(); ctx = context() || ctx; if (ctx) open("stuck", ""); } }, 90000);
  }
  function poll() {
    ctx = context() || ctx; if (!ctx) return;
    var id = SRC[ctx], el = $(id); if (!el) return;
    var shown = el.offsetParent !== null || el.style.display === "block";
    var t = shown ? String(el.textContent || "").trim() : "";
    if (t && seen[id] !== t) {
      seen[id] = t; errCount++; var key = classify(t); last = { key: key, n: last.key === key ? last.n + 1 : 1 };
      /* pop up on the second error, or straight away for errors people rarely understand */
      if (errCount >= 2 || last.n >= 2 || /^(exists|unconfirmed|rate|expired)$/.test(key)) { clearTimeout(stuckTimer); open(key, t); }
      else if (root && root.classList.contains("open")) renderBody(key, t);
    }
    if (!t) seen[id] = "";
  }
  function start() {
    var path = location.pathname.replace(/\.html$/, "");
    if (!/^\/(login|register|auth|reset|dashboard)\/?$/.test(path)) return;
    build();
    setInterval(poll, 600);
    document.addEventListener("submit", function () { submits++; touched = true; if (submits >= 3 && !(root && root.classList.contains("open"))) { setTimeout(function () { poll(); if (!root.classList.contains("open")) open(last.key || "other", ""); }, 900); } }, true);
    armStuck();
  }
  /* the bell stays hidden until it is needed */
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
