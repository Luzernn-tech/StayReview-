/* StayReview — Reviewer Certification flow (uses core.js). */
(function () {
  "use strict";
  const { Api, Payments, CERT_CONFIG, priceText } = window.SR;

  /* =====================================================================
     TEST CONTENT
     BACKEND: grade the test on the server and never ship answers to the browser.
  ====================================================================== */
  const BACKGROUNDS = ["Hospitality professional", "Interior design or architecture", "Travel and tourism", "Quality assurance, UX or research", "Frequent traveller / independent reviewer"];
  const YEARS = ["Under 1 year", "1–2 years", "3–5 years", "6–10 years", "10+ years"];
  /* Question bank. Each test draws 2 questions from each of the 5 topics (10 in total), different for every attempt.
     Every question has exactly one correct option (a) and three wrong ones (w). Option order is shuffled on screen. */
  const TEST_SIZE = 10, PER_TOPIC = 2;
  const BANK = {
    observation: [
      { q: "Which lobby-lighting observation is most useful in a StayReview report?",
        a: "Warm downlights over the seating area, but glare on the marble near reception at about 4 pm.",
        w: ["The lobby looks lovely and welcoming, and the whole atmosphere felt very pleasant to me.", "I liked the lighting a lot and would happily stay at this hotel again.", "Other hotels in the city have better lighting than this one does."] },
      { q: "Which entry best describes a room’s noise level?",
        a: "Lift chimes and corridor voices were audible with the door closed at 22:30; street noise was not.",
        w: ["It was noisy at times, especially in the evening, which was disappointing for a hotel like this.", "I slept badly that night, so the hotel is probably loud and unsuited to light sleepers.", "Most guests say the rooms are quiet, so the noise level is probably acceptable here."] },
      { q: "Which entry best describes a bathroom’s condition?",
        a: "Dark grout at the shower base and one cracked tile; taps free of limescale. Checked at 15:10.",
        w: ["Clean and nice overall, with everything working properly and no problems worth mentioning.", "The bathroom was okay for the price, though it could probably be improved a little.", "It looked like it could use an update and felt a bit dated compared with the lobby."] },
      { q: "A report must separate what you observed from what you inferred. Which statement is an inference?",
        a: "The pool seems understaffed because no attendant was in sight.",
        w: ["The pool deck had six loungers, two of them with torn cushions on the back row.", "The towel stack at the pool was empty when I walked past at 14:00 on the first day.", "A sign beside the pool entrance said the pool closes at 20:00 every evening."] },
      { q: "You are rating breakfast. Which detail is most useful to the hotel and to readers?",
        a: "The coffee machine was out of milk at 09:40; staff refilled it after about five minutes.",
        w: ["Delicious variety of hot and cold dishes, and the whole spread looked really appetising.", "It was better than the breakfast at the hotel across the road, which I tried last year.", "Good value overall for what is offered, and I would recommend it to most travellers."] },
      { q: "Which wording keeps a finding neutral and factual?",
        a: "Nobody greeted me for about two minutes while I stood at the desk.",
        w: ["Reception is a joke and the whole check-in process was honestly embarrassing for them.", "The staff were completely useless and clearly did not care about any of the guests.", "Terrible service overall, so I would tell everyone to avoid staying at this place."] },
      { q: "Staff were curt at check-in but very helpful later. How should you report it?",
        a: "Record both, with time, context and outcome, and no personal attacks.",
        w: ["Mention only the curt moment, since problems matter more than praise in a review.", "Mention only the helpful moment, because it was the last impression you had of the hotel.", "Leave staff out of the report entirely, because staff behaviour is not a fact."] },
      { q: "The rubric asks you to time the concierge’s acknowledgement. Which entry is correct?",
        a: "Acknowledged me about 20 seconds after I reached the desk (14:05).",
        w: ["The concierge was quick and professional, and handled my questions without any trouble.", "Service was fine overall, and the concierge desk seemed organised and well run.", "I think it took a while before anyone at the desk looked up or spoke to me."] }
    ],
    integrity: [
      { q: "A brief requires an on-site visit and you cannot attend on your date. What should you do?",
        a: "Cancel the reservation and choose a brief you can complete.",
        w: ["Write the report from the hotel’s online photos and describe the visit as if you went.", "Ask a friend who lives nearby to describe it, then write it up in your own words.", "Submit the report anyway and send an explanation to support afterwards."] },
      { q: "Which of these is NOT acceptable in a submitted report?",
        a: "Describing a stay you did not take, using other people’s reviews.",
        w: ["Timestamped observations written during your visit to the property.", "Screenshots of a public booking page, for a digital audit brief.", "Noting that a rubric point could not be assessed, and explaining why."] },
      { q: "You are a close friend of the hotel’s owner and you are offered that hotel’s brief. What is correct?",
        a: "Decline the brief and disclose the relationship.",
        w: ["Take it and keep the friendship quiet, since the review will be honest anyway.", "Take it and give a balanced review that mentions every weakness you find.", "Take it and ask the owner what they would like to see in the report."] },
      { q: "A hotel employee offers you a free upgrade after learning you are a reviewer. What is the right response?",
        a: "Decline it and note that it was offered, so the report reflects a normal guest stay.",
        w: ["Accept it, since it was the hotel’s own idea and not something you asked for.", "Accept it but lower the rating slightly to compensate for the favour received.", "Accept it and say nothing in the report, because upgrades do not change facts."] },
      { q: "A friend asks you to “borrow” your approved report and put their name on it. What should you do?",
        a: "Decline: each report must be your own firsthand work.",
        w: ["Agree, as long as you are paid first and the friend promises to be careful.", "Agree if the hotel is a different one from the hotels you have reviewed.", "Agree if they change a few words so the two reports look different."] },
      { q: "After submitting, you realise you wrote the wrong visit time in one observation. What is best?",
        a: "Contact support and correct it with the right time.",
        w: ["Leave it as it is, because nobody will notice one small time in the report.", "Delete your account and register again so the report can be resubmitted.", "Submit a second report for the same brief with the correct time instead."] },
      { q: "A hotel offers you money in return for a more favourable report. What do you do?",
        a: "Decline and report the offer to support.",
        w: ["Accept and write whatever they ask for, since you were paid for the work.", "Accept the payment but keep the written report honest and neutral.", "Ignore it, say nothing, and carry on with the report as normal."] },
      { q: "You cannot assess one rubric point at all (for example, the spa was closed). How do you handle it?",
        a: "State that it could not be assessed and explain why.",
        w: ["Give it a neutral score and say nothing, so the report looks complete.", "Copy a score from a similar hotel you reviewed some time ago.", "Give the highest score to be safe, because the hotel did nothing wrong."] }
    ],
    evidence: [
      { q: "In a rate audit, a resort fee only appears at the final checkout step. How do you record it?",
        a: "Note the step where it appeared, screenshot it, and compare it with the earlier total.",
        w: ["Say the pricing is generally clear and leave the fee out of the report altogether.", "Ignore it, since no purchase was made and the fee was never actually charged.", "Guess how much the fee is, based on similar hotels in the same city."] },
      { q: "In a remote audit, the listed room size and the floor plan disagree. How should you record it?",
        a: "Record both figures with sources and screenshots, and flag the discrepancy.",
        w: ["Pick the larger figure and move on, as it is the one most guests would prefer.", "Assume the hotel is lying and say so clearly in the report.", "Leave it out so the report stays positive and is easier to approve."] },
      { q: "What makes a screenshot useful as evidence in a digital audit?",
        a: "It shows the page address, date, time and the relevant content.",
        w: ["It is cropped tightly around the price so nothing else distracts the reader.", "It has been edited to highlight the problems in red so they are obvious.", "It is recreated a week later, once you have time to look at the page again."] },
      { q: "Which is the best way to record the time of an observation?",
        a: "The time shown on your device when you noticed it, for example 18:20.",
        w: ["Evening, which is clear enough for the reader to understand the sequence of events.", "Later that day, after I had unpacked and settled into the room.", "Around check-in, I think, though I am not completely sure of the time."] },
      { q: "Why should notes be taken during or immediately after a visit?",
        a: "Memory fades and details such as times become unreliable.",
        w: ["The hotel requires a copy of your notes before you leave the property.", "It makes the report look longer and more serious to the people reviewing it.", "The rubric is scored partly on the neatness of your handwriting."] },
      { q: "A listing says “free cancellation”. The booking page later says it applies only up to 14 days before arrival. What do you report?",
        a: "Free cancellation applies only up to 14 days before arrival; the listing did not mention the limit.",
        w: ["Free cancellation is available, as the listing says, so nothing else needs reporting.", "The listing is misleading, full stop, and the hotel should be marked down for it.", "Nothing, since cancellation terms always change and cannot be checked in advance."] },
      { q: "How should a claim such as “the room has a soaking tub” be backed up?",
        a: "With what you saw, or a dated screenshot of the source.",
        w: ["With the hotel’s own marketing text, since it is the official description.", "With a review you read on another website about the same room.", "With a general impression of the property from the lobby and corridors."] },
      { q: "You find two different prices for the same room on the same page. What should the report say?",
        a: "Record both prices, where each appears, and the time you saw them.",
        w: ["Use only the lower price, because that is the one the guest would pick.", "Use only the higher price, because it is safer to assume the worst case.", "Average the two prices and report the result as the likely real price."] }
    ],
    audit: [
      { q: "When comparing a listed amenity with what you find, what is the correct approach?",
        a: "Check it, then record whether it matches the listing and any difference.",
        w: ["Report it as present because it is listed on the hotel’s own website.", "Report only the amenities that disappointed you during the stay.", "Skip amenities you did not personally use, since you cannot judge them."] },
      { q: "A brief asks you to assess the booking flow. Where do you stop?",
        a: "At the point the brief states, normally before payment, noting what you saw.",
        w: ["Complete a real purchase every time so the process is tested fully.", "Enter fake card details to see how the site reacts to a failed payment.", "Stop at the first page, since later pages are rarely any different."] },
      { q: "The hotel’s photos show a sea view, but your room window faces a car park. How do you report it?",
        a: "Describe the window view, room type and floor, and compare it with the listing.",
        w: ["Say the photos are fake and the hotel is deliberately misleading guests.", "Say nothing, because views vary from room to room and are never guaranteed.", "Give the room a low score without details, so the hotel notices the problem."] },
      { q: "A listing claims “quiet floor”. What evidence is strongest?",
        a: "Your timed notes of noise on that floor at several moments.",
        w: ["A guess based on the hotel’s star rating and the area around it.", "A comment you remember reading about the hotel a while ago.", "The hotel manager’s word that the floor is quiet most nights."] },
      { q: "A hotel’s mobile page cuts off the “book” button on your phone. Which is the best entry?",
        a: "Book button cut off on a 6.1-inch phone in portrait; visible in landscape. Screenshot attached.",
        w: ["The website is bad and does not seem to be designed for modern phones at all.", "I could not make a booking on my phone, so the hotel is unreliable overall.", "Mobile pages never work properly, so this is just a normal limit of the web."] },
      { q: "You are asked to compare the nightly rate in search results with the final total. What should you capture?",
        a: "Both, with dates and fees listed separately, and the time you saw them.",
        w: ["Only the final total, because that is the number the guest actually pays.", "Only the nightly rate, because the extras are different at each hotel.", "A rate from another travel site, to see which one is cheaper for guests."] },
      { q: "The same room appears under two different names on the booking page. What is correct?",
        a: "Report both names, where they appear, and whether the details differ.",
        w: ["Pick the name you prefer and use it everywhere for consistency in the report.", "Assume they are different rooms and review each one as a separate unit.", "Remove one of them from the report so that it reads more clearly."] },
      { q: "A problem was raised with staff during your visit and they responded. How should it appear in the report?",
        a: "Record what was raised, to whom, when, and what happened next.",
        w: ["Leave it out, since the problem was fixed and no longer matters to readers.", "Mention it only if the hotel’s answer was poor or took a long time.", "Describe the staff member’s personality and how friendly they seemed."] }
    ],
    conduct: [
      { q: "You photograph a lounge on an on-site visit. What is the right approach?",
        a: "Capture the space and details only, avoiding identifiable guests and staff.",
        w: ["Photograph guests and staff clearly to show how busy the lounge was.", "Film the entire stay continuously so that no detail is ever missed.", "Take no notes, since photos alone are enough to describe the visit."] },
      { q: "When is a reviewer’s reward credited on StayReview?",
        a: "After the report is reviewed and approved.",
        w: ["As soon as the reservation is made and confirmed on your dashboard.", "When the report is submitted, before anyone has looked at it.", "Only after the reviewer has been certified for a full year."] },
      { q: "You are asked to give a star rating for a rubric point. What is the sound approach?",
        a: "Rate only what the rubric point asks, based on your evidence.",
        w: ["Give 5 stars unless something went badly wrong during your visit.", "Give the same rating to every rubric point, to keep the review simple.", "Rate according to the hotel’s price rather than the experience you had."] },
      { q: "You notice what looks like a safety hazard during a visit. What should you do?",
        a: "Note it in the report and, if safe, tell staff at the time.",
        w: ["Ignore it, since a safety matter is outside the scope of the rubric.", "Post about it on social media first so that other guests are warned.", "Wait until after the report is approved before mentioning it to anyone."] },
      { q: "Which statement about a review’s star rating and written text is correct?",
        a: "They should agree: the rating must reflect what the text describes.",
        w: ["They can disagree, as long as the written text is long and detailed.", "Only the stars matter, because the text is not read by anyone.", "Only the text matters, because the stars are not used by anyone."] },
      { q: "A brief sets a word range for the report. What is the right way to handle it?",
        a: "Write within the range and prioritise the most important findings.",
        w: ["Write as long as you like, because extra detail is always welcome.", "Paste the text twice to reach the minimum number of words quickly.", "Add unrelated opinions to fill the space and reach the word count."] },
      { q: "A staff member asks you to remove an honest negative observation. What do you do?",
        a: "Keep it, stay polite, and state the facts as you observed them.",
        w: ["Remove it to avoid conflict, since the staff member asked politely.", "Replace it with a positive comment so the staff member is satisfied.", "Delete the whole report and start again with a different brief."] },
      { q: "Which information should never appear in a report?",
        a: "Another guest’s name or personal details you happened to see.",
        w: ["The date and time of an observation, written next to the finding.", "The room type you stayed in and the floor it was on.", "The name of a department that helped you during the visit."] }
    ]
  };
  const TOPICS = Object.keys(BANK);
  // A fresh test per attempt: PER_TOPIC questions from every topic, shuffled, with shuffled options.
  // Each option carries its own "correct" flag, so marking is a simple lookup with no index maths.
  function drawTest() {
    const picked = [];
    TOPICS.forEach(t => shuffle(BANK[t]).slice(0, PER_TOPIC).forEach(q => picked.push(q)));
    return shuffle(picked).map(q => ({ q: q.q, opts: shuffle([{ text: q.a, correct: true }].concat(q.w.map(text => ({ text, correct: false })))) }));
  }
  const SCENARIO = "<strong>Fictional property: Harbour House Hotel.</strong> The published listing for the “Lakeview Deluxe Room” says: 38 m², blackout curtains, work desk, soaking tub, “quiet floor”. The photo gallery shows a bed and a window view, a shower-only bathroom, and no desk. The floor plan labels the room 31 m². The listing calls the cancellation policy “flexible”, but the rate page says non-refundable within 7 days of arrival. Write a short assessment: list the discrepancies you found, explain how you would record the evidence, and say what you would ask the hotel to clarify.";

  /* =====================================================================
     HELPERS + STATE
  ====================================================================== */
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); } catch (e) { return iso; } };
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const state = { user: null, cert: null, test: null, waitTimer: null };

  let toastTimer = null;
  function toast(msg) {
    $("toastMessage").textContent = msg;
    const t = $("toastNotification");
    t.classList.remove("opacity-0", "translate-y-3"); t.classList.add("opacity-100", "translate-y-0");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.classList.add("opacity-0", "translate-y-3"); t.classList.remove("opacity-100", "translate-y-0"); }, 3200);
  }

  // 1 application, 2 test, 3 sample, 4 fee & submit, "pending", "certified", "rejected"
  function currentStep() {
    const c = state.cert;
    if (!c) return 1;
    if (c.status === "certified") return "certified";
    if (c.status === "pending_review") return "pending";
    if (c.status === "rejected") return "rejected";
    if (!c.application) return 1;
    if (!c.test.passed) return 2;
    if (!c.sample) return 3;
    return 4;
  }

  function renderStepper(step) {
    const labels = ["Application", "Test", "Sample", "Pay & Submit", "Verification"];
    const idx = step === "certified" || step === "rejected" || step === "pending" ? 5 : step;
    $("certStepper").innerHTML = labels.map((label, i) => {
      const n = i + 1, done = step === "certified" ? true : n < idx, active = n === idx && step !== "certified";
      const dot = done ? "bg-forest text-white" : active ? "bg-brass text-white" : "bg-parchment text-muted border border-sand";
      return `<div class="flex items-center gap-2 shrink-0"><span class="w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${dot}">${done ? "✓" : n}</span><span class="text-[11px] font-semibold ${active ? "" : "hidden sm:inline"} ${active || done ? "text-forest" : "text-muted"}">${label}</span></div>${n < 5 ? '<span class="w-4 h-px bg-sand shrink-0"></span>' : ""}`;
    }).join("");
  }

  /* =====================================================================
     RENDER
  ====================================================================== */
  function render() {
    const body = $("certBody");
    if (!state.user) { renderStepper(1); return renderSignedOut(body); }
    const step = currentStep();
    renderStepper(step);
    if (step !== "pending") stopVerifyTimers();
    ({ 1: renderApplication, 2: renderTest, 3: renderSample, 4: renderFee, pending: renderPending, certified: renderCertified, rejected: renderRejected })[step](body);
  }

  function renderSignedOut(body) {
    body.innerHTML = `
      <div class="text-center space-y-3 py-4">
        <h3 class="font-serif text-2xl text-forest">Log in to begin</h3>
        <p class="text-sm text-muted max-w-md mx-auto leading-relaxed">Certification is tied to your StayReview account so your progress is saved. Register or log in, and you will come straight back here.</p>
        <div class="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
          <a href="index.html?auth=register&next=certification.html" class="btn-primary px-6 py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider">Register</a>
          <a href="index.html?auth=login&next=certification.html" class="btn-ghost px-6 py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider">Log In</a>
        </div>
      </div>`;
  }

  function renderApplication(body) {
    const a = (state.cert && state.cert.application) || {};
    const opts = (arr, sel) => arr.map(o => `<option ${o === sel ? "selected" : ""}>${esc(o)}</option>`).join("");
    body.innerHTML = `
      <div><h3 class="font-serif text-xl text-forest">Step 1 · Application</h3>
      <p class="text-xs text-muted mt-1 leading-relaxed">Tell us about your background. You only pay at the final step.</p></div>
      <form id="appForm" class="space-y-3.5" novalidate>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label class="field-label" for="fBackground">Primary background *</label><select id="fBackground" class="field">${opts(BACKGROUNDS, a.background)}</select></div>
          <div><label class="field-label" for="fYears">Relevant experience *</label><select id="fYears" class="field">${opts(YEARS, a.years)}</select></div>
        </div>
        <div><label class="field-label" for="fLanguages">Languages you can write reports in *</label><input id="fLanguages" class="field" value="${esc(a.languages || "")}" placeholder="e.g. English, Swahili" /></div>
        <div><label class="field-label" for="fPortfolio">Portfolio or LinkedIn link (optional)</label><input id="fPortfolio" class="field" value="${esc(a.portfolio || "")}" placeholder="https://" inputmode="url" /></div>
        <div>
          <label class="field-label" for="fStatement">Relevant experience and why you would be a good reviewer *</label>
          <textarea id="fStatement" rows="5" maxlength="1500" class="field" placeholder="Hospitality, design, travel or quality-review experience, and the kinds of properties you have assessed...">${esc(a.statement || "")}</textarea>
          <div class="text-[11px] text-muted mt-1">At least 80 characters.</div>
        </div>
        <label class="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer"><input type="checkbox" id="fConfirm" class="mt-0.5" /><span>I confirm the information above is accurate.</span></label>
        <div class="field-error" id="formErr"></div>
        <button type="submit" class="btn-primary w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-sm">Save &amp; Continue to Test</button>
      </form>`;
  }

  function renderTest(body) {
    const t = state.cert.test, total = TEST_SIZE;
    const wait = !t.passed && t.lastFailedAt ? new Date(t.lastFailedAt).getTime() + CERT_CONFIG.cooldownHours * 3600000 - Date.now() : 0;
    clearTimeout(state.waitTimer);
    if (wait > 0) {
      const secs = Math.max(1, Math.ceil(wait / 1000));
      state.waitTimer = setTimeout(() => { if (state.cert && !state.cert.test.passed && currentStep() === 2) render(); }, wait + 300);
      body.innerHTML = `
        <h3 class="font-serif text-xl text-forest">Step 2 · Knowledge Test</h3>
        <div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">Your last score was <strong class="text-forest">${t.score}/${t.total}</strong>. The pass mark is <strong class="text-forest">${CERT_CONFIG.passMark}/${total}</strong>. You can retake the test in about <strong class="text-forest">${secs} ${secs === 1 ? "second" : "seconds"}</strong>, with a fresh set of questions. Nothing has been charged.</div>`;
      return;
    }
    if (!state.test) state.test = drawTest();
    body.innerHTML = `
      <div><h3 class="font-serif text-xl text-forest">Step 2 · Knowledge Test</h3>
      <p class="text-xs text-muted mt-1 leading-relaxed">${total} questions. You need ${CERT_CONFIG.passMark} correct answers to pass.${t.attempts ? ` Attempts so far: ${t.attempts}.` : ""}</p></div>
      <form id="testForm" class="space-y-3" novalidate>
        ${state.test.map((q, n) => `
          <fieldset class="bg-alabaster border border-sand rounded-xl p-4 space-y-2.5" data-q="${n}" aria-labelledby="ql${n}">
            <div id="ql${n}" class="text-sm font-semibold text-forest leading-snug">${n + 1}. ${esc(q.q)}</div>
            ${q.opts.map((o, oi) => `<label class="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer"><input type="radio" name="q${n}" value="${oi}" class="mt-0.5" /><span>${esc(o.text)}</span></label>`).join("")}
          </fieldset>`).join("")}
        <div class="field-error" id="formErr"></div>
        <button type="submit" class="btn-primary w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-sm">Submit Test</button>
      </form>`;
  }

  function renderSample(body) {
    const t = state.cert.test;
    body.innerHTML = `
      <div><h3 class="font-serif text-xl text-forest">Step 3 · Sample Review</h3>
      <p class="text-xs text-muted mt-1 leading-relaxed">You passed the test (${t.score}/${t.total}). Now show us how you write a report. Read the fictional listing and assess it.</p></div>
      <div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">${SCENARIO}</div>
      <form id="sampleForm" class="space-y-3.5" novalidate>
        <div>
          <label class="field-label" for="fSample">Your assessment *</label>
          <textarea id="fSample" rows="9" maxlength="4000" class="field" placeholder="Discrepancies found, evidence you would record, and questions for the hotel..."></textarea>
          <div class="flex justify-between mt-1"><div class="field-error" id="formErr"></div><div id="sampleCounter" class="text-[11px] text-muted">0 of 300 characters minimum</div></div>
        </div>
        <label class="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer"><input type="checkbox" id="fOriginal" class="mt-0.5" /><span>I confirm this is my own work.</span></label>
        <div class="field-error" id="formErr2"></div>
        <button type="submit" class="btn-primary w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-sm">Save &amp; Continue</button>
      </form>`;
  }

  function renderFee(body) {
    const live = Payments.isLive, canPay = live;
    const price = priceText(true);
    const p = state.cert.payment || {};
    body.innerHTML = `
      <div><h3 class="font-serif text-xl text-forest">Step 4 · Pay &amp; submit</h3>
      <p class="text-xs text-muted mt-1 leading-relaxed">Everything is ready. Pay the one-time review fee, add your payment reference, and we verify it in about 10 minutes.</p></div>
      ${state.cert.paymentNote ? `<div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">${esc(state.cert.paymentNote)}</div>` : ""}
      <div class="bg-alabaster border border-sand rounded-xl p-5 space-y-3">
        <div class="flex items-baseline justify-between"><span class="text-xs text-muted">Reviewer Certification review fee</span><span class="font-serif text-2xl text-forest">${esc(price)}</span></div>
        <ul class="text-xs text-muted space-y-1.5 leading-relaxed border-t border-sand pt-3">
          <li>• Covers the review of your application and sample</li>
          <li>• One-time payment, no subscription</li>
          <li>• Verified in about 10 minutes</li>
        </ul>
      </div>
      ${canPay ? "" : `<div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">Online payments are not available yet. Your progress is saved. Come back to this step once payments open.</div>`}
      <div class="space-y-3.5 ${canPay ? "" : "opacity-60 pointer-events-none"}">
        <div class="flex items-start gap-3"><span class="w-6 h-6 rounded-full bg-forest text-white text-[11px] font-bold flex items-center justify-center shrink-0">1</span>
          <div class="flex-1"><div class="text-xs font-semibold text-forest mb-1.5">Pay on the secure checkout page</div>
          <button type="button" id="openCheckoutBtn" class="btn-ghost px-4 py-2.5 rounded-xl text-xs font-semibold" ${canPay ? "" : "disabled"}>Open checkout · ${esc(price)} ↗</button>
          <p class="text-[11px] text-muted mt-1.5 leading-relaxed">Opens in a new tab. Keep your receipt: you will need the payment reference from it.</p></div></div>
        <div class="flex items-start gap-3"><span class="w-6 h-6 rounded-full bg-forest text-white text-[11px] font-bold flex items-center justify-center shrink-0">2</span>
          <div class="flex-1 space-y-2.5"><div class="text-xs font-semibold text-forest">Enter your payment details</div>
            <div><label class="field-label" for="fRef">Payment reference *</label><input id="fRef" class="field" value="${esc(p.ref || "")}" placeholder="Order or receipt number" autocomplete="off" ${canPay ? "" : "disabled"} /></div>
            <div><label class="field-label" for="fPayEmail">Email used at checkout (optional)</label><input id="fPayEmail" class="field" type="email" value="${esc(p.email || (state.user ? state.user.email : ""))}" ${canPay ? "" : "disabled"} /></div></div></div>
        <div class="flex items-start gap-3"><span class="w-6 h-6 rounded-full bg-forest text-white text-[11px] font-bold flex items-center justify-center shrink-0">3</span>
          <div class="flex-1 space-y-2.5"><div class="text-xs font-semibold text-forest">Submit for verification</div>
            <label class="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer"><input type="checkbox" id="fAgree" class="mt-0.5" /><span>The payment reference above is from my checkout receipt.</span></label>
            <div class="field-error" id="formErr"></div>
            <button type="button" id="submitCertBtn" class="btn-primary w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-sm" ${canPay ? "" : "disabled"}>Submit for Verification</button></div></div>
      </div>`;
  }

  const VERIFY_MS = 10 * 60 * 1000;
  let verifyTimer = null, pollTimer = null;
  function stopVerifyTimers() { clearInterval(verifyTimer); clearInterval(pollTimer); verifyTimer = pollTimer = null; }
  function verifyProgress() {
    const c = state.cert, started = new Date(c.submittedAt || Date.now()).getTime(), elapsed = Math.max(0, Date.now() - started);
    const pct = Math.min(96, Math.round(elapsed / VERIFY_MS * 100));
    const left = Math.max(1, Math.ceil((VERIFY_MS - elapsed) / 60000));
    return { pct, late: elapsed >= VERIFY_MS, label: elapsed >= VERIFY_MS ? "Taking a little longer than usual. This page updates the moment it’s done." : "About " + left + " minute" + (left === 1 ? "" : "s") + " left" };
  }
  function renderPending(body) {
    const c = state.cert, p = c.payment, v = verifyProgress();
    const dot = (state, n) => state === "done" ? `<span class="w-7 h-7 rounded-full bg-forest text-brass-light flex items-center justify-center shrink-0"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg></span>`
      : state === "active" ? `<span class="verify-dot w-7 h-7 rounded-full bg-brass text-white text-[11px] font-bold flex items-center justify-center shrink-0">${n}</span>`
      : `<span class="w-7 h-7 rounded-full bg-parchment border border-sand text-muted text-[11px] font-bold flex items-center justify-center shrink-0">${n}</span>`;
    body.innerHTML = `
      <div class="text-center space-y-3 py-2">
        <div class="verify-ring mx-auto"><span class="verify-core"><svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m6 2.25a9 9 0 11-18 0 9 9 0 0118 0z"/></svg></span></div>
        <h3 class="font-serif text-2xl text-forest">Verifying your payment</h3>
        <p class="text-sm text-muted max-w-md mx-auto leading-relaxed">This usually takes about <strong class="text-forest">10 minutes</strong>. Stay on this page and it updates by itself, or close it and come back. Your certificate will be waiting in your dashboard.</p>
      </div>
      <div class="bg-alabaster border border-sand rounded-xl p-4 space-y-2.5">
        <div class="h-2 rounded-full bg-sand overflow-hidden"><div id="verifyBar" class="verify-bar h-full rounded-full bg-brass" style="width:${v.pct}%"></div></div>
        <div id="verifyLabel" class="text-[11px] text-muted text-center">${esc(v.label)}</div>
      </div>
      <ol class="space-y-3.5">
        <li class="flex items-center gap-3">${dot("done", 1)}<div><div class="text-xs font-semibold text-forest">Application received</div><div class="text-[11px] text-muted">Submitted ${esc(fmtDate(c.submittedAt))}</div></div></li>
        <li class="flex items-center gap-3">${dot("active", 2)}<div><div class="text-xs font-semibold text-forest">Payment being verified</div><div class="text-[11px] text-muted">${p ? "Reference " + esc(p.ref) : "Checking your payment"}</div></div></li>
        <li class="flex items-center gap-3">${dot("todo", 3)}<div><div class="text-xs font-semibold text-muted">Certificate issued</div><div class="text-[11px] text-muted">Reserve briefs as soon as it appears</div></div></li>
      </ol>
      <a href="dashboard.html" class="btn-ghost block text-center w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider">Go to Dashboard</a>`;
    stopVerifyTimers();
    verifyTimer = setInterval(() => { const bar = $("verifyBar"); if (!bar) return stopVerifyTimers(); const q = verifyProgress(); bar.style.width = q.pct + "%"; $("verifyLabel").textContent = q.label; }, 1000);
    pollTimer = setInterval(async () => {
      try { const d = await Api.getData(state.user.id); if (d.cert && d.cert.status !== "pending_review") { state.cert = d.cert; stopVerifyTimers(); render(); } } catch (e) {}
    }, 5000);
  }

  function renderCertified(body) {
    body.innerHTML = `
      <div class="text-center space-y-3 py-3">
        <div class="w-12 h-12 rounded-full bg-forest text-brass-light flex items-center justify-center mx-auto"><svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg></div>
        <h3 class="font-serif text-2xl text-forest">You are a Certified Reviewer</h3>
        <p class="text-sm text-muted max-w-md mx-auto leading-relaxed">Your certificate is ready. You can now reserve briefs, submit reports and earn rewards for approved work.</p>
      </div>
      <div class="flex flex-col sm:flex-row gap-2.5">
        <a href="dashboard.html#certificate" class="btn-ghost text-center flex-1 py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider">View Certificate</a>
        <a href="dashboard.html" class="btn-primary text-center flex-1 py-3.5 rounded-xl text-xs font-semibold uppercase tracking-wider">Open My Dashboard →</a>
      </div>`;
  }

  function renderRejected(body) {
    const c = state.cert;
    body.innerHTML = `
      <h3 class="font-serif text-2xl text-forest">Your application needs a few changes</h3>
      <div class="bg-parchment border-l-4 border-brass rounded-r-xl p-4 text-xs text-muted leading-relaxed">${esc(c.decisionNote || "We could not approve this application yet. Review your answers and sample, then apply again.")}</div>
      <p class="text-xs text-muted leading-relaxed">You can start a new application whenever you are ready. It follows the same steps.</p>
      <button type="button" id="reapplyBtn" class="btn-primary w-full py-3 rounded-xl text-xs font-semibold uppercase tracking-wider">Start a New Application</button>`;
  }

  /* =====================================================================
     ACTIONS
  ====================================================================== */
  async function busy(btn, text, fn) {
    const label = btn ? btn.innerHTML : "";
    if (btn) { btn.disabled = true; btn.textContent = text; }
    try { return await fn(); }
    catch (err) { const el = $("formErr"); if (el) el.textContent = err.message; return undefined; }
    finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = label; } }
  }
  const setErr = (id, msg) => { const el = $(id); if (el) el.textContent = msg || ""; };

  $("certBody").addEventListener("input", (e) => {
    if (e.target.id === "fSample") $("sampleCounter").textContent = `${e.target.value.trim().length} of 300 characters minimum`;
  });

  $("certBody").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target, btn = form.querySelector('button[type="submit"]');
    setErr("formErr"); setErr("formErr2");

    if (form.id === "appForm") {
      const languages = $("fLanguages").value.trim(), statement = $("fStatement").value.trim(), portfolio = $("fPortfolio").value.trim();
      if (languages.length < 2) return setErr("formErr", "Please list the languages you can write reports in.");
      if (portfolio && !/^https?:\/\/\S+\.\S+/i.test(portfolio)) return setErr("formErr", "Enter a full link starting with http:// or https://, or leave it blank.");
      if (statement.length < 80) return setErr("formErr", "Please write at least 80 characters about your experience.");
      if (!$("fConfirm").checked) return setErr("formErr", "Please confirm the information is accurate.");
      const cert = await busy(btn, "Saving…", () => Api.saveApplication(state.user.id, { background: $("fBackground").value, years: $("fYears").value, languages, portfolio, statement, savedAt: new Date().toISOString() }));
      if (cert) { state.cert = cert; render(); scrollToFlow(); }
    }

    else if (form.id === "testForm") {
      const test = state.test || [];
      if (!test.length) { state.test = null; render(); return toast("Your test was refreshed. Please answer the new questions."); }
      let score = 0, left = 0;
      test.forEach((q, n) => { const c = form.querySelector(`input[name="q${n}"]:checked`); if (!c) left++; else if (q.opts[Number(c.value)] && q.opts[Number(c.value)].correct) score++; });
      if (left) return setErr("formErr", `Please answer all ${test.length} questions (${left} left).`);
      const total = test.length;
      const cert = await busy(btn, "Submitting…", () => Api.recordTestResult(state.user.id, score, total));
      if (cert) {
        state.test = null; state.cert = cert; render(); scrollToFlow();
        toast(cert.test.passed ? `Test passed · ${score}/${total}` : `Score ${score}/${total}. Pass mark is ${CERT_CONFIG.passMark}.`);
      }
    }

    else if (form.id === "sampleForm") {
      const text = $("fSample").value.trim(); let ok = true;
      if (text.length < 300) { setErr("formErr", "Please write at least 300 characters."); ok = false; }
      if (!$("fOriginal").checked) { setErr("formErr2", "Please confirm this is your own work."); ok = false; }
      if (!ok) return;
      const cert = await busy(btn, "Saving…", () => Api.saveSampleDraft(state.user.id, text));
      if (cert) { state.cert = cert; render(); scrollToFlow(); }
    }
  });

  $("certBody").addEventListener("click", async (e) => {
    if (e.target.closest("#openCheckoutBtn")) { Payments.open(); return; }
    const submit = e.target.closest("#submitCertBtn");
    if (submit) {
      setErr("formErr");
      const ref = $("fRef").value.trim();
      if (ref.length < 4) return setErr("formErr", "Enter the payment reference from your receipt.");
      if (!$("fAgree").checked) return setErr("formErr", "Please confirm the payment reference is from your receipt.");
      await busy(submit, "Submitting…", async () => {
        await Api.recordPayment(state.user.id, { ref, email: $("fPayEmail").value });
        state.cert = await Api.submitCertification(state.user.id);
        render(); scrollToFlow(); toast("Submitted for verification");
      });
      return;
    }
    if (e.target.closest("#reapplyBtn")) {
      try { await Api.reapplyCertification(state.user.id); state.cert = null; render(); scrollToFlow(); }
      catch (err) { toast(err.message); }
    }
  });

  function scrollToFlow() { const el = $("start"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }

  /* =====================================================================
     HEADER + FAQ + INIT
  ====================================================================== */
  function renderAuth() {
    const area = $("authArea");
    if (state.user) {
      area.innerHTML = `<span class="hidden sm:inline text-xs text-muted max-w-[140px] truncate">${esc(state.user.name)}</span>
        <button type="button" id="logoutBtn" class="btn-ghost px-3.5 py-2.5 rounded-lg text-xs font-semibold">Log Out</button>`;
      $("logoutBtn").addEventListener("click", async () => { await Api.logout(); location.reload(); });
    } else {
      area.innerHTML = `<a href="index.html?auth=login&next=certification.html" class="btn-ghost px-4 py-2.5 rounded-lg text-xs font-semibold">Log In</a>
        <a href="index.html?auth=register&next=certification.html" class="btn-primary px-4 py-2.5 rounded-lg text-xs font-semibold">Register</a>`;
    }
  }

  (async function init() {
    $("currentYear").textContent = new Date().getFullYear();
    $("testFacts").textContent = `${TEST_SIZE} questions (pass mark ${CERT_CONFIG.passMark})`;
    if (window.SRHelp) SRHelp.mount($("helpMount"), { tabs: ["faq", "support"], category: "certification", onContact: SR.contactSupport });
    if (window.SRCertificate) SRCertificate.mount($("certSample"), { sample: true });
    try { state.user = await Api.me(); if (state.user) { const d = await Api.getData(state.user.id); state.cert = d.cert; } } catch (e) {}
    renderAuth(); render();
  })();
})();
