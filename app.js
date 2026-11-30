/**
 * StayReview application logic.
 * Depends on: js/data.js (global OPPORTUNITIES)
 */

const SUPPORT_EMAIL = (window.SITE && SITE.email) || "stayreviewsupport@gmail.com";

/**
 * There is no server: requests are prepared as an email to support.
 */
function buildMailto(subject, body) {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function reservationMailto(job, b) {
  const lines = [
    "Hello StayReview Support,",
    "",
    "I would like to request a slot for the following assignment:",
    "",
    `Assignment: ${job.title} (${job.code})`,
    `Format: ${job.mode}`,
    `Reward: $${job.reward.toFixed(2)} USD`,
    `Preferred date: ${b.date}`,
    `Primary strength: ${b.focus}`,
    "",
    `Name: ${b.name}`,
    `Email: ${b.email}`
  ];
  if (b.note) lines.push("", "Relevant experience:", b.note);
  lines.push("", `Reference: ${b.refCode}`, "", "Thank you.");
  return buildMailto(`Slot request ${b.refCode} - ${job.code}`, lines.join("\n"));
}

// Application State (Initialized with ZERO default saved tasks)
const state = {
  activeCategory: "all",
  searchQuery: "",
  sortBy: "featured",
  savedIds: new Set(), // 0 default saved tasks
  bookedIds: new Map(), // id -> { refCode, date, name, email }
  activeJobId: null,
  reviewerName: "",
  nudgeDismissed: false,
  nudgeShownCount: 0,
  pageLoadTime: Date.now()
};

// DOM References
const opportunityGrid = document.getElementById("opportunityGrid");
const resultsCounter = document.getElementById("resultsCounter");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const emptyState = document.getElementById("emptyState");
const emptyResetBtn = document.getElementById("emptyResetBtn");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const filterChips = document.querySelectorAll(".filter-chip");

// Modal References
const opportunityModal = document.getElementById("opportunityModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const tabBriefBtn = document.getElementById("tabBriefBtn");
const tabBookBtn = document.getElementById("tabBookBtn");
const modalBriefView = document.getElementById("modalBriefView");
const modalBookingView = document.getElementById("modalBookingView");
const modalSuccessView = document.getElementById("modalSuccessView");
const modalBriefFooter = document.getElementById("modalBriefFooter");
const proceedToBookBtn = document.getElementById("proceedToBookBtn");
const backToBriefBtn = document.getElementById("backToBriefBtn");
const assignmentBookingForm = document.getElementById("assignmentBookingForm");
const doneReceiptBtn = document.getElementById("doneReceiptBtn");
const modalBookmarkBtn = document.getElementById("modalBookmarkBtn");

// Drawer References
const savedDrawerBackdrop = document.getElementById("savedDrawerBackdrop");
const openSavedDrawerBtn = document.getElementById("openSavedDrawerBtn");
const closeSavedDrawerBtn = document.getElementById("closeSavedDrawerBtn");
const savedListContainer = document.getElementById("savedListContainer");
const savedCountBadge = document.getElementById("savedCountBadge");
const savedTotalEarnings = document.getElementById("savedTotalEarnings");

// Concierge Urgency Nudge & Toast References
const conciergeNudgeCard = document.getElementById("conciergeNudgeCard");
const conciergeNudgeText = document.getElementById("conciergeNudgeText");
const dismissConciergeBtn = document.getElementById("dismissConciergeBtn");
const toastNotification = document.getElementById("toastNotification");
const toastMessage = document.getElementById("toastMessage");
let toastTimer = null;
let nudgeTimer = null;

function showToast(message) {
  toastMessage.textContent = message;
  toastNotification.classList.remove("opacity-0", "translate-y-3");
  toastNotification.classList.add("opacity-100", "translate-y-0");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastNotification.classList.add("opacity-0", "translate-y-3");
    toastNotification.classList.remove("opacity-100", "translate-y-0");
  }, 2800);
}

/**
 * Engagement reminder:
 * Monitors if visitor has shown high intent (saved a brief or confirmed a booking)
 * and stayed on the page, then shows a low-pressure reminder pointing to support.
 */
