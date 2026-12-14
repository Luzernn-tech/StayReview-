/* StayReview guide: "Bellamy", a small concierge-bell character that floats around the page, cracks jokes,
   offers choices and (gently) roasts you. No account needed. Drag Bellamy anywhere; tap for the menu.
   "Don't show Bellamy" is remembered on this device. Languages: English, Kiswahili, Francais. */
(function () {
  "use strict";
  var NAPKEY = "sr_guide_nap", LKEY = "sr_guide_lang";
  function napping() { try { var t = Number(localStorage.getItem(NAPKEY)); return !!t && Date.now() < t; } catch (e) { return false; } }
  var path = (location.pathname.split("/").pop() || "index").toLowerCase(); if (!/\.html$/.test(path)) path += ".html";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lang = "en"; try { lang = localStorage.getItem(LKEY) || "en"; } catch (e) {}

  /* ---------------- content ---------------- */
  var T = {
    en: {
      name: "English",
      greet: "Hey there, reviewer! I'm Bellamy, your personal concierge. Pick something and let's have fun.",
      ui: { joke: "Tell me a joke", jokeType: "What kind of joke?", surprise: "Surprise me", otherType: "Other type", roast: "Roast me", quiz: "Which reviewer am I?", fact: "Hotel fun fact", earn: "How do I earn?", back: "Back", another: "Another", nice: "Too harsh, be nice", briefs: "See briefs", cert: "Start certification", close: "Close", off: "Let Bellamy nap for a day", again: "Roast again", pickRoast: "Okay, brave one. What should I roast?", rb: "My browsing habits", rt: "My taste in hotels", rp: "My procrastination", q1: "Dream hotel perk?", q2: "How do you review?", menu: "What shall we do?" },
      jokeCats: {
        puns: ["Hotel puns", [
          ["Why are hotel pillows so confident?", "They always know how to support you."],
          ["What did the towel say to the bathroom?", "Nothing. It just hung around."],
          ["Why did the star rating go to the gym?", "It wanted to be a five."],
          ["Where do ghosts like to stay?", "Boo-tique hotels."],
          ["Why is the elevator a great reviewer?", "It honestly reports the ups and the downs."],
          ["Why did the bellhop get promoted?", "He had a great ring to him."],
          ["What does a hotel say at bedtime?", "Suite dreams."],
          ["Why did the mattress get promoted?", "It was great at laying the groundwork."],
          ["What is a hotel's favourite game?", "Check-ers."],
          ["Why did the minibar go to therapy?", "Too many unresolved issues, and a very high price tag."]]],
        dad: ["Dad jokes", [
          ["I'd tell you a joke about hotel Wi-Fi...", "but it keeps dropping out."],
          ["What do you call a fake noodle?", "An impasta."],
          ["Why don't eggs tell jokes?", "They'd crack each other up."],
          ["I used to hate facial hair...", "but then it grew on me."],
          ["Why did the scarecrow win an award?", "He was outstanding in his field."],
          ["Why can't you trust stairs?", "They're always up to something."],
          ["What did the ocean say to the beach?", "Nothing. It just waved."],
          ["What do you call cheese that isn't yours?", "Nacho cheese."]]],
        review: ["Review life", [
          ["How many reviewers does it take to change a lightbulb?", "One. The review will mention the lighting for three paragraphs."],
          ["How did the reviewer rate their own nap?", "Four stars. Excellent pillow, but the snoring lacked professionalism."],
          ["What do reviewers do when they're upset?", "Write a very detailed, very polite complaint."],
          ["Why did the reviewer sit in the lobby for an hour?", "Research. Also the sofa was very good."],
          ["How can you tell a reviewer is at the buffet?", "They're photographing the croissant from three angles."],
          ["What's the hardest part of a five-star review?", "Stopping at five paragraphs."],
          ["Why did the reviewer bring a ruler to the hotel?", "To check the room size against the brochure."],
          ["What's a reviewer's favourite music?", "Anything with a strong lobby... sorry, chorus."]]],
        travel: ["Travel", [
          ["Why was the suitcase so stressed?", "It was carrying too much baggage."],
          ["What does a pilot order for breakfast?", "Plane toast."],
          ["Why don't mountains check in to hotels?", "They already have a summit."],
          ["Why did the traveller bring a pencil to bed?", "To draw the curtains."],
          ["What do maps sleep on?", "A map-ress."],
          ["What is a snail's favourite hotel?", "One with a slow check-in."],
          ["Why did the passport go to the party?", "It wanted to get stamped."],
          ["What kind of room has no doors or windows?", "A mushroom."]]],
        me: ["About me", [
          ["Why am I never invited to quiet hotels?", "I always ring in with a scene."],
          ["What do I do on weekends?", "Hang out. Ding about."],
          ["What is my favourite exercise?", "Ring-ups."],
          ["What do you call me when I'm sad?", "A dull bell."],
          ["Why can't I keep a secret?", "Everything I hear rings out."],
          ["How do I greet new guests?", "With a warm ding-dong welcome."],
          ["Why am I great at my job?", "I always answer on the first ring."],
          ["Why do I love certified reviewers?", "They never leave me hanging."]]]
      },
      roastB: ["You scroll this page like it's a buffet. Pick something and register.", "I counted your scrolls. Even my bell is dizzy.", "You read the FAQ and still haven't registered? Bold to window-shop in a lobby.", "Your browser has tabs, and those tabs have tabs, don't they?", "You've hovered over that button so long it's catching feelings."],
      roastT: ["You'd give a palace three stars because the towel was folded left.", "Five-star taste, snack-size attention span.", "You'd judge a marble lobby by the font on the menu.", "You say you love luxury. Your last luxury was a free pen, wasn't it?", "You'd rate a cloud four stars for being slightly damp."],
      roastP: ["Certification takes about ten minutes. You've spent longer picking a profile photo.", "'I'll do it later' is the one room you never check out of.", "Your to-do list called. It wants a day off.", "Tomorrow-you sounds very busy. Let's help today-you.", "You've been 'about to start' since before I was polished."],
      nicer: "Okay, softer: you have a good eye and plenty of patience. Reviewers like you make briefs better.",
      earn: "Rewards run $2 to $7 per approved report, credited after our team approves it. Certification is one short application and a one-time fee. No guarantees, just honest work.",
      facts: ["The word 'hotel' comes from the French 'hôtel', first a grand townhouse.", "Dubai's Burj Al Arab stands 321 metres tall on its own artificial island.", "'Ritzy' comes from César Ritz, the hotelier behind the Ritz hotels.", "Many hotels skip the label 13 on their floors.", "Hotels often use white bedding because it shows cleanliness and can be bleached.", "The Ice Hotel in Quebec is rebuilt from ice and snow every winter."],
      q1: [["Infinity pool", "pool"], ["Breakfast buffet", "buffet"], ["Cloud pillows", "pillow"], ["Silent lobby", "lobby"]],
      q2: [["Fast and spicy", "fast"], ["Slow and detailed", "slow"], ["Whatever the pillow says", "vibe"]],
      persona: { pool: ["The Infinity Floater", "You review by vibes and chlorine."], buffet: ["The Breakfast Strategist", "You have never met a croissant you could not plan a route around."], pillow: ["The Pillow Inspector", "You would rate a cloud four stars for being a bit fluffy on one side."], lobby: ["The Silence Connoisseur", "You would tip the lobby for not talking."] },
      style: { fast: "Fast and spicy is fun, but approvals love details. Slow down once per report.", slow: "Slow and detailed: approvers adore you. Keep going.", vibe: "Pillow-led method. Bold. Add specifics and you are unstoppable." },
      idle: ["Tap me for jokes, a roast, or a quick quiz.", "I do jokes. I also do gentle roasts. Tap me.", "Psst. Want to know which reviewer you are? Tap me."]
    },
    sw: {
      name: "Kiswahili",
      greet: "Karibu, mkaguzi! Mimi ni Bellamy, mhudumu wako. Chagua kitu tufurahi pamoja.",
      ui: { joke: "Nichekeshe", roast: "Nitanie!", fact: "Fahamu hoteli", earn: "Nitapataje pesa?", back: "Rudi", another: "Nyingine", nice: "Punguza makali", briefs: "Tazama kazi", cert: "Anza uthibitisho", close: "Funga", off: "Mwache Bellamy apumzike siku moja", again: "Nitanie tena", pickRoast: "Sawa, jasiri. Nitanie kuhusu nini?", rb: "Tabia yangu ya kuvinjari", rt: "Ladha yangu ya hoteli", rp: "Uahirishaji wangu", menu: "Tufanye nini?" },
      jokes: [["Kwa nini mto wa hoteli unajiamini?", "Kwa sababu kila mara unakuunga mkono."], ["Taulo ilimwambia nini bafu?", "Hakuna. Ilining'inia tu."], ["Kwa nini nyota ya tathmini ilienda gym?", "Ilitaka kuwa tano."], ["Kwa nini lifti ni mkaguzi mzuri?", "Husema ukweli kuhusu kupanda na kushuka."]],
      roastB: ["Unashuka ukurasa huu kama bufee. Chagua kitu ujiandikishe!", "Umesoma maswali yote lakini hujajiandikisha? Unatembea lobi tu bila kukodi chumba."],
      roastT: ["Ungetoa nyota tatu kwa kasri kwa sababu taulo imekunjwa kushoto.", "Ladha ya nyota tano, lakini umakini wa vitafunio."],
      roastP: ["Uthibitisho unachukua dakika kumi. Umetumia muda mrefu zaidi kuchagua picha ya wasifu.", "Orodha yako ya kufanya imeita. Inataka siku ya mapumziko."],
      nicer: "Sawa, kwa upole: una jicho zuri na subira. Wakaguzi kama wewe huboresha kazi.",
      earn: "Zawadi ni $1 hadi $6 kwa ripoti iliyoidhinishwa, hulipwa timu yetu ikishaidhinisha. Uthibitisho ni fomu fupi moja na ada ya mara moja. Hakuna ahadi, kazi ya uaminifu tu.",
      facts: ["Neno 'hotel' linatoka Kifaransa 'hotel', mwanzoni nyumba kubwa ya kifahari mjini.", "Burj Al Arab ya Dubai ina urefu wa mita 321 na imejengwa kwenye kisiwa bandia.", "Hoteli nyingi huruka namba 13 kwenye ghorofa zake."],
      idle: ["Nibonyeze nikuchekeshe!", "Unataka nikutanie kidogo? Nibonyeze."]
    },
    fr: {
      name: "Français",
      greet: "Bienvenue, testeur ! Moi, c'est Bellamy, votre concierge. Choisissez et amusons-nous.",
      ui: { joke: "Fais-moi rire", roast: "Charrie-moi", fact: "Anecdote d'hôtel", earn: "Comment gagner ?", back: "Retour", another: "Encore", nice: "Sois gentil", briefs: "Voir les missions", cert: "Commencer la certification", close: "Fermer", off: "Laisser Bellamy dormir un jour", again: "Encore un coup", pickRoast: "D'accord, courageux. Sur quoi je vous charrie ?", rb: "Ma façon de naviguer", rt: "Mon goût en hôtels", rp: "Ma procrastination", menu: "On fait quoi ?" },
      jokes: [["Pourquoi les oreillers d'hôtel sont-ils si sûrs d'eux ?", "Parce qu'ils vous soutiennent toujours."], ["Que dit la serviette à la salle de bain ?", "Rien. Elle traînait juste par là."], ["Pourquoi l'étoile est-elle allée à la salle de sport ?", "Pour en avoir cinq."], ["Pourquoi l'ascenseur est-il un bon testeur ?", "Il raconte honnêtement les hauts et les bas."]],
      roastB: ["Vous faites défiler cette page comme un buffet. Choisissez et inscrivez-vous !", "Vous avez lu la FAQ sans vous inscrire ? Du lèche-vitriness dans un hall."],
      roastT: ["Vous donneriez trois étoiles a un palace parce que la serviette est pliée a gauche.", "Goût cinq étoiles, concentration format snack."],
      roastP: ["La certification prend dix minutes. Vous avez passé plus de temps a choisir une photo de profil.", "Votre to-do list a appelé. Elle veut un jour de congé."],
      nicer: "D'accord, plus doux : vous avez l'œil et la patience. Les testeurs comme vous améliorent les missions.",
      earn: "Les récompenses vont de 1 à 6 $ par rapport approuvé, versées après validation par notre equipe. La certification, c'est un court formulaire et des frais uniques. Aucune promesse, juste du travail honnête.",
      facts: ["Le mot 'hôtel' vient du francais 'hôtel', d'abord un grand hôtel particulier.", "Le Burj Al Arab de Dubai mesure 321 mètres et se dresse sur son île artificielle.", "Beaucoup d'hôtels sautent l'étiquette 13 de leurs étages."],
      idle: ["Touchez-moi pour une blague !", "Envie d'être charrié ? Touchez-moi."]
    }
  };
  var EM = { joke: "😂", roast: "🔥", quiz: "🎯", fact: "💡", earn: "💰", another: "🔁", nice: "🥺", briefs: "📋", cert: "🎓", again: "🔁", surprise: "🎲", otherType: "🎭", rb: "🌐", rt: "🏨", rp: "⏰", back: "↩" };
  ["en", "sw", "fr"].forEach(function (l) { var u = T[l].ui; Object.keys(EM).forEach(function (k) { if (u[k] && u[k].indexOf(EM[k]) < 0) u[k] = EM[k] + " " + u[k]; }); });
  var EMOJI_RE = /\p{Extended_Pictographic}/u;
  var KW = [[/Christmas|festive|holiday|season|tree|carol/i, "🎄"], [/cocoa/i, "☕"], [/pillow|sleep|nap\b|bed\b|mattress|dreams/i, "😴"], [/buffet|croissant|breakfast|toast/i, "🥐"], [/Wi-Fi|wifi/i, "📶"], [/pool|ocean|water|hydration/i, "💧"], [/ghost|boo/i, "👻"], [/elevator/i, "🛗"], [/passport|travel|suitcase|plane|pilot|map/i, "✈️"], [/register|certif|application|apply/i, "📝"], [/brief|reserve/i, "📋"], [/reward|\$|earn|paid|approved|balance/i, "💰"], [/star|rating|five/i, "⭐"], [/lobby|hotel|room|suite/i, "🏨"], [/review/i, "📝"]];
  var POOLS = { roast: ["😏", "🔥", "😅", "🙃"], tease: ["😏", "😂", "🔔", "😤"], charm: ["✨", "💛", "😌", "🥹"], tip: ["💡", "👀", "📌"], greet: ["👋"], fact: ["🤓", "💡"], earn: ["💰"], noel: ["🙂"] };
  function emo(t, k) {
    if (!k || EMOJI_RE.test(t)) return t;
    var e = "";
    if (k === "noel") { e = /^\.{2,}/.test(t) ? "😴" : /quiet|silence|peace/i.test(t) ? "🤫" : /Christmas/i.test(t) ? "🎄" : /cocoa/i.test(t) ? "☕" : /lights/i.test(t) ? "✨" : "🙂"; }
    else if (k === "tip" || k === "charm" || k === "fact" || k === "earn") { for (var i = 0; i < KW.length; i++) { if (KW[i][0].test(t)) { e = KW[i][1]; break; } } }
    if (!e) { var p = POOLS[k] || POOLS.charm; e = p[Math.floor(Math.random() * p.length)]; }
    return t + " " + e;
  }
  function L() { return T[lang] || T.en; }
  function S(k) { return (L().ui && L().ui[k]) || T.en.ui[k]; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function G(k) { return L()[k] || T.en[k]; }

  function loggedIn() { var a = document.getElementById("headerAuthArea"); return !!(a && a.children.length && !a.querySelector("[data-open-auth]")); }
  var HOME = {
    home: function () { return loggedIn() ? ["Welcome back, reviewer! Your dashboard keeps reservations and balance in one place."] : ["Hey there, reviewer! I'm Bellamy, your concierge. Tap me for jokes and fun."]; },
    "how-it-works": function () { return ["Three steps: apply, reserve, rate. That's the whole game."]; },
    opportunities: function () { return ["Each brief shows its reward up top. Tap View Opportunity for the details.", "Tap a card's bookmark to save it to your shortlist."]; },
    earnings: function () { return ["Slide it around! Only approved reports are paid, so it's a range, not a promise."]; },
    standards: function () { return ["Specific, honest observations get approved fastest. Name the room, the light, the material."]; },
    certification: function () { return ["Certification: one short application, verified in about ten minutes."]; },
    faq: function () { return ["Stuck? Tap a question and the answer opens right there."]; },
    cta: function () { return ["Ready when you are. The briefs will be here."]; }
  };
  var PAGES = {
    "dashboard.html": ["This is your home base. Reservations, reports and balance live here.", "Submit your report before your reserved date so the brief stays fair for everyone.", "Your balance grows only when a report is approved. Details win approvals."],
    "certification.html": ["You're close! One short application, one-time fee, and you're certified.", "After payment this page updates by itself. You can close it and come back."],
    "about.html": ["Curious who we are? Everything here is checked by people, not bots."],
    "contact.html": ["Got a question? A real person reads every message."],
    "terms.html": ["Legal stuff. Take your time, it's here so everyone knows the rules."],
    "privacy.html": ["Your details are handled with care. Questions? Use the Contact page."],
    "cookies.html": ["Just a small note about cookies. Nothing scary."],
    "404.html": ["Lost? Even I get lost in big hotels. Head back to the homepage.", "This page checked out early. The briefs are still open."]
  };

  /* ---------------- UI ---------------- */
  var css = ".srg{position:fixed;left:0;top:0;z-index:45;width:68px;height:76px;pointer-events:none;font-family:'DM Sans',system-ui,sans-serif;will-change:transform}" +
    ".srg.move{transition:transform 3.2s cubic-bezier(.45,.05,.25,1)}" +
    ".srg *{box-sizing:border-box}" +
    ".srg-bell{pointer-events:auto;touch-action:none;position:absolute;left:0;top:0;width:68px;height:76px;border:0;background:none;padding:0;cursor:grab;filter:drop-shadow(0 8px 10px rgba(20,32,26,.35));-webkit-tap-highlight-color:transparent}" +
    ".srg-bell:active{cursor:grabbing}.srg-bell:focus-visible{outline:2px solid #B08D57;outline-offset:3px;border-radius:14px}" +
    ".srg-bell svg{display:block;animation:srgBob 3.4s ease-in-out infinite}" +
    ".srg-bell .eye{transform-box:fill-box;transform-origin:center;animation:srgBlink 5s infinite}" +
    ".srg-bell .arm{transform-box:fill-box;transform-origin:10% 90%}" +
    ".srg.talk .srg-bell .arm{animation:srgWave .7s ease-in-out 3}" +
    ".srg-pop{pointer-events:auto;position:absolute;top:0;width:min(268px,calc(100vw - 100px));padding:13px 14px 13px;border-radius:20px;background:linear-gradient(160deg,#FFFAEC 0%,#F5E9CC 100%);color:#2A2218;border:1px solid #D9B982;box-shadow:0 0 0 3px rgba(217,185,130,.18),0 22px 44px -16px rgba(20,32,26,.55);font-family:'Playfair Display',Georgia,serif;font-size:14.5px;line-height:1.5;opacity:0;visibility:hidden;transform:scale(.92) translateY(6px);transition:opacity .25s,transform .35s cubic-bezier(.16,1,.3,1),visibility .25s}" +
    ".srg-pop:before{content:'';position:absolute;top:26px;width:14px;height:14px;background:#F9EFD6;border:1px solid #D9B982;transform:rotate(45deg)}" +
    ".srg.r .srg-pop:before{left:-8px;border-right:0;border-top:0}.srg.l .srg-pop:before{right:-8px;border-left:0;border-bottom:0}" +
    ".srg.r .srg-pop{left:78px;transform-origin:0 20%}.srg.l .srg-pop{right:78px;transform-origin:100% 20%}" +
    ".srg.open .srg-pop,.srg.talk .srg-pop{opacity:1;visibility:visible;transform:none}" +
    ".srg.tip .srg-pop{width:min(222px,calc(100vw - 100px));padding:11px 28px 11px 14px;font-size:14px}" +
".srg-head{display:flex;align-items:center;gap:6px;margin-bottom:6px}" +
    ".srg-name{font-family:'DM Sans',system-ui,sans-serif;font-size:10px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#8A6B3B;flex:1}.srg-name:before{content:'';display:inline-block;width:6px;height:6px;border-radius:99px;background:linear-gradient(145deg,#E6CB98,#A47F45);margin-right:6px;vertical-align:1px}" +
    ".srg.tip .srg-name,.srg.tip .srg-langs{display:none}.srg.tip .srg-head{position:absolute;top:3px;right:3px;margin:0}" +
    ".srg-langs{display:flex;gap:3px}.srg-langs button{border:1px solid #D9B982;background:rgba(255,255,255,.55);border-radius:99px;padding:1px 7px;font-size:10px;font-weight:700;color:#5A645C;cursor:pointer}" +
    ".srg-langs button.on{background:linear-gradient(180deg,#E3C78F,#B08D57);color:#14201A;border-color:transparent}" +
    ".srg-x{position:absolute;top:6px;right:6px;width:22px;height:22px;border:0;border-radius:99px;background:transparent;color:#7D6443;font-size:16px;line-height:1;cursor:pointer}.srg-x:hover{background:rgba(255,255,255,.7)}" +
    ".srg-head .srg-x{position:static;flex-shrink:0}" +
    ".srg-msg{display:block;margin:0 0 9px;word-wrap:break-word;font-style:italic}.srg-msg.q{font-style:normal;font-weight:600;color:#1B2A22}.srg-msg.a{color:#8A5A1E;font-weight:600;font-style:italic;padding-left:10px;border-left:2px solid #D9B982}" +
    ".srg.tip .srg-msg{margin:0}" +
    ".srg-opts{display:flex;flex-wrap:wrap;gap:6px}.srg.tip .srg-opts{display:none}" +
    ".srg-opt{border:1px solid #D9B982;background:rgba(255,255,255,.6);border-radius:99px;padding:7px 12px;font-size:12px;font-weight:600;color:#2A2218;cursor:pointer;font-family:'DM Sans',system-ui,sans-serif;transition:background .2s,border-color .2s,transform .2s;text-align:left}" +
    ".srg-opt:hover{border-color:#B08D57;background:#fff;transform:translateY(-1px)}" +
    ".srg-opt.pri{background:linear-gradient(180deg,#E3C78F,#B08D57);color:#14201A;border-color:transparent;font-weight:700}" +
    ".srg-opt.ghost{color:#7D6443;background:transparent}" +
    ".srg-off{display:none;margin-top:8px;padding:0;border:0;background:none;color:#8A6B3B;font-family:'DM Sans',system-ui,sans-serif;font-size:11px;text-decoration:underline;cursor:pointer;font-family:inherit}.srg.open .srg-off{display:block}" +
    "@keyframes srgBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}" +
    "@keyframes srgBlink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}" +
    "@keyframes srgWave{0%,100%{transform:rotate(0)}50%{transform:rotate(-28deg)}}" +
    "@media (prefers-reduced-motion:reduce){.srg.move{transition:none}.srg-bell svg,.srg-bell .eye,.srg.talk .srg-bell .arm{animation:none}.srg-pop{transition:none}}" +
    ".srn .srg-pop{background:linear-gradient(160deg,#F6FBF4,#E2F0E1);border-color:#9DBF9D;box-shadow:0 0 0 3px rgba(157,191,157,.2),0 22px 44px -16px rgba(20,32,26,.5);font-size:13.5px}.srn .srg-pop:before{background:#EEF7EC;border-color:#9DBF9D}.srn .srg-name{color:#2E6B4A}.srn .srg-name:before{background:linear-gradient(145deg,#E25A64,#B3202A)}.srn .srg-msg{margin:0;color:#1F3A2C}.srn .srg-bell{cursor:pointer}.srn.tip .srg-head{position:static;margin-bottom:3px}.srn.tip .srg-name{display:block}" +
    ".srg-bell .bhat{display:none;transform-origin:34px 30px}.srg.hat .srg-bell .bhat{display:block;animation:srgPop .5s cubic-bezier(.16,1,.3,1)}" +
    ".srn .zzz{display:none;position:absolute;left:44px;top:-8px;font:700 13px 'DM Sans',system-ui,sans-serif;color:#2E6B4A;letter-spacing:.05em;animation:srgZ 2.6s ease-in-out infinite;pointer-events:none}.srn.sleep .zzz{display:block}.srn.sleep .srg-bell svg{animation-duration:6s}" +
    ".srn.hop .srg-bell svg{animation:srgHop .7s ease-out 2}" +
    "@keyframes srgPop{0%{transform:translateY(-14px) scale(.6);opacity:0}100%{transform:none;opacity:1}}@keyframes srgHop{0%,100%{transform:translateY(0)}40%{transform:translateY(-16px)}}@keyframes srgZ{0%{opacity:0;transform:translate(0,6px)}30%{opacity:1}100%{opacity:0;transform:translate(8px,-10px)}}" +
    "@media (prefers-reduced-motion:reduce){.srn .zzz,.srn.hop .srg-bell svg,.srg.hat .srg-bell .bhat{animation:none}}" +
    "@media print{.srg{display:none}}";
  var svg = '<svg viewBox="0 0 68 76" width="68" height="76" aria-hidden="true">' +
    '<ellipse cx="34" cy="71" rx="20" ry="3.5" fill="rgba(20,32,26,.25)"/><rect x="12" y="60" width="44" height="8" rx="4" fill="#7D6443"/>' +
    '<path d="M10 60c0-17 10-30 24-30s24 13 24 30z" fill="url(#srgG)" stroke="#8A6B3B" stroke-width="1.5"/>' +
    '<path d="M18 52c1-9 6-16 13-19" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round" fill="none"/>' +
    '<rect x="29" y="22" width="10" height="9" rx="3" fill="#B08D57"/><circle cx="34" cy="20" r="4" fill="#E6CB98" stroke="#8A6B3B"/>' +
    '<path d="M22 31c1-7 6-11 12-11s11 4 12 11z" fill="#16281F"/><rect x="21" y="29" width="26" height="4" rx="2" fill="#1F4A3A"/><circle cx="34" cy="26" r="2" fill="#E6CB98"/>' +
    '<g class="eye"><ellipse cx="27" cy="46" rx="3.2" ry="4.2" fill="#14201A"/><circle cx="28" cy="44.5" r="1.1" fill="#fff"/></g><g class="eye"><ellipse cx="41" cy="46" rx="3.2" ry="4.2" fill="#14201A"/><circle cx="42" cy="44.5" r="1.1" fill="#fff"/></g>' +
    '<circle cx="22" cy="52" r="3" fill="#E9A58F" opacity=".6"/><circle cx="46" cy="52" r="3" fill="#E9A58F" opacity=".6"/><path d="M29 53c2 3 8 3 10 0" stroke="#14201A" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
    '<g class="arm"><path d="M57 50c5-2 8-7 7-12" stroke="#8A6B3B" stroke-width="3.2" stroke-linecap="round" fill="none"/><circle cx="64" cy="37" r="3.6" fill="#fff" stroke="#E2DAC8"/></g>' +
    '<g class="bhat"><path d="M19 31c1-13 9-21 19-19 6 1 11 6 11 19z" fill="#C4202C"/><rect x="17" y="28" width="34" height="7" rx="3.5" fill="#fff"/><path d="M40 11c4-3 8-1 9 3" stroke="#C4202C" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="49" cy="15" r="4.4" fill="#fff"/></g>' +
    '<defs><linearGradient id="srgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EBD3A2"/><stop offset="1" stop-color="#B08D57"/></linearGradient></defs></svg>';

  var root, pop, headEl, msgBox, optsBox, offBtn, langBox;
  var BW = 68, BH = 76, pos = { x: 10, y: 0 }, section = "home", started = false;
  var tipT, hideT, wanderT, busy = false, qa = {}, seenSec = {}, tipIdx = 0, jokeI = -1, factI = -1;

  function vw() { return window.innerWidth; } function vh() { return window.innerHeight; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function place(x, y, animate) {
    pos.x = clamp(x, 6, vw() - BW - 6); pos.y = clamp(y, 74, vh() - BH - 10);
    root.classList[animate && !reduce ? "add" : "remove"]("move");
    root.style.transform = "translate(" + pos.x + "px," + pos.y + "px)";
    root.classList[pos.x + BW / 2 < vw() / 2 ? "add" : "remove"]("r"); root.classList[pos.x + BW / 2 < vw() / 2 ? "remove" : "add"]("l");
    fitPop();
  }
  function fitPop() {
    if (!pop) return;
    var h = pop.offsetHeight, top = 0;
    if (pos.y + h > vh() - 8) top = (vh() - 8) - (pos.y + h);
    if (pos.y + top < 70) top = 70 - pos.y;
    pop.style.top = top + "px";
  }
  function wander() {
    clearTimeout(wanderT);
    wanderT = setTimeout(function () {
      if (!busy && !root.classList.contains("open") && !document.hidden) {
        var left = Math.random() < .5, x = left ? 8 : vw() - BW - 8, y = 90 + Math.random() * Math.max(40, vh() - 220);
        place(x, y, true); if (nroot) setTimeout(function () { nPlace(true); }, 400);
      }
      wander();
    }, 16000 + Math.random() * 9000);
  }
  function modalOpen() { return !!document.querySelector(".modal-backdrop.is-open, [role=dialog].is-open, #authModal.is-open") || document.body.style.overflow === "hidden"; }

  function setHead(show) { langBox.innerHTML = ["en", "sw", "fr"].map(function (c) { return '<button type="button" data-l="' + c + '" class="' + (c === lang ? "on" : "") + '">' + c.toUpperCase() + "</button>"; }).join(""); }
  function show(lines, opts, mode) {
    if (!root) return;
    root.classList.remove("tip", "open", "talk"); root.classList.add(mode === "tip" ? "tip" : "open"); if (mode === "tip") root.classList.add("talk");
    msgBox.innerHTML = ""; lines.forEach(function (l) { var s = document.createElement("span"); s.className = "srg-msg" + (l.cls ? " " + l.cls : ""); var tx = l.t || l; if (l.cls === "q" && !EMOJI_RE.test(tx)) tx += " 🤔"; else if (l.cls === "a" && !EMOJI_RE.test(tx)) tx += " 😂"; else if (l.k) tx = emo(tx, l.k); s.textContent = tx; msgBox.appendChild(s); });
    optsBox.innerHTML = "";
    (opts || []).forEach(function (o) { var b = document.createElement("button"); b.type = "button"; b.className = "srg-opt" + (o.cls ? " " + o.cls : ""); b.textContent = o.l; b.addEventListener("click", function (e) { e.stopPropagation(); o.f(); }); optsBox.appendChild(b); });
    setHead(); requestAnimationFrame(fitPop); fitPop();
  }
  function close() { busy = false; clearTimeout(hideT); if (!root) return; root.classList.remove("open", "talk", "tip"); }

  /* ---- flows ---- */
  function ctas() {
    var o = [{ l: S("briefs"), cls: "pri", f: function () { go("#opportunities", "/#opportunities"); } }];
    if (!(path === "dashboard.html")) o.push({ l: S("cert"), f: function () { location.href = "/certification"; } });
    return o;
  }
  function go(hash, url) { close(); if (path === "index.html" || path === "") { var el = document.querySelector(hash); if (el) el.scrollIntoView({ behavior: "smooth" }); } else location.href = url; }
  function menu(first) {
    busy = true; clearTimeout(tipT); scriptId++; tipBusy = false;
    var o = QA_KEYS.map(function (k) { return { l: QA[k][0], f: function () { ask(k); } }; });
    o.push({ l: "😄 Something fun", cls: "ghost", f: funMenu });
    show([{ t: first ? "Hi! What would you like to know?" : "What would you like to know?" }], o);
  }
  var QA_KEYS = ["start", "fee", "refer", "paid", "help"];
  var QA = {
    start: ["How do I start earning?", "Create an account, pay the one-time certificate fee, and your certificate is issued automatically. Then reserve a brief, write your report, and earn when it's approved. 💰", function () { go("#opportunities", "/#opportunities"); }, "See briefs"],
    fee: ["What does the fee cover?", "It covers the production of your personalized certificate, with your name and a unique ID. It's paid once.", null],
    refer: ["How do referrals work?", "Everyone gets a personal link in their dashboard. You earn 50% of the certificate fee when someone you invite pays, 20% for their invites, and 10% for the next level. 🤝", function () { location.href = "dashboard.html#referrals"; }, "Open my link"],
    paid: ["When do I get paid?", "Rewards are credited to your balance once your report is approved. Withdraw from the Payouts page when you reach the minimum.", function () { location.href = "dashboard.html#payouts"; }, "Go to payouts"],
    help: ["I need help", "Tell our team what's wrong and we'll reply by email.", function () { location.href = "/dashboard#support"; }, "Contact support"]
  };
  function ask(k) {
    var q = QA[k], o = []; if (q[2]) o.push({ l: q[3], cls: "pri", f: q[2] });
    o.push({ l: S("back"), cls: "ghost", f: function () { menu(false); } });
    show([{ t: q[1] }], o);
  }
  function funMenu() {
    var o = [{ l: S("joke"), f: jokeMenu }, { l: S("roast"), f: roastMenu }];
    if (lang === "en") o.push({ l: S("quiz"), f: quiz1 });
    o.push({ l: S("fact"), f: fact }, { l: S("back"), cls: "ghost", f: function () { menu(false); } });
    show([{ t: "Pick your poison. 😏" }], o);
  }
  function more(label, fn) { return [{ l: label, f: fn }, { l: S("back"), cls: "ghost", f: function () { menu(false); } }]; }
  function jokeMenu() {
    if (lang !== "en") return joke();
    var cats = T.en.jokeCats, o = Object.keys(cats).map(function (k) { return { l: cats[k][0], f: function () { joke(k); } }; });
    o.push({ l: S("surprise"), cls: "pri", f: function () { joke(); } }, { l: S("back"), cls: "ghost", f: function () { menu(false); } });
    show([{ t: S("jokeType") }], o);
  }
  function jokePool(cat) {
    if (lang === "en") { var c = T.en.jokeCats; if (cat && c[cat]) return c[cat][1]; var all = []; Object.keys(c).forEach(function (k) { all = all.concat(c[k][1]); }); return all; }
    return G("jokes");
  }
  function joke(cat) {
    var a = jokePool(cat), i; do { i = Math.floor(Math.random() * a.length); } while (a.length > 1 && i === jokeI); jokeI = i;
    var j = a[i]; show([{ t: j[0], cls: "q" }], []);
    var again = [{ l: S("another"), f: function () { joke(cat); } }];
    if (lang === "en") again.push({ l: S("otherType"), f: jokeMenu });
    again.push({ l: S("back"), cls: "ghost", f: function () { menu(false); } });
    setTimeout(function () { if (!root.classList.contains("open")) return; show([{ t: j[0], cls: "q" }, { t: j[1], cls: "a" }], again); }, 1700);
  }
  function roastMenu() {
    show([{ t: S("pickRoast") }], [{ l: S("rb"), f: function () { roast("roastB"); } }, { l: S("rt"), f: function () { roast("roastT"); } }, { l: S("rp"), f: function () { roast("roastP"); } }, { l: S("back"), cls: "ghost", f: function () { menu(false); } }]);
  }
  function roast(k) {
    show([{ t: pick(G(k)), k: "roast" }], [{ l: S("again"), f: function () { roast(k); } }, { l: S("nice"), f: nice }, { l: S("back"), cls: "ghost", f: function () { menu(false); } }]);
  }
  function nice() { show([{ t: G("nicer"), k: "charm" }], ctas().concat([{ l: S("back"), cls: "ghost", f: function () { menu(false); } }])); }
  function fact() {
    var a = G("facts"), i; do { i = Math.floor(Math.random() * a.length); } while (a.length > 1 && i === factI); factI = i;
    show([{ t: a[i], k: "fact" }], more(S("another"), fact));
  }
  function earn() { show([{ t: G("earn"), k: "earn" }], ctas().concat([{ l: S("back"), cls: "ghost", f: function () { menu(false); } }])); }
  function quiz1() {
    show([{ t: T.en.ui.q1, cls: "q" }], T.en.q1.map(function (p) { return { l: p[0], f: function () { qa.p = p[1]; quiz2(); } }; }));
  }
  function quiz2() {
    show([{ t: T.en.ui.q2, cls: "q" }], T.en.q2.map(function (p) { return { l: p[0], f: function () { qa.s = p[1]; result(); } }; }));
  }
  function result() {
    var per = T.en.persona[qa.p];
    show([{ t: "You are: " + per[0], cls: "q" }, { t: per[1] }, { t: T.en.style[qa.s], cls: "a" }], ctas().concat([{ l: S("again"), cls: "ghost", f: quiz1 }, { l: S("back"), cls: "ghost", f: function () { menu(false); } }]));
  }

  /* ---- idle tips (short, out of the way) ---- */
  function tips() {
    if (lang !== "en") return G("idle");
    var a = (path === "index.html" || path === "") ? (HOME[section] || HOME.home)() : (PAGES[path] || []);
    return a.concat(T.en.idle);
  }
  var recent = [], tipBusy = false;
  var CHARM = ["You have the look of someone with five-star taste.", "Fun fact: you are my favourite reviewer today. Don't tell the others.", "Hydration check, reviewer. Even five-star guests need water.", "Good eye, good patience, good hair. Probably. I can't see hair, I'm a bell.", "If this page had a loyalty program, you'd be platinum.", "I rang for good vibes. You showed up. Perfect timing.", "May your pillows be fluffy and your Wi-Fi be fast.", "Every great review starts with one honest look. You've got that.", "I'd upgrade you to a suite if I could. I only have a bell.", "You scroll with such confidence. I admire it."];
  var FEST = ["Merry Christmas, reviewer! May your pillows be fluffy and your Wi-Fi fast.", "Festive season! The perfect time to rate a lobby with a twenty-foot tree.", "Tis the season of buffets. Reviewers, pace yourselves.", "Happy holidays! Even the hotels are in a good mood."];
  function speak(lines, hold, then) {
    if (!root) return;
    show(lines, [], "tip"); root.classList.add("talk");
    clearTimeout(hideT); hideT = setTimeout(function () { if (!root.classList.contains("open")) close(); if (then) then(); }, hold);
  }
  function freshPick(kind, arr) {
    var i, tries = 0; do { i = Math.floor(Math.random() * arr.length); tries++; } while (recent.indexOf(kind + i) > -1 && tries < 12);
    recent.push(kind + i); if (recent.length > 24) recent.shift(); return arr[i];
  }
  function allJokes() { return jokePool(); }
  function banter() {
    if (!root || document.hidden || busy || root.classList.contains("open") || modalOpen() || tipBusy) { sched(5000); return; }
    var r = Math.random(), en = lang === "en";
    if (noel && en && r < .3) { return Math.random() < .35 ? advice() : duo(); }
    if (r < .38) { /* joke */
      var j = freshPick("j", allJokes()); tipBusy = true;
      speak([{ t: j[0], cls: "q" }], 2300);
      setTimeout(function () { if (!root || root.classList.contains("open")) { tipBusy = false; return; } speak([{ t: j[0], cls: "q" }, { t: j[1], cls: "a" }], 5200, function () { tipBusy = false; }); }, 2300);
    } else if (r < .66) { /* roast */
      var k = ["roastB", "roastT", "roastP"][Math.floor(Math.random() * 3)]; var rr = freshPick(k, G(k));
      speak([{ t: rr, k: "roast" }], Math.max(5200, rr.length * 70));
    } else if (r < .84 && en) { /* charm / festive */
      var pool = festive() && Math.random() < .5 ? FEST : CHARM; var c = freshPick("c", pool);
      speak([{ t: c, k: "charm" }], Math.max(5200, c.length * 68));
    } else { /* section / page tip */
      var a = tips(); if (a.length) { var m = a[tipIdx++ % a.length]; speak([{ t: m, k: "tip" }], Math.max(5200, m.length * 66)); }
    }
    sched(13000 + Math.random() * 9000);
  }
  function tip() { banter(); }
  function greet() {
    var g = lang === "sw" ? "Habari, mkaguzi! Mimi ni Bellamy, mhudumu wako. Nibonyeze!" : lang === "fr" ? "Bonjour, testeur ! Moi, c'est Bellamy. Touchez-moi !" : (festive() ? "Merry Christmas, reviewer! I'm Bellamy, your concierge. Tap me, or just stay and I'll entertain you." : "Hey there, reviewer! I'm Bellamy, your concierge. Tap me, or just stay and I'll entertain you.");
    speak([{ t: g, k: "greet" }], 6500);
    sched(9000);
  }
  function sched(ms) { clearTimeout(tipT); /* quiet mode: the bells only talk when tapped */ }

  /* ---- sleep / wake ---- */
  function nap() {
    try { localStorage.setItem(NAPKEY, String(Date.now() + 24 * 3600 * 1000)); } catch (e) {}
    [tipT, wanderT, hideT, nWander].forEach(clearTimeout);
    if (root) root.remove(); if (nroot) nroot.remove(); root = null; nroot = null; noel = false;
    wakeBtn();
  }
  function wakeBtn() {
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Wake Bellamy");
    b.title = "Wake Bellamy";
    b.style.cssText = "position:fixed;z-index:45;left:max(10px,env(safe-area-inset-left,0px));bottom:max(10px,env(safe-area-inset-bottom,0px));width:44px;height:44px;border-radius:99px;border:1px solid #D9B982;background:linear-gradient(145deg,#FFFAEC,#F0DFB8);box-shadow:0 10px 22px -10px rgba(20,32,26,.5);cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#7D6443;font-family:'DM Sans',system-ui,sans-serif;padding:0";
    b.innerHTML = '<svg viewBox="0 0 68 76" width="26" height="29" aria-hidden="true"><path d="M10 60c0-17 10-30 24-30s24 13 24 30z" fill="#B08D57"/><rect x="12" y="60" width="44" height="8" rx="4" fill="#7D6443"/><circle cx="34" cy="22" r="5" fill="#E6CB98"/><text x="46" y="26" font-size="16" fill="#7D6443" font-family="sans-serif" font-weight="700">z</text></svg>';
    b.addEventListener("click", function () { try { localStorage.removeItem(NAPKEY); } catch (e) {} b.remove(); start(); });
    document.body.appendChild(b);
  }

  /* ---- festive friend: Noel ---- */
  var nroot, nmsg, npop, noel = false, nWander, nHide, scriptId = 0;
  function NG() {
    var li = loggedIn();
    if (path === "index.html" || path === "") return li ? ["1️⃣ Open your dashboard. 🏠", "2️⃣ Reserve a brief you like. 📋", "3️⃣ Submit before your reserved date. ⭐"] : ["1️⃣ Tap Register and finish the short application. 📝", "2️⃣ Browse the briefs and reserve one you like. 📋", "3️⃣ Rate, write your review, get paid once it's approved. ⭐"];
    if (path === "dashboard.html") return ["1️⃣ Check your reservations. 📋", "2️⃣ Submit before the reserved date. ⏰", "3️⃣ Watch your balance after approval. 💰"];
    if (path === "certification.html") return ["1️⃣ Fill in the short application. 📝", "2️⃣ Pay the one-time certificate fee. 💳", "3️⃣ We verify it in about ten minutes. ⏱️"];
    if (path === "contact.html") return ["1️⃣ Give us your account email. 📧", "2️⃣ Describe your question. 💬", "3️⃣ A real person replies. 🙂"];
    if (path === "404.html") return ["1️⃣ Don't panic. 🙂", "2️⃣ Use the menu or go home. 🏠", "3️⃣ The briefs are waiting. 📋"];
    return ["1️⃣ Read at your own pace. 📖", "2️⃣ Questions? Use the Contact page. 💬", "3️⃣ Then head back to the briefs. 📋"];
  }
  function play(steps, done) {
    var id = ++scriptId, i = 0; tipBusy = true;
    (function next() {
      if (id !== scriptId || !root) return;
      if (i >= steps.length) { tipBusy = false; if (done) done(); return; }
      var st = steps[i++], hold = st.hold || 3200; if (typeof st.t === "function") st = { who: st.who, t: st.t(), hold: st.hold, fn: st.fn, k: st.k };
      if (st.fn) st.fn();
      if (st.who === "b") speak([{ t: st.t, k: st.k || "tease" }], hold); else if (st.who === "n") nSay(st.t, hold);
      setTimeout(next, hold + 380);
    })();
  }
  function wakeNoel() { if (!nroot) return; nroot.classList.remove("sleep"); nroot.classList.add("hop"); setTimeout(function () { if (nroot) nroot.classList.remove("hop"); }, 1500); }
  function hatOn() { if (!root) return; root.classList.add("hat"); try { sessionStorage.setItem("sr_bhat", "1"); } catch (e) {} }
  function opening() {
    var first = true; try { first = sessionStorage.getItem("sr_guide_seen") !== "1"; sessionStorage.setItem("sr_guide_seen", "1"); } catch (e) {}
    if (!first) return;
    var h = lang === "en" ? "We're here to guide you. Tap us to ask anything. 🔔" : "Tap me! 🔔";
    setTimeout(function () { if (root && !busy && !root.classList.contains("open") && !modalOpen()) speak([{ t: h, k: "greet" }], 4800); }, 2500);
  }
  function advice() {
    var g = NG(); tipBusy = true;
    play([{ who: "b", t: "Noel, any advice for this page? 🤔", hold: 3000 }, { who: "n", t: g[Math.floor(Math.random() * g.length)], hold: 3600 }, { who: "b", t: pick(["Wise as ever. Hardly speaks, always right. 😌", "See? Quiet people give the best directions. 👏", "Noel, that was a lot of words. Take a nap. 😴"]), hold: 3200 }], function () { sched(14000 + Math.random() * 8000); });
  }
  function festive() { var d = new Date(), m = d.getMonth(), day = d.getDate(); return (m === 11) || (m === 0 && day <= 6) || /[?&]noel=1/.test(location.search); }
  var NSVG = '<svg viewBox="0 0 68 76" width="68" height="76" aria-hidden="true"><ellipse cx="34" cy="71" rx="20" ry="3.5" fill="rgba(20,32,26,.25)"/><rect x="12" y="60" width="44" height="8" rx="4" fill="#6E7A82"/>' +
    '<path d="M10 60c0-17 10-30 24-30s24 13 24 30z" fill="url(#srnG)" stroke="#6E7A82" stroke-width="1.5"/><path d="M18 52c1-9 6-16 13-19" stroke="rgba(255,255,255,.75)" stroke-width="3" stroke-linecap="round" fill="none"/>' +
    '<path d="M12 55c14 6 30 6 44 0l1 6c-15 6-31 6-46 0z" fill="#B3202A"/><path d="M21 59v6M29 60v6M37 60v6M45 59v6" stroke="#fff" stroke-width="1.6"/><path d="M50 60l5 10 4-1-3-11z" fill="#B3202A"/>' +
    '<path d="M21 31c1-12 8-20 17-18 6 1 10 6 10 18z" fill="#C4202C"/><rect x="19" y="28" width="30" height="7" rx="3.5" fill="#fff"/><path d="M38 13c4-3 8-1 9 2" stroke="#C4202C" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="47" cy="16" r="4.2" fill="#fff"/>' +
    '<g class="eye"><path d="M22 46q4-3.6 8 0" stroke="#14201A" stroke-width="2.2" stroke-linecap="round" fill="none"/></g><g class="eye"><path d="M38 46q4-3.6 8 0" stroke="#14201A" stroke-width="2.2" stroke-linecap="round" fill="none"/></g>' +
    '<circle cx="22" cy="51" r="3" fill="#E9A58F" opacity=".55"/><circle cx="46" cy="51" r="3" fill="#E9A58F" opacity=".55"/><path d="M30 52q4 2.5 8 0" stroke="#14201A" stroke-width="1.7" stroke-linecap="round" fill="none"/>' +
    '<defs><linearGradient id="srnG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F1F4F5"/><stop offset="1" stop-color="#A9B4BA"/></linearGradient></defs></svg>';
  var NSOLO = ["Merry Christmas.", "...", "Hm.", "Be quiet, Bellamy.", "Peace on earth. And quiet.", "Hot cocoa, anyone?", "I'm just here for the lights.", "Noted."];
  var SCENES = [
    ["Noel, buddy, nice hat. Did the tree lose it?", "Be quiet, Bellamy."],
    ["Noel hasn't said a word in nine minutes. Impressive. Terrifying.", "Peaceful."],
    ["Noel, say something festive!", "...Ho."],
    ["Noel looks so calm. Is that wisdom or is he buffering?", "Buffering."],
    ["Noel, ring-ring. Ring-ring. Ring-ring.", "I can hear you. Everyone can."],
    ["I got the good spot. Noel got a hat. Fair trade.", "I like the hat."],
    ["Noel, what's your hobby?", "Silence. You should try it.", "He spoke! Mark the date!"],
    ["Noel is basically a decoration.", "A well-dressed one."],
    ["Fun fact: Noel's favourite carol is 'Silent Night'. Shocker.", "It's a good one."],
    ["Noel. Nooooel. Say my name.", "Bellamy.", "Aw. He likes me."],
    ["Everyone, Noel has a scarf and no opinions. Goals.", "Correct."],
    ["Noel, tell them about your day.", "Quiet."],
    ["Reviewers, ask Noel anything. Anything at all!", "Please don't."],
    ["I rang my bell for peace. Noel's the peace. He's just also rude.", "Not rude. Resting."]
  ];
  function nPlace(animate) {
    if (!nroot) return;
    var bl = pos.x + BW / 2 < vw() / 2, x = bl ? vw() - BW - 8 : 8;
    var y = pos.y > vh() / 2 ? 100 + Math.random() * Math.max(30, vh() / 3) : Math.max(120, vh() * .55 + Math.random() * Math.max(10, vh() * .25 - 80));
    y = clamp(y, 84, vh() - BH - 12); nPos.x = x; nPos.y = y;
    nroot.classList[animate && !reduce ? "add" : "remove"]("move");
    nroot.style.transform = "translate(" + x + "px," + y + "px)";
    nroot.classList[x + BW / 2 < vw() / 2 ? "add" : "remove"]("r"); nroot.classList[x + BW / 2 < vw() / 2 ? "remove" : "add"]("l");
    var h = npop.offsetHeight, top = 0; if (y + h > vh() - 8) top = (vh() - 8) - (y + h); npop.style.top = top + "px";
  }
  var nPos = { x: 0, y: 0 };
  function nSay(t, hold) {
    if (!nroot) return; nmsg.textContent = emo(t, "noel"); nroot.classList.add("talk");
    var h = npop.offsetHeight, top = 0; if (nPos.y + h > vh() - 8) top = (vh() - 8) - (nPos.y + h); npop.style.top = top + "px";
    clearTimeout(nHide); nHide = setTimeout(function () { if (nroot) nroot.classList.remove("talk"); }, hold || 3200);
  }
  function duo() {
    var sc = freshPick("s", SCENES); tipBusy = true; nPlace(false);
    speak([{ t: sc[0], k: "tease" }], 3500, function () {
      setTimeout(function () {
        nSay(sc[1], 3000);
        if (sc[2]) setTimeout(function () { speak([{ t: sc[2], k: "tease" }], 3000, function () { tipBusy = false; }); }, 3300); else tipBusy = false;
      }, 250);
    });
    sched(15000 + Math.random() * 9000);
  }
  function buildNoel() {
    nroot = document.createElement("div"); nroot.className = "srg srn r sleep"; nroot.setAttribute("role", "complementary"); nroot.setAttribute("aria-label", "Noel, the quiet festive bell");
    nroot.innerHTML = '<span class="zzz" aria-hidden="true">Zzz</span><button type="button" class="srg-bell" aria-label="Noel, the quiet festive bell. Tap">' + NSVG + '</button><div class="srg-pop"><div class="srg-head"><span class="srg-name">Noel</span></div><span class="srg-msg"></span></div>';
    noel = true; document.body.appendChild(nroot); npop = nroot.querySelector(".srg-pop"); nmsg = nroot.querySelector(".srg-msg");
    nroot.classList.add("tip");
    nroot.querySelector(".srg-bell").addEventListener("click", function () {
      nSay(pick(NSOLO), 2600);
      if (Math.random() < .45 && root && !root.classList.contains("open")) setTimeout(function () { speak([{ k: "tease", t: pick(["Did Noel just talk? Someone write that down.", "Noel speaks! The tree must be listening.", "He said it with such confidence, too.", "Noel, you're glowing. It's the scarf."]) }], 3800); }, 2900);
    });
    nPlace(false);
    nroot.style.opacity = "0"; setTimeout(function () { if (nroot) { nroot.style.transition = "opacity .6s"; nroot.style.opacity = "1"; } }, 60);
    (function nw() { nWander = setTimeout(function () { if (nroot && !document.hidden) nPlace(true); nw(); }, 60000 + Math.random() * 30000); })();
  }

  /* ---- build ---- */
  function build() {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    root = document.createElement("div"); root.className = "srg r"; root.setAttribute("role", "complementary"); root.setAttribute("aria-label", "StayReview guide");
    root.innerHTML = '<button type="button" class="srg-bell" aria-label="Bellamy, your guide. Tap to chat, drag to move">' + svg + '</button>' +
      '<div class="srg-pop" aria-live="polite"><div class="srg-head"><span class="srg-name">Bellamy</span><span class="srg-langs"></span><button type="button" class="srg-x" aria-label="Close">×</button></div><div class="srg-body"></div><div class="srg-opts"></div><button type="button" class="srg-off"></button></div>';
    document.body.appendChild(root);
    pop = root.querySelector(".srg-pop"); msgBox = root.querySelector(".srg-body"); optsBox = root.querySelector(".srg-opts"); langBox = root.querySelector(".srg-langs"); offBtn = root.querySelector(".srg-off");
    offBtn.textContent = S("off");
    root.querySelector(".srg-x").addEventListener("click", function (e) { e.stopPropagation(); close(); sched(40000); });
    offBtn.addEventListener("click", nap);
    langBox.addEventListener("click", function (e) { var b = e.target.closest("button[data-l]"); if (!b) return; e.stopPropagation(); lang = b.getAttribute("data-l"); try { localStorage.setItem(LKEY, lang); } catch (x) {} offBtn.textContent = S("off"); menu(true); });
    /* drag or tap */
    var bell = root.querySelector(".srg-bell"), sx, sy, ox, oy, drag = false, down = false;
    bell.addEventListener("pointerdown", function (e) { down = true; drag = false; sx = e.clientX; sy = e.clientY; ox = pos.x; oy = pos.y; bell.setPointerCapture(e.pointerId); root.classList.remove("move"); });
    bell.addEventListener("pointermove", function (e) { if (!down) return; var dx = e.clientX - sx, dy = e.clientY - sy; if (!drag && Math.abs(dx) + Math.abs(dy) > 7) drag = true; if (drag) place(ox + dx, oy + dy, false); });
    bell.addEventListener("pointerup", function (e) { down = false; if (!drag) { if (root.classList.contains("open")) close(); else menu(true); } });
    document.addEventListener("click", function (e) { if (root && root.classList.contains("open") && !root.contains(e.target)) { close(); sched(40000); } });
    window.addEventListener("resize", function () { if (root) place(pos.x, pos.y, false); });
    pos.y = Math.max(110, vh() - 190); pos.x = 10; place(pos.x, pos.y, false);
    watch();
  }
  function watch() {
    if (!("IntersectionObserver" in window) || (path !== "index.html" && path !== "")) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio > .35 && section !== e.target.id) { section = e.target.id;  } }); }, { threshold: [.35, .6] });
    ["home", "how-it-works", "opportunities", "earnings", "standards", "certification", "faq", "cta"].forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }
  function start() {
    build(); wander();
    if (festive() && lang === "en") setTimeout(function () { if (root) buildNoel(); }, 250);
    setTimeout(function () { started = true; opening(); }, 380);
  }
  function boot() { if (napping()) wakeBtn(); else start(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
