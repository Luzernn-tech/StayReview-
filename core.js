/* =========================================================================
   StayReview core — shared by index.html and certification.html.
   Stores data in this browser (localStorage) until the backend exists.
   BACKEND SWAP POINT: replace the bodies of the functions on `Api` and
   `Payments` with fetch() calls to your server. The pages only talk to these.
   ========================================================================= */
(function () {
  "use strict";

  /* ---- Certification settings (shown on both pages) ---- */
  const CERT_CONFIG = {
    price: 1,            // one-time review fee
    currency: "USD",
    passMark: 8,         // correct answers needed in the knowledge test
    cooldownHours: 30 / 3600,   // wait before retaking a failed test (30 seconds)
    // Hosted checkout for the review fee. Paste the FULL link from your payment provider.
    checkoutUrl: "https://uzaqeqhk.mychariow.shop",
    supportEmail: ""     // optional: shown as a fallback for people who cannot log in
  };
  try {   // settings saved from the admin panel
    const ac = JSON.parse(localStorage.getItem("sr_admin_config") || "null");
    const c = (ac && ac.cert) || {};
    if (Number(c.price) > 0) CERT_CONFIG.price = Number(c.price);
    if (typeof c.checkoutUrl === "string" && c.checkoutUrl) CERT_CONFIG.checkoutUrl = c.checkoutUrl;
    if (typeof c.supportEmail === "string") CERT_CONFIG.supportEmail = c.supportEmail;
  } catch (e) {}
  /* Review length and payout minimum. The server holds the real values (settings table); these are the defaults. */
  const Limits = { minWords: 100, maxWords: 250, minPayout: 5 };
  const wordCount = (t) => (String(t || "").trim().match(/\S+/g) || []).length;
  const COOLDOWN_MS = CERT_CONFIG.cooldownHours * 60 * 60 * 1000;

  // localStorage with an in-memory fallback, so the site still works in previews that block storage
  // (data then lasts only until the page is closed).
  const MEM = {};
  const LS = {
    get(key, fallback) { try { const raw = localStorage.getItem(key); if (raw !== null) return JSON.parse(raw); } catch (e) {} return key in MEM ? JSON.parse(MEM[key]) : fallback; },
    set(key, value) { const raw = JSON.stringify(value); try { localStorage.setItem(key, raw); delete MEM[key]; } catch (e) { MEM[key] = raw; } return true; }
  };

  function toHex(buf) { return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join(""); }
  function fromHex(hex) { return new Uint8Array(hex.match(/.{1,2}/g).map(h => parseInt(h, 16))); }
  function randomHex(bytes) { const a = new Uint8Array(bytes); crypto.getRandomValues(a); return toHex(a); }

  async function hashPassword(password, saltHex) {
    if (window.crypto && crypto.subtle) {
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
      const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromHex(saltHex), iterations: 150000, hash: "SHA-256" }, key, 256);
      return toHex(bits);
    }
    // Weak fallback for insecure contexts; the real backend must hash with bcrypt/argon2.
    let h = 5381; const s = saltHex + password;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return "weak-" + h.toString(16);
  }

  function emptyData() { return { saved: [], reservations: {}, cert: null }; }
  function newCert() {
    return {
      status: "in_progress",            // in_progress | pending_review | certified | rejected
      application: null,
      test: { attempts: 0, passed: false, score: null, total: null, takenAt: null, lastFailedAt: null },
      sample: null,                     // { text, savedAt }
      payment: null,                    // { status, amount, currency, ref, ref, method, verifiedAt }
      submittedAt: null, decidedAt: null, decisionNote: ""
    };
  }

  /* =======================================================================
     ACCOUNT RULES — enforced here as well as in the forms, so they hold even if
     a form is bypassed. BACKEND: repeat every rule on the server.
     ======================================================================= */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const COMMON_PASSWORDS = ["password", "password1", "password123", "12345678", "123456789", "qwerty123", "qwertyuiop", "iloveyou", "11111111", "abc12345", "letmein123", "welcome123", "admin123", "stayreview"];
  const SESSION_MS = 30 * 24 * 60 * 60 * 1000;       // a login lasts 30 days
  const MAX_FAILS = 5, LOCK_MS = 10 * 60 * 1000;     // 5 wrong passwords locks that email for 10 minutes

  function passwordProblem(pw, ctx) {
    pw = String(pw || ""); ctx = ctx || {};
    if (pw.length < 8) return "Use at least 8 characters.";
    if (pw.length > 128) return "Use 128 characters or fewer.";
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Include at least one letter and one number.";
    if (COMMON_PASSWORDS.indexOf(pw.toLowerCase()) !== -1) return "That password is too common. Choose something less predictable.";
    const local = String(ctx.email || "").split("@")[0].toLowerCase();
    if (local.length >= 4 && pw.toLowerCase().indexOf(local) !== -1) return "Your password should not contain your email name.";
    return "";
  }
  function passwordScore(pw) {
    let s = 0; if (pw.length >= 8) s++; if (pw.length >= 12) s++; if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++; if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
    return Math.min(s, 4);
  }
  function cleanName(n) { return String(n || "").replace(/\s+/g, " ").trim(); }
  function nameProblem(n) {
    n = cleanName(n);
    if (n.length < 2) return "Please enter your full name.";
    if (n.length > 80) return "Use 80 characters or fewer for your name.";
    if (/[<>{}]/.test(n)) return "Your name contains characters we can’t accept.";
    return "";
  }
  function safeEqual(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

  /* =======================================================================
     OPPORTUNITIES — rotation and reviewer limits. The rules live in briefs.js (SR_RULES).
     BACKEND: run the same checks on the server inside the reservation transaction.
     ======================================================================= */
  const Opportunities = {
    rules() {
      return window.SR_RULES || { activeCount: 13, dailyLimit: 5, levels: [{ level: 1, name: "Starter", minApproved: 0, maxOpen: 2, maxReward: 4 }] };
    },
    levelFor(approved) {
      const ls = this.rules().levels; let cur = ls[0];
      ls.forEach(l => { if (approved >= l.minApproved) cur = l; });
      return cur;
    },
    active(taken) {
      return (window.SR_BRIEFS || []).filter(b => !b.paused && (taken[b.id] || 0) < b.slots).slice(0, this.rules().activeCount);
    },
    capacity(data) {
      const R = this.rules(), res = Object.values((data && data.reservations) || {});
      const approved = res.filter(r => r.status === "approved").length;
      const level = this.levelFor(approved);
      const open = res.filter(r => r.status === "reserved").length;
      const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
      const usedToday = ((data && data.applyLog) || []).filter(t => new Date(t).getTime() > dayAgo).length;
      const next = R.levels.find(l => l.minApproved > approved) || null;
      return { level, approved, open, maxOpen: level.maxOpen, usedToday, dailyLimit: R.dailyLimit, maxReward: level.maxReward, next, nextNeeded: next ? next.minApproved - approved : 0 };
    }
  };

  /* =======================================================================
     PAYMENTS — the review fee is paid on a hosted checkout page (a link).
     A link cannot tell this site that a payment happened, so the applicant enters
     the payment reference from their receipt and our team verifies it during review.
     BACKEND: confirm payments from the provider's webhook/API and mark them verified;
     never trust the browser for "paid".
     ======================================================================= */
  const Payments = {
    checkoutUrl: CERT_CONFIG.checkoutUrl,
    isLive: !!CERT_CONFIG.checkoutUrl,
    open() { window.open(this.checkoutUrl, "_blank", "noopener"); }
  };

  const Api = {
    _users() { return LS.get("sr_users", []); },
    _dataKey(userId) { return "sr_data_" + userId; },
    _publicUser(u) { return { id: u.id, name: u.name, email: u.email, strength: u.strength, location: u.location, createdAt: u.createdAt }; },

    async me() {
      const session = LS.get("sr_session", null);
      if (!session) return null;
      if (!session.createdAt || Date.now() - session.createdAt > SESSION_MS) { await this.logout(); return null; }
      const user = this._users().find(u => u.id === session.userId);
      return user ? this._publicUser(user) : null;
    },

    async register({ name, email, password, strength, location }) {
      const normalized = String(email || "").trim().toLowerCase();
      if (!EMAIL_RE.test(normalized) || normalized.length > 120) throw new Error("Enter a valid email address.");
      const nameErr = nameProblem(name); if (nameErr) throw new Error(nameErr);
      const pwErr = passwordProblem(password, { email: normalized }); if (pwErr) throw new Error(pwErr);
      const users = this._users();
      if (users.some(u => u.email === normalized)) throw new Error("An account with this email already exists. Try logging in.");
      const salt = randomHex(16);
      const user = { id: "u_" + randomHex(8), name: cleanName(name), email: normalized, strength: strength || "", location: String(location || "").trim().slice(0, 80), createdAt: new Date().toISOString(), pass: { salt, hash: await hashPassword(password, salt) } };
      users.push(user);
      if (!LS.set("sr_users", users) || !LS.get("sr_users", []).some(u => u.id === user.id)) throw new Error("Your browser is blocking storage, so the account could not be saved. Please allow site data and try again.");
      LS.set("sr_session", { userId: user.id, createdAt: Date.now() });
      return this._publicUser(user);
    },

    async login(email, password) {
      const key = "sr_fail_" + String(email || "").trim().toLowerCase();
      const fails = LS.get(key, { n: 0, until: 0 });
      if (fails.until > Date.now()) {
        const mins = Math.max(1, Math.ceil((fails.until - Date.now()) / 60000));
        throw new Error("Too many attempts. Please try again in " + mins + " minute" + (mins === 1 ? "" : "s") + ".");
      }
      const user = this._users().find(u => u.email === String(email || "").trim().toLowerCase());
      const generic = new Error("Incorrect email or password.");
      const fail = () => { const n = (fails.until && fails.until <= Date.now() ? 0 : fails.n) + 1; LS.set(key, n >= MAX_FAILS ? { n: 0, until: Date.now() + LOCK_MS } : { n, until: 0 }); return generic; };
      if (!user) { await hashPassword(String(password || ""), randomHex(16)); throw fail(); }   // same work either way
      const hash = await hashPassword(String(password || ""), user.pass.salt);
      if (!safeEqual(hash, user.pass.hash)) throw fail();
      LS.set(key, { n: 0, until: 0 });
      LS.set("sr_session", { userId: user.id, createdAt: Date.now() });
      return this._publicUser(user);
    },

    async changePassword(userId, current, next) {
      const users = this._users(); const u = users.find(x => x.id === userId);
      if (!u) throw new Error("Account not found.");
      if (!safeEqual(await hashPassword(String(current || ""), u.pass.salt), u.pass.hash)) throw new Error("Your current password is not correct.");
      const err = passwordProblem(next, { email: u.email }); if (err) throw new Error(err);
      if (current === next) throw new Error("Choose a new password that differs from the current one.");
      const salt = randomHex(16); u.pass = { salt, hash: await hashPassword(next, salt) };
      LS.set("sr_users", users); return true;
    },

    async logout() { delete MEM["sr_session"]; try { localStorage.removeItem("sr_session"); } catch (e) {} },

    async requestPasswordReset(email) {
      // BACKEND: send a reset email. Frontend-only build cannot send email.
      return { sent: false, reason: "Password reset by email is being switched on. For now, contact support and we’ll help you back in." };
    },

    async updateProfile(userId, patch) {
      const users = this._users();
      const u = users.find(x => x.id === userId);
      if (!u) throw new Error("Account not found.");
      if (patch.name !== undefined) { const ne = nameProblem(patch.name); if (ne) throw new Error(ne); u.name = cleanName(patch.name); }
      if (patch.strength !== undefined) u.strength = patch.strength;
      if (patch.location !== undefined) u.location = String(patch.location).trim().slice(0, 80);
      LS.set("sr_users", users);
      return this._publicUser(u);
    },

    async deleteAccount(userId) {
      LS.set("sr_users", this._users().filter(u => u.id !== userId));
      try { localStorage.removeItem(this._dataKey(userId)); localStorage.removeItem("sr_session"); } catch (e) {}
    },

    async getData(userId) { return Object.assign(emptyData(), LS.get(this._dataKey(userId), {})); },
    async _saveData(userId, data) { LS.set(this._dataKey(userId), data); return data; },

    async setSaved(userId, ids) { const d = await this.getData(userId); d.saved = ids; return this._saveData(userId, d); },

    /* ---- Reviewer Certification (BACKEND: enforce every rule here server-side) ---- */
    async saveApplication(userId, application) {
      const d = await this.getData(userId);
      if (d.cert && d.cert.status !== "in_progress") throw new Error("Your application can no longer be edited.");
      d.cert = d.cert || newCert();
      d.cert.application = application; d.cert.status = "in_progress";
      await this._saveData(userId, d); return d.cert;
    },

    async recordTestResult(userId, score, total) {
      const d = await this.getData(userId); const c = d.cert;
      if (!c || !c.application) throw new Error("Complete the application first.");
      if (c.status !== "in_progress") throw new Error("Your certification has already been submitted.");
      if (c.test.passed) throw new Error("You have already passed the test.");
      if (!(total > 0)) throw new Error("The test could not be marked. Please reload and try again.");
      const wait = c.test.lastFailedAt ? new Date(c.test.lastFailedAt).getTime() + COOLDOWN_MS - Date.now() : 0;
      if (wait > 0) throw new Error("Please wait before retaking the test.");
      const now = new Date().toISOString();
      c.test.attempts += 1; c.test.score = score; c.test.total = total; c.test.takenAt = now;
      c.test.passed = score >= CERT_CONFIG.passMark; c.test.lastFailedAt = c.test.passed ? null : now;
      await this._saveData(userId, d); return c;
    },

    async saveSampleDraft(userId, text) {
      const d = await this.getData(userId); const c = d.cert;
      if (!c || !c.test.passed) throw new Error("Pass the knowledge test first.");
      if (c.status !== "in_progress") throw new Error("Your certification has already been submitted.");
      c.sample = { text: text.trim(), savedAt: new Date().toISOString() };
      await this._saveData(userId, d); return c;
    },

    async recordPayment(userId, payment) {
      // The applicant reports the receipt reference; staff verify it. BACKEND: replace with provider verification.
      const d = await this.getData(userId); const c = d.cert;
      if (!c || !c.sample) throw new Error("Complete the sample review first.");
      if (c.status !== "in_progress") throw new Error("Your certification has already been submitted.");
      const ref = String(payment.ref || "").trim();
      if (ref.length < 4) throw new Error("Enter the payment reference from your receipt.");
      c.payment = { status: "claimed", amount: CERT_CONFIG.price, currency: CERT_CONFIG.currency, ref, email: String(payment.email || "").trim(), method: "checkout-link", claimedAt: new Date().toISOString(), verifiedAt: null };
      await this._saveData(userId, d); return c;
    },

    async submitCertification(userId) {
      const d = await this.getData(userId); const c = d.cert;
      if (!c || !c.application) throw new Error("Complete the application first.");
      if (!c.test.passed) throw new Error("Pass the knowledge test first.");
      if (!c.sample) throw new Error("Complete the sample review first.");
      if (!c.payment || !c.payment.ref) throw new Error("Add your payment reference first.");
      if (c.status !== "in_progress") throw new Error("Your certification has already been submitted.");
      c.status = "pending_review"; c.submittedAt = new Date().toISOString();
      await this._saveData(userId, d); return c;
    },

    async reapplyCertification(userId) {
      const d = await this.getData(userId);
      if (!d.cert || d.cert.status !== "rejected") throw new Error("Nothing to reapply for.");
      d.cert = null; await this._saveData(userId, d); return null;
    },

    /* How many reservations each brief has across all reviewers: { jobId: count }.
       BACKEND: a COUNT grouped by brief, read inside the reservation transaction. */
    async slotsTaken() {
      const counts = {}, keys = [];
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf("sr_data_") === 0) keys.push(k); } } catch (e) {}
      Object.keys(MEM).forEach(k => { if (k.indexOf("sr_data_") === 0 && keys.indexOf(k) < 0) keys.push(k); });
      keys.forEach(k => { const d = LS.get(k, {}) || {}; Object.keys(d.reservations || {}).forEach(id => { counts[id] = (counts[id] || 0) + 1; }); });
      return counts;
    },

    /* The briefs currently open to reviewers (free slots, not paused, queue order, first activeCount). */
    async activeBriefs() { return Opportunities.active(await this.slotsTaken()); },

    /* What this reviewer can do right now: level, open reservations, applications in the last 24 hours. */
    async capacity(userId) { return Opportunities.capacity(await this.getData(userId)); },

    /* ---- Support requests (BACKEND: tickets table; staff reply from the admin panel) ---- */
    async createTicket(userId, { topic, message }) {
      const d = await this.getData(userId);
      d.tickets = d.tickets || [];
      const t = { id: "T-" + randomHex(3).toUpperCase(), topic, message: String(message).trim(), status: "open", createdAt: new Date().toISOString(), replies: [] };
      d.tickets.unshift(t); await this._saveData(userId, d); return t;
    },
    async listTickets(userId) { const d = await this.getData(userId); return d.tickets || []; },

    async reserve(userId, jobId, { date, note }) {
      const d = await this.getData(userId);
      if (!d.cert || d.cert.status !== "certified") throw new Error("Reviewer Certification is required before reserving a brief.");
      if (d.reservations[jobId]) throw new Error("You have already reserved this brief.");
      const brief = (window.SR_BRIEFS || []).find(b => b.id === jobId);
      const cap = Opportunities.capacity(d);
      if (brief && brief.reward > cap.maxReward) {
        const lv = Opportunities.rules().levels.find(l => l.maxReward >= brief.reward);
        throw new Error("This brief unlocks at " + (lv ? "Level " + lv.level + " (" + lv.name + ")" : "a higher level") + ". Approved reports move you up.");
      }
      if (cap.open >= cap.maxOpen) throw new Error("You have " + cap.open + " open reservations, the most your level holds at once. Submit a report or cancel one to reserve another.");
      if (cap.usedToday >= cap.dailyLimit) throw new Error("You have reached today’s limit of " + cap.dailyLimit + " applications. You can apply again later today.");
      if (brief) {
        const taken = (await this.slotsTaken())[jobId] || 0;   // BACKEND: check and reserve in one transaction
        if (taken >= brief.slots) throw new Error("All slots for this brief are taken.");
      }
      const ref = "SR-" + randomHex(3).toUpperCase();
      d.applyLog = (d.applyLog || []).filter(t => new Date(t).getTime() > Date.now() - 24 * 60 * 60 * 1000).concat(new Date().toISOString());
      d.reservations[jobId] = { ref, date, note: (note || "").trim(), status: "reserved", createdAt: new Date().toISOString(), report: null, reward: brief ? brief.reward : 0, title: brief ? brief.title : "", code: brief ? brief.code : "" };
      await this._saveData(userId, d);
      return d.reservations[jobId];
    },

    async cancelReservation(userId, jobId) {
      const d = await this.getData(userId);
      const r = d.reservations[jobId];
      if (!r) throw new Error("Reservation not found.");
      if (r.status !== "reserved") throw new Error("Only reservations without a submitted report can be cancelled.");
      delete d.reservations[jobId];
      return this._saveData(userId, d);
    },

    async submitReport(userId, jobId, text, ratings) {
      const d = await this.getData(userId);
      const r = d.reservations[jobId];
      if (!r) throw new Error("Reservation not found.");
      if (r.status !== "reserved" && r.status !== "rejected") throw new Error("A report has already been submitted for this brief.");
      const w = wordCount(text);
      if (w < Limits.minWords) throw new Error("Your review has " + w + " words. Write at least " + Limits.minWords + ".");
      if (w > Limits.maxWords) throw new Error("Your review has " + w + " words. Keep it to " + Limits.maxWords + " or fewer.");
      const b = (window.SR_BRIEFS || []).find(x => String(x.id) === String(jobId)) || {};
      const need = (b.requirements || []).length, items = (ratings && ratings.items) || [];
      const okStar = (v) => Number.isInteger(v) && v >= 1 && v <= 5;
      if (items.length !== need || !items.every(okStar)) throw new Error("Rate every point from 1 to 5 stars.");
      if (!ratings || !okStar(ratings.overall)) throw new Error("Give an overall rating from 1 to 5 stars.");
      r.report = { text: text.trim(), words: w, ratings: { items, overall: ratings.overall }, submittedAt: new Date().toISOString() };
      r.status = "submitted"; r.reviewNote = "";
      await this._saveData(userId, d);
      return r;
    },

    /* ---- payouts: need the server (Supabase). BACKEND SWAP POINT: backend.js provides the real versions. ---- */
    async getBalance(userId) {
      const d = await this.getData(userId), list = Object.values(d.reservations || {}), sum = (st) => list.filter(x => x.status === st).reduce((t, x) => t + (x.reward || 0), 0);
      return { earned: sum("approved"), inReview: sum("submitted"), paid: 0, pending: 0, available: sum("approved"), minimum: Limits.minPayout };
    },
    async listPayoutAccounts() { return []; },
    async addPayoutAccount() { throw new Error("Payouts need the server connection."); },
    async removePayoutAccount() { throw new Error("Payouts need the server connection."); },
    async requestWithdrawal() { throw new Error("Payouts need the server connection."); },
    async listWithdrawals() { return []; }
  };

  /* Fill every <span data-cert-price> with the configured fee, e.g. "$1 USD" */
  function priceText(withCurrency) {
    const n = Number.isInteger(CERT_CONFIG.price) ? String(CERT_CONFIG.price) : CERT_CONFIG.price.toFixed(2);
    return "$" + n + (withCurrency === false ? "" : " " + CERT_CONFIG.currency);
  }
  function fillPrices() {
    document.querySelectorAll("[data-cert-price]").forEach(el => { el.textContent = priceText(el.getAttribute("data-cert-price") !== "short"); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fillPrices); else fillPrices();

  /* Where "Contact support" goes from a public page (the ticket form lives on the dashboard). */
  function contactSupport(topic) {
    const uid = (LS.get("sr_session", null) || {}).userId;
    if (uid) { location.href = "dashboard.html?support=" + encodeURIComponent(topic || "") + "#support"; return; }
    if (CERT_CONFIG.supportEmail) { location.href = "mailto:" + CERT_CONFIG.supportEmail + "?subject=" + encodeURIComponent("StayReview support: " + (topic || "")); return; }
    location.href = "index.html?auth=login&next=dashboard.html";
  }


  /* =======================================================================
     ADMIN — cross-user actions for the admin panel (admin.html).
     Everything here runs in the browser against localStorage, so it only sees accounts created in
     THIS browser, and the admin check is a placeholder, not real security.
     BACKEND SWAP POINT: each method becomes a server call guarded by an admin role (Row Level Security /
     service role). Never ship admin actions that run in the visitor's browser.
     ======================================================================= */
  const ADMIN_KEY = "sr_admin", CFG_KEY = "sr_admin_config";
  const nowIso = () => new Date().toISOString();
  const Admin = {
    _ids() { return (LS.get(ADMIN_KEY, {}) || {}).userIds || []; },
    async isConfigured() { return this._ids().length > 0; },
    async currentAdmin() { const u = await Api.me(); return u && this._ids().includes(u.id) ? u : null; },
    async claimFirstAdmin(userId) {
      if (this._ids().length) throw new Error("An admin account already exists.");
      LS.set(ADMIN_KEY, { userIds: [userId] });
    },
    async _guard() { const a = await this.currentAdmin(); if (!a) throw new Error("Admin access is required."); return a; },

    /* Every reviewer account with its data. */
    async all() {
      await this._guard();
      const admins = this._ids();
      const users = Api._users().filter(u => !admins.includes(u.id));
      return Promise.all(users.map(async u => ({ user: Api._publicUser(u), data: await Api.getData(u.id) })));
    },
    async _mutate(userId, fn) {
      await this._guard();
      const d = await Api.getData(userId); const out = fn(d); await Api._saveData(userId, d); return out;
    },

    /* ---- Payments & certifications ---- */
    async verifyPayment(userId) {
      return this._mutate(userId, d => {
        const c = d.cert; if (!c || !c.payment) throw new Error("No payment on this application.");
        const t = nowIso();
        c.payment.status = "verified"; c.payment.verifiedAt = t;
        c.status = "certified"; c.decidedAt = t; c.decisionNote = ""; c.paymentNote = "";
        if (!c.certificateId) { c.certificateId = "SR-" + randomHex(4).toUpperCase(); c.issuedAt = t; }
        return c;
      });
    },
    async paymentNotFound(userId, note) {
      return this._mutate(userId, d => {
        const c = d.cert; if (!c || !c.payment) throw new Error("No payment on this application.");
        const ref = c.payment.ref;
        c.lastNotFound = { ref, at: nowIso(), name: "" };
        c.payment = null; c.status = "in_progress"; c.submittedAt = null;
        c.paymentNote = (note && note.trim()) || ("We could not match reference " + ref + " to a payment. Please check the reference on your receipt and enter it again.");
        return c;
      });
    },
    async requestCertChanges(userId, note) {
      return this._mutate(userId, d => {
        const c = d.cert; if (!c) throw new Error("No certification record.");
        c.status = "rejected"; c.decidedAt = nowIso();
        c.decisionNote = (note && note.trim()) || "Your application needs a few changes. You can start a new application whenever you are ready.";
        return c;
      });
    },
    async clearCooldown(userId) {
      return this._mutate(userId, d => { if (!d.cert) throw new Error("No certification record."); d.cert.test.lastFailedAt = null; return d.cert; });
    },

    /* ---- Reports ---- */
    async approveReport(userId, jobId, rubric) {
      return this._mutate(userId, d => {
        const r = d.reservations[jobId]; if (!r || r.status !== "submitted") throw new Error("This report is not waiting for review.");
        r.status = "approved"; r.reviewedAt = nowIso(); r.reviewNote = ""; r.rubric = rubric || [];
        return r;
      });
    },
    async requestReportChanges(userId, jobId, note) {
      return this._mutate(userId, d => {
        const r = d.reservations[jobId]; if (!r || r.status !== "submitted") throw new Error("This report is not waiting for review.");
        r.status = "rejected"; r.reviewedAt = nowIso();
        r.reviewNote = (note && note.trim()) || "Please add more detail to complete the rubric and submit the report again.";
        return r;
      });
    },

    /* ---- Support ---- */
    async replyTicket(userId, ticketId, text) {
      const msg = String(text || "").trim(); if (msg.length < 2) throw new Error("Write a reply first.");
      return this._mutate(userId, d => {
        const t = (d.tickets || []).find(x => x.id === ticketId); if (!t) throw new Error("Request not found.");
        t.replies = t.replies || []; t.replies.push({ text: msg, from: "staff", at: nowIso() }); t.status = "answered"; t.answeredAt = nowIso();
        return t;
      });
    },
    async setTicketStatus(userId, ticketId, status) {
      return this._mutate(userId, d => {
        const t = (d.tickets || []).find(x => x.id === ticketId); if (!t) throw new Error("Request not found.");
        t.status = status; if (status === "answered") t.answeredAt = nowIso(); return t;
      });
    },

    /* ---- Briefs, rules and settings (saved as one config, read by briefs.js and core.js on load) ---- */
    config() { return LS.get(CFG_KEY, {}) || {}; },
    async saveConfig(mutator) {
      await this._guard(); const c = this.config(); mutator(c); LS.set(CFG_KEY, c); return c;
    },
    async editBrief(id, fields) {
      return this.saveConfig(c => {
        c.edits = c.edits || {}; const e = c.edits[id] = Object.assign(c.edits[id] || {}, fields);
        Object.keys(e).forEach(k => { if (e[k] === "" || e[k] === null || e[k] === undefined || (Array.isArray(e[k]) && !e[k].length)) delete e[k]; });
        if (fields.paused === false) delete e.paused;
      });
    },
    async addBrief(b) {
      return this.saveConfig(c => {
        const all = (window.SR_BRIEFS || []); const id = Math.max(-1, ...all.map(x => x.id)) + 1;
        c.custom = c.custom || [];
        c.custom.push(Object.assign({ category: "custom", categoryLabel: "Hospitality", image: "", requirements: [] }, b, { id, code: "SR-" + (101 + id) }));
      });
    },
    async moveBrief(id, dir) {
      return this.saveConfig(c => {
        const ids = (window.SR_BRIEFS || []).map(b => b.id); const i = ids.indexOf(id), j = i + dir;
        if (i < 0 || j < 0 || j >= ids.length) return;
        [ids[i], ids[j]] = [ids[j], ids[i]]; c.order = ids;
      });
    },
    async saveRules(rules, cert) {
      return this.saveConfig(c => { c.rules = Object.assign(c.rules || {}, rules); c.cert = Object.assign(c.cert || {}, cert); });
    },
    async saveLimits() { /* server only */ },
    async withdrawals() { return []; },
    async processWithdrawal() { throw new Error("Payouts need the server connection."); }
  };

  window.SR = { Limits, wordCount, Opportunities, nameProblem, passwordProblem, passwordScore, EMAIL_RE, CERT_CONFIG, LS, Api, Admin, Payments, randomHex, emptyData, priceText, fillPrices, contactSupport };
})();