function scheduleConciergeNudge(delayMs = 14000) {
  if (state.nudgeDismissed) return;
  const hasEngagement = state.savedIds.size > 0 || state.bookedIds.size > 0;
  if (!hasEngagement) return;

  clearTimeout(nudgeTimer);
  nudgeTimer = setTimeout(() => {
    if (state.nudgeDismissed) return;
    const stillEngaged = state.savedIds.size > 0 || state.bookedIds.size > 0;
    if (!stillEngaged) return;

    // Honest, low-pressure reminder (no fake urgency)
    const pending = Array.from(state.bookedIds.values()).filter((b) => !b.sent);
    if (pending.length > 0) {
      const who = state.reviewerName ? `Hi <strong class="text-white">${escapeHtml(state.reviewerName)}</strong>, ` : "";
      conciergeNudgeText.innerHTML = `${who}your slot request isn't confirmed until you send the prepared email to our support team.`;
    } else {
      const count = state.savedIds.size;
      conciergeNudgeText.innerHTML = `You have <strong class="text-white">${count} shortlisted ${count === 1 ? "brief" : "briefs"}</strong>. Open one to request a slot, or contact support if you have questions.`;
    }

    conciergeNudgeCard.classList.add("is-visible");
    state.nudgeShownCount += 1;
  }, delayMs);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

dismissConciergeBtn.addEventListener("click", () => {
  state.nudgeDismissed = true;
  conciergeNudgeCard.classList.remove("is-visible");
});

/**
 * Render Opportunity Cards dynamically with luxury interior imagery,
 * bookmark controls, booked status badges, and clean modal triggers.
 */
function renderOpportunities() {
  const query = state.searchQuery.toLowerCase().trim();

  let filtered = OPPORTUNITIES.filter((job) => {
    const matchesCat = state.activeCategory === "all" || job.category === state.activeCategory;
    const matchesSearch =
      !query ||
      job.title.toLowerCase().includes(query) ||
      job.summary.toLowerCase().includes(query) ||
      job.categoryLabel.toLowerCase().includes(query) ||
      job.mode.toLowerCase().includes(query);
    return matchesCat && matchesSearch;
  });

  if (state.sortBy === "reward-desc") {
    filtered = [...filtered].sort((a, b) => b.reward - a.reward);
  } else if (state.sortBy === "time-asc") {
    filtered = [...filtered].sort((a, b) => a.durationMinutes - b.durationMinutes);
  }

  // Open-ended counter copy (never hardcodes "12")
  const isFiltered = state.activeCategory !== "all" || query !== "" || state.sortBy !== "featured";
  resultsCounter.textContent = isFiltered
    ? `Showing ${filtered.length} matching ${filtered.length === 1 ? "brief" : "briefs"}`
    : "Showing active hospitality briefs · Updated daily";
  resetFiltersBtn.classList.toggle("hidden", !isFiltered);

  if (filtered.length === 0) {
    opportunityGrid.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  opportunityGrid.innerHTML = filtered
    .map((job) => {
      const isSaved = state.savedIds.has(job.id);
      const booking = state.bookedIds.get(job.id);

      return `
        <article class="group bg-ivory border border-sand rounded-2xl overflow-hidden shadow-editorial hover:shadow-editorial-hover hover:-translate-y-1 transition-all duration-300 flex flex-col">
          <!-- Luxury Interior Image Header -->
          <div class="relative aspect-[16/10] overflow-hidden img-fallback">
            <img
              src="${job.image}"
              alt="${job.title}"
              loading="lazy"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              onerror="this.style.display='none'"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-forest/70 via-transparent to-forest/20"></div>

            <!-- Top Row: Category Pill & Save Bookmark Button -->
            <div class="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
              <span class="px-3 py-1 rounded-full bg-forest/80 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-widest border border-white/15">
                ${job.categoryLabel}
              </span>

              <button
                type="button"
                data-bookmark-id="${job.id}"
                aria-label="${isSaved ? "Remove from shortlist" : "Save to shortlist"}"
                class="w-9 h-9 rounded-full ${isSaved ? "bg-brass text-white" : "bg-ivory/90 text-forest hover:bg-ivory"} backdrop-blur-md flex items-center justify-center shadow-sm transition-colors"
              >
                <svg class="w-4 h-4" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
              </button>
            </div>

            <!-- Bottom Row inside Photo: Mode & Code -->
            <div class="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white text-[11px]">
              <span class="font-medium text-parchment/95">${job.mode}</span>
              <span class="font-mono text-[10px] px-2 py-0.5 rounded bg-black/40 border border-white/15">${job.code}</span>
            </div>
          </div>

          <!-- Card Body -->
          <div class="p-5 sm:p-6 flex-1 flex flex-col">
            <div class="flex items-start justify-between gap-3 mb-2.5">
              <h3 class="font-serif text-xl font-medium text-forest leading-snug group-hover:text-brass-dark transition-colors">
                ${job.title}
              </h3>
              <div class="text-right shrink-0">
                <div class="font-serif text-xl font-semibold text-forest">$${job.reward.toFixed(2)}</div>
                <div class="text-[10px] uppercase tracking-wider text-muted">USD</div>
              </div>
            </div>

            <p class="text-xs text-muted leading-relaxed mb-5 line-clamp-3">
              ${job.summary}
            </p>

            <!-- Metadata Strip -->
            <div class="mt-auto pt-3.5 border-t border-sand/90 flex items-center justify-between text-[11px] text-muted mb-4">
              <span class="inline-flex items-center gap-1.5">
                <svg class="w-3.5 h-3.5 text-brass-dark" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                ${job.durationLabel}
              </span>
              <span class="${booking ? "text-amber-700 font-semibold" : "text-brass-dark font-semibold"}">
                ${booking ? `✉ Request ${booking.refCode}` : `${job.slots} slots open`}
              </span>
            </div>

            <!-- Card Action Button -->
            <button
              type="button"
              data-view-id="${job.id}"
              class="w-full py-3 px-4 rounded-xl ${booking ? "bg-parchment text-forest border border-brass/50" : "bg-forest group-hover:bg-brass-dark text-white"} text-xs font-semibold tracking-wide transition-colors flex items-center justify-center gap-2"
            >
              <span>${booking ? "View Request" : "View Opportunity"}</span>
              <span>→</span>
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

/**
 * Update Shortlist Drawer & Badge Counter
 */
function updateShortlistMail() {
  const btn = document.getElementById("shortlistEmailBtn");
  if (!btn) return;
  const jobs = Array.from(state.savedIds)
    .map((id) => OPPORTUNITIES.find((j) => j.id === id))
    .filter(Boolean);
  if (jobs.length === 0) {
    btn.href = buildMailto("Question about StayReview assignments", "Hello StayReview Support,\n\n");
    return;
  }
  const lines = ["Hello StayReview Support,", "", "I'm interested in the following assignments:", ""];
  jobs.forEach((j) => lines.push(`- ${j.title} (${j.code}) · $${j.reward.toFixed(2)} USD · ${j.mode}`));
  lines.push("", "Could you let me know about available slots?", "", "Thank you.");
  btn.href = buildMailto("Shortlist enquiry", lines.join("\n"));
}

function updateSavedUI() {
  savedCountBadge.textContent = state.savedIds.size;
  updateShortlistMail();

  if (state.savedIds.size === 0) {
    savedTotalEarnings.textContent = "$0.00 USD";
    savedListContainer.innerHTML = `
      <div class="text-center py-12 space-y-3">
        <div class="w-12 h-12 rounded-full bg-parchment text-brass-dark flex items-center justify-center mx-auto">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
          </svg>
        </div>
        <p class="font-serif text-lg text-forest">No saved briefs yet</p>
        <p class="text-xs text-muted max-w-xs mx-auto leading-relaxed">
          Tap the bookmark icon on any property brief to shortlist assignments you would like to request.
        </p>
      </div>
    `;
    return;
  }

  let total = 0;
  const itemsHtml = Array.from(state.savedIds)
    .map((id) => {
      const job = OPPORTUNITIES.find((item) => item.id === id);
      if (!job) return "";
      total += job.reward;
      return `
        <div class="bg-ivory border border-sand rounded-xl p-3.5 flex items-center gap-3.5">
          <img src="${job.image}" alt="${job.title}" class="w-16 h-16 rounded-lg object-cover shrink-0 img-fallback" onerror="this.style.display='none'" />
          <div class="flex-1 min-w-0">
            <div class="text-[10px] font-bold uppercase tracking-wider text-brass-dark">${job.categoryLabel}</div>
            <h4 class="font-serif text-sm font-medium text-forest truncate">${job.title}</h4>
            <div class="text-xs font-semibold text-forest mt-0.5">$${job.reward.toFixed(2)} <span class="text-muted font-normal">· ${job.durationLabel}</span></div>
          </div>
          <div class="flex flex-col gap-1.5">
            <button type="button" data-drawer-open-id="${job.id}" class="px-2.5 py-1.5 rounded-lg bg-forest text-white text-[11px] font-semibold">
              Open
            </button>
            <button type="button" data-drawer-remove-id="${job.id}" class="px-2.5 py-1 rounded-lg text-[10px] text-muted hover:text-forest">
              Remove
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  savedListContainer.innerHTML = itemsHtml;
  savedTotalEarnings.textContent = `$${total.toFixed(2)} USD`;
}

function toggleSaveOpportunity(id) {
  const job = OPPORTUNITIES.find((item) => item.id === id);
  if (!job) return;

  if (state.savedIds.has(id)) {
    state.savedIds.delete(id);
    showToast(`Removed "${job.code}" from shortlist`);
  } else {
    state.savedIds.add(id);
    showToast(`Saved "${job.title}" to shortlist`);
    // Schedule personalized conversion nudge after visitor saves an assignment
    scheduleConciergeNudge(12000);
  }

  renderOpportunities();
  updateSavedUI();

  if (state.activeJobId === id) {
    syncModalBookmarkButton(id);
  }
}

function syncModalBookmarkButton(id) {
  const isSaved = state.savedIds.has(id);
  const label = document.getElementById("modalBookmarkLabel");
  label.textContent = isSaved ? "Saved in Shortlist" : "Save Brief";
  modalBookmarkBtn.classList.toggle("border-brass", isSaved);
}

/**
 * Switch between Brief View, Booking Form View, and Confirmation Receipt View inside Modal
 */
function setModalStep(step) {
  modalBriefView.classList.toggle("hidden", step !== "brief");
  modalBookingView.classList.toggle("hidden", step !== "book");
  modalSuccessView.classList.toggle("hidden", step !== "success");
  modalBriefFooter.classList.toggle("hidden", step !== "brief");

  if (step === "brief") {
    tabBriefBtn.className = "text-xs font-bold uppercase tracking-wider text-forest border-b-2 border-brass pb-2 -mb-[13px]";
    tabBookBtn.className = "text-xs font-bold uppercase tracking-wider text-muted hover:text-forest pb-2 -mb-[13px]";
  } else {
    tabBriefBtn.className = "text-xs font-bold uppercase tracking-wider text-muted hover:text-forest pb-2 -mb-[13px]";
    tabBookBtn.className = "text-xs font-bold uppercase tracking-wider text-forest border-b-2 border-brass pb-2 -mb-[13px]";
  }
}

/**
 * Open Split-View Opportunity Modal
 */
function openOpportunityModal(jobId, initialStep = "brief") {
  const job = OPPORTUNITIES.find((item) => item.id === jobId);
  if (!job) return;

  state.activeJobId = jobId;

  document.getElementById("modalImage").src = job.image;
  document.getElementById("modalImage").alt = job.title;
  document.getElementById("modalCodeBadge").textContent = `#${job.code}`;
  document.getElementById("modalModeBadge").textContent = job.mode;
  document.getElementById("modalDurationBadge").textContent = job.durationLabel;
  document.getElementById("modalReward").innerHTML = `$${job.reward.toFixed(2)} <span class="text-xs font-sans font-normal text-brass-light">USD</span>`;
  document.getElementById("modalSlots").textContent = `${job.slots} remaining`;

  document.getElementById("modalCategory").textContent = job.categoryLabel;
  document.getElementById("modalTitle").textContent = job.title;
  document.getElementById("modalDescription").textContent = job.summary;
  document.getElementById("modalDeliverable").textContent = job.deliverable;
  document.getElementById("formRewardSummary").textContent = `$${job.reward.toFixed(2)} USD upon approval`;
  document.getElementById("proceedToBookLabel").textContent = job.actionLabel;

  const reqList = document.getElementById("modalRequirements");
  reqList.innerHTML = job.requirements
    .map(
      (req) => `
      <li class="flex items-start gap-2.5 text-xs text-muted leading-relaxed">
        <span class="w-4 h-4 rounded-full bg-brass/15 text-brass-dark flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">✓</span>
        <span>${req}</span>
      </li>
    `
    )
    .join("");

  // Pre-fill name if already entered earlier in session
  if (state.reviewerName) {
    document.getElementById("applicantName").value = state.reviewerName;
  }

  // Default date input to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById("preferredDate").value = tomorrow.toISOString().split("T")[0];

  syncModalBookmarkButton(jobId);

  // If already booked, show the activation handoff receipt right away
  const existingBooking = state.bookedIds.get(jobId);
  if (existingBooking) {
    populateReceipt(job, existingBooking);
    setModalStep("success");
  } else {
    setModalStep(initialStep);
  }

  opportunityModal.classList.add("is-open");
  document.body.style.overflow = "hidden";
}

function populateReceipt(job, booking) {
  document.getElementById("confirmationRefCode").textContent = `#${booking.refCode}`;
  document.getElementById("receiptApplicantName").textContent = booking.name || "Reviewer";
  document.getElementById("receiptJobTitle").textContent = job.title;
  document.getElementById("receiptEmail").textContent = booking.email;
  document.getElementById("receiptDate").textContent = booking.date;
  document.getElementById("receiptReward").textContent = `$${job.reward.toFixed(2)} USD`;
  document.getElementById("sendRequestEmailBtn").href = reservationMailto(job, booking);
  document.getElementById("refInline").textContent = booking.refCode;
}

function closeOpportunityModal() {
  opportunityModal.classList.remove("is-open");
  document.body.style.overflow = "";
}

// Event Delegation on Opportunity Grid
opportunityGrid.addEventListener("click", (e) => {
  const viewBtn = e.target.closest("[data-view-id]");
  if (viewBtn) {
    openOpportunityModal(Number(viewBtn.dataset.viewId), "brief");
    return;
  }

  const bookmarkBtn = e.target.closest("[data-bookmark-id]");
  if (bookmarkBtn) {
    toggleSaveOpportunity(Number(bookmarkBtn.dataset.bookmarkId));
  }
});

// Modal Navigation & Form Submission
closeModalBtn.addEventListener("click", closeOpportunityModal);
doneReceiptBtn.addEventListener("click", closeOpportunityModal);

// Mark the request as sent once the visitor opens the prepared email
document.getElementById("sendRequestEmailBtn").addEventListener("click", () => {
  const b = state.bookedIds.get(state.activeJobId);
  if (b) b.sent = true;
});

opportunityModal.addEventListener("click", (e) => {
  if (e.target === opportunityModal) closeOpportunityModal();
});

tabBriefBtn.addEventListener("click", () => setModalStep("brief"));
tabBookBtn.addEventListener("click", () => setModalStep("book"));
proceedToBookBtn.addEventListener("click", () => setModalStep("book"));
backToBriefBtn.addEventListener("click", () => setModalStep("brief"));

modalBookmarkBtn.addEventListener("click", () => {
  if (state.activeJobId !== null) {
    toggleSaveOpportunity(state.activeJobId);
  }
});

assignmentBookingForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (state.activeJobId === null) return;

  const job = OPPORTUNITIES.find((item) => item.id === state.activeJobId);
  const name = document.getElementById("applicantName").value.trim();
  const email = document.getElementById("applicantEmail").value.trim();
  const date = document.getElementById("preferredDate").value;
  const refCode = `SR-${Math.floor(1000 + Math.random() * 9000)}`;

  state.reviewerName = name;
  const focus = document.getElementById("reviewerFocus").value;
  const note = document.getElementById("applicantNote").value.trim();
  const bookingRecord = { refCode, date, name, email, focus, note, sent: false };
  state.bookedIds.set(job.id, bookingRecord);

  // Automatically save the reserved brief to their shortlist if not already saved
  if (!state.savedIds.has(job.id)) {
    state.savedIds.add(job.id);
    updateSavedUI();
  }

  populateReceipt(job, bookingRecord);
  setModalStep("success");
  renderOpportunities();

  // Trigger personalized "Dear [Name], get started already so the slot doesn't go away" nudge
  scheduleConciergeNudge(10000);
});

// Shortlist Drawer Events
openSavedDrawerBtn.addEventListener("click", () => {
  savedDrawerBackdrop.classList.add("is-open");
  document.body.style.overflow = "hidden";
});

function closeSavedDrawer() {
  savedDrawerBackdrop.classList.remove("is-open");
  document.body.style.overflow = "";
}

closeSavedDrawerBtn.addEventListener("click", closeSavedDrawer);

savedDrawerBackdrop.addEventListener("click", (e) => {
  if (e.target === savedDrawerBackdrop) closeSavedDrawer();
});

savedListContainer.addEventListener("click", (e) => {
  const openBtn = e.target.closest("[data-drawer-open-id]");
  if (openBtn) {
    const id = Number(openBtn.dataset.drawerOpenId);
    closeSavedDrawer();
    openOpportunityModal(id, "brief");
    return;
  }

  const removeBtn = e.target.closest("[data-drawer-remove-id]");
  if (removeBtn) {
    toggleSaveOpportunity(Number(removeBtn.dataset.drawerRemoveId));
  }
});

// Filter Chips, Search & Sort
filterChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    filterChips.forEach((c) => {
      c.classList.remove("active", "bg-forest", "text-white");
      c.classList.add("bg-alabaster", "text-muted", "border", "border-sand");
    });
    chip.classList.add("active", "bg-forest", "text-white");
    chip.classList.remove("bg-alabaster", "text-muted", "border", "border-sand");

    state.activeCategory = chip.dataset.category;
    renderOpportunities();
  });
});

searchInput.addEventListener("input", (e) => {
  state.searchQuery = e.target.value;
  renderOpportunities();
});

sortSelect.addEventListener("change", (e) => {
  state.sortBy = e.target.value;
  renderOpportunities();
});

function resetAllFilters() {
  state.activeCategory = "all";
  state.searchQuery = "";
  state.sortBy = "featured";
  searchInput.value = "";
  sortSelect.value = "featured";

  filterChips.forEach((c) => {
    const isAll = c.dataset.category === "all";
    c.classList.toggle("active", isAll);
    c.classList.toggle("bg-forest", isAll);
    c.classList.toggle("text-white", isAll);
    c.classList.toggle("bg-alabaster", !isAll);
    c.classList.toggle("text-muted", !isAll);
    c.classList.toggle("border", !isAll);
    c.classList.toggle("border-sand", !isAll);
  });

  renderOpportunities();
}

resetFiltersBtn.addEventListener("click", resetAllFilters);
emptyResetBtn.addEventListener("click", resetAllFilters);

// Mobile Menu Toggle
const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const mobileNavDrawer = document.getElementById("mobileNavDrawer");
const menuIconOpen = document.getElementById("menuIconOpen");
const menuIconClose = document.getElementById("menuIconClose");

mobileMenuBtn.addEventListener("click", () => {
  const isHidden = mobileNavDrawer.classList.toggle("hidden");
  mobileMenuBtn.setAttribute("aria-expanded", String(!isHidden));
  menuIconOpen.classList.toggle("hidden", !isHidden);
  menuIconClose.classList.toggle("hidden", isHidden);
});

document.querySelectorAll(".mobile-nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    mobileNavDrawer.classList.add("hidden");
    mobileMenuBtn.setAttribute("aria-expanded", "false");
    menuIconOpen.classList.remove("hidden");
    menuIconClose.classList.add("hidden");
  });
});

// FAQ Accordion
document.querySelectorAll(".faq-trigger").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    const expanded = trigger.getAttribute("aria-expanded") === "true";
    const content = trigger.nextElementSibling;
    const icon = trigger.querySelector(".faq-icon");

    trigger.setAttribute("aria-expanded", String(!expanded));
    content.classList.toggle("hidden", expanded);
    icon.classList.toggle("rotate-45", !expanded);
  });
});

// Escape Key Handler
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOpportunityModal();
    closeSavedDrawer();
  }
});

// Set Current Year & Initial Render
const yearEl = document.getElementById("currentYear");
if (yearEl) yearEl.textContent = new Date().getFullYear();
renderOpportunities();
updateSavedUI();
